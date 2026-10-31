import logging

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone

logger = logging.getLogger(__name__)
from django.shortcuts import get_object_or_404
from main.models import (
    Order, ProofOfDelivery, Notification, Rider,
    RiderIncident, RiderPerformanceSnapshot,
)
from main.signals import (
    verification_code_submitted,
    store_closed_reported,
    item_unavailable_reported,
)
from main.rabbitmq.order_events import publish_order_lifecycle_event
from main.utils.order_lookup import get_order_by_identifier
from main.utils.image_util import resolve_storage_file_url

STAGE_TO_MAIN_MESSAGE = {
    'enroute_pickup': 'rider_accepted',
    'picking_up': 'rider_arrived_pickup',
    'enroute_delivery': 'order_in_transit',
    'at_delivery': 'rider_arrived_delivery',
}


class OrderView(APIView):
    permission_classes = [IsAuthenticated]
    
    action_handlers = {
        'order_list': 'get_all_orders',
        'order_status': 'update_order_status',
        'order_pickup': 'confirm_order_pickup',
        'order_verification_code': 'verify_delivery_code',
        'verification_status': 'get_verification_status',
        'report_store_closed': 'report_store_closed',
        'report_item_unavailable': 'report_item_unavailable',
        'submit_proof_of_delivery': 'submit_proof_of_delivery',
    }

    def get(self, request, *args, **kwargs):
        action = kwargs.get('action')
        if action not in self.action_handlers:
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
        handler = getattr(self, self.action_handlers[action])
        return handler(request)

    
    def post(self, request, *args, **kwargs):
        action = kwargs.get('action')
        if action not in self.action_handlers:
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
        handler = getattr(self, self.action_handlers[action])
        return handler(request)

    def delete(self, request, *args, **kwargs):
        action = kwargs.get('action')
        if action not in self.action_handlers:
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
        handler = getattr(self, self.action_handlers[action])
        return handler(request)

    def patch(self, request, *args, **kwargs):
        action = kwargs.get('action')
        if action not in self.action_handlers:
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
        handler = getattr(self, self.action_handlers[action])
        return handler(request)


    def get_all_orders(self, request):
        """
        Get all orders for the rider, formatted for frontend
        GET /api/v1/orders/order_list/
        """
        try:
            # Get rider
            try:
                rider = request.user.rider_profile
            except Rider.DoesNotExist:
                return Response(
                    {'error': 'Rider profile not found'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Filter orders - exclude completed/cancelled ones
            orders = Order.objects.filter(
                rider=rider
            ).exclude(
                status__in=['delivered', 'cancelled', 'failed']
            ).prefetch_related(
                'delivery_locations',
                'items__pickup_location'
            ).order_by('-is_priority', 'created_at')
            
            result = []
            for order in orders:
                delivery_loc = order.delivery_location
                
                # Build items array with pickup locations
                items = []
                for item in order.items.all():
                    pickup_loc = item.pickup_location
                    items.append({
                        'id': str(item.id),
                        'name': item.item_name,
                        'quantity': item.quantity,
                        'weight': float(item.weight) if item.weight else 0,
                        'pickup_location': {
                            'id': str(pickup_loc.id) if pickup_loc else None,
                            'name': pickup_loc.store_name if pickup_loc else '',
                            'address': pickup_loc.full_address if pickup_loc else '',
                            'latitude': float(pickup_loc.latitude) if pickup_loc and pickup_loc.latitude else 0,
                            'longitude': float(pickup_loc.longitude) if pickup_loc and pickup_loc.longitude else 0,
                            'phone': pickup_loc.phone or None,
                            'instructions': None,
                        }
                    })
                
                # Map backend status to frontend status
                status_mapping = {
                    'pending': 'pending',
                    'searching_rider': 'pending',
                    'rider_found': 'pending',
                    'rider_accepted': 'assigned',
                    'rider_arrived_pickup': 'assigned',
                    'picked_up': 'picked_up',
                    'in_transit': 'picked_up',
                    'rider_arrived_delivery': 'picked_up',
                }
                frontend_status = status_mapping.get(order.status, order.status)

                stage_from_status = {
                    'pending': 'pending',
                    'searching_rider': 'pending',
                    'rider_found': 'pending',
                    'rider_accepted': 'enroute_pickup',
                    'rider_arrived_pickup': 'picking_up',
                    'picked_up': 'enroute_delivery',
                    'in_transit': 'enroute_delivery',
                    'rider_arrived_delivery': 'at_delivery',
                }
                current_stage = stage_from_status.get(order.status, 'enroute_pickup')
                
                order_data = {
                    'id': str(order.id),
                    'main_app_order_id': order.main_app_order_id,
                    'status': frontend_status,
                    'current_stage': current_stage,
                    'is_priority': order.is_priority,
                    'delivery_left_at_door': order.delivery_left_at_door,
                    'photo_required': order.photo_required,
                    'code_verification_required': order.code_verification_required,
                    'created_at': order.created_at.isoformat(),
                    'scheduled_at': order.estimated_delivery_time.isoformat() if order.estimated_delivery_time else None,
                    'delivery_location': {
                        'id': str(delivery_loc.id) if delivery_loc else None,
                        'name': delivery_loc.delivery_name if delivery_loc else '',
                        'address': delivery_loc.full_address if delivery_loc else '',
                        'latitude': float(delivery_loc.latitude) if delivery_loc and delivery_loc.latitude else 0,
                        'longitude': float(delivery_loc.longitude) if delivery_loc and delivery_loc.longitude else 0,
                        'phone': None,  # DeliveryLocation doesn't have phone field
                        'instructions': delivery_loc.delivery_instructions or None,
                    },
                    'items': items,
                    'distance_meters': int(float(order.distance) * 1000) if order.distance else None,
                    'duration_seconds': order.estimated_duration * 60 if order.estimated_duration else None,
                    'delivery_fee': float(order.delivery_fee) if order.delivery_fee else None,
                }
                
                result.append(order_data)
            
            return Response(result, status=status.HTTP_200_OK)
            
        except Exception as e:
            return Response(
                {'error': f'Failed to fetch orders: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    


    def update_order_status(self, request):
        """
        Update order status
        POST /api/v1/orders/order_status
        Body: { order_id: string, status: string }
        """
        try:
            order_id = request.data.get('order_id')
            new_status = request.data.get('status')

            if not order_id or not new_status:
                return Response(
                    {'error': 'order_id and status are required'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Validate status
            valid_statuses = [
                'enroute_pickup', 'picking_up', 
                'enroute_delivery', 'at_delivery'
            ]
            if new_status not in valid_statuses:
                return Response(
                    {'error': f'Invalid status. Must be one of: {", ".join(valid_statuses)}'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Get rider
            try:
                rider = request.user.rider_profile
            except Rider.DoesNotExist:
                return Response(
                    {'error': 'Rider profile not found'},
                    status=status.HTTP_403_FORBIDDEN
                )

            try:
                order = get_order_by_identifier(order_id)
            except Order.DoesNotExist:
                return Response(
                    {'error': 'Order not found'},
                    status=status.HTTP_404_NOT_FOUND
                )

            if order.rider != rider:
                return Response(
                    {'error': 'Order not assigned to this rider'},
                    status=status.HTTP_403_FORBIDDEN
                )

            # Determine the actual order status from the stage
            status_mapping = {
                'enroute_pickup': 'rider_accepted',
                'picking_up': 'rider_arrived_pickup',
                'enroute_delivery': 'in_transit',
                'at_delivery': 'rider_arrived_delivery',
            }
            
            actual_status = status_mapping.get(new_status, new_status)
            
            # Update order status
            order.change_status(actual_status, changed_by=rider, notes=f"Status updated to {new_status}")

            main_message_type = STAGE_TO_MAIN_MESSAGE.get(new_status)
            main_app_synced = True
            if main_message_type:
                main_app_synced = publish_order_lifecycle_event(
                    order,
                    main_message_type,
                    rider=rider,
                    notes=f"Status updated to {new_status}",
                )
                if not main_app_synced:
                    logger.error(
                        "Failed to publish %s for order %s",
                        main_message_type,
                        order.main_app_order_id,
                    )

            # Send notifications based on status
            if new_status == 'enroute_pickup':
                # Notify all sellers at pickup locations
                for pickup in order.pickup_locations.all():
                    # Create notification for each store/seller
                    # Note: In a real system, you'd need to find the User for each store_id
                    self._create_notification(
                        user=request.user,  # Placeholder - would need actual store owner user
                        title="Rider En Route",
                        message=f"Rider is en route to pickup from {pickup.store_name}",
                        notification_type="order_update",
                        data={'order_id': str(order.id), 'status': new_status}
                    )

            elif new_status == 'enroute_delivery':
                # Notify buyer with ETA
                # Note: In a real system, buyer_id would map to a User
                delivery_location = order.delivery_location
                eta_minutes = order.estimated_duration or 15
                self._create_notification(
                    user=request.user,  # Placeholder - would need actual buyer user
                    title="Rider On the Way",
                    message=f"Your rider is on the way! Estimated arrival: {eta_minutes} minutes",
                    notification_type="order_update",
                    data={
                        'order_id': str(order.id),
                        'status': new_status,
                        'eta_minutes': eta_minutes,
                        'delivery_address': delivery_location.full_address if delivery_location else None
                    }
                )

            return Response(
                {'success': True, 'main_app_synced': main_app_synced},
                status=status.HTTP_200_OK,
            )

        except Exception as e:
            return Response(
                {'error': f'Failed to update order status: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


    def confirm_order_pickup(self, request):
        """
        Confirm order pickup
        POST /api/v1/orders/order_pickup
        Body: { order_id: string }
        """
        try:
            order_id = request.data.get('order_id')

            if not order_id:
                return Response(
                    {'error': 'order_id is required'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Get rider
            try:
                rider = request.user.rider_profile
            except Rider.DoesNotExist:
                return Response(
                    {'error': 'Rider profile not found'},
                    status=status.HTTP_403_FORBIDDEN
                )

            try:
                order = get_order_by_identifier(order_id)
            except Order.DoesNotExist:
                return Response(
                    {'error': 'Order not found'},
                    status=status.HTTP_404_NOT_FOUND
                )

            if order.rider != rider:
                return Response(
                    {'error': 'Order not assigned to this rider'},
                    status=status.HTTP_403_FORBIDDEN
                )

            order.change_status('picked_up', changed_by=rider, notes="Order picked up from location")

            main_app_synced = publish_order_lifecycle_event(
                order,
                'order_picked_up',
                rider=rider,
                notes="Order picked up from location",
            )

            # Send notification to buyer
            self._create_notification(
                user=request.user,  # Placeholder - would need actual buyer user
                title="Order Picked Up",
                message=f"Rider has picked up your order from the store",
                notification_type="order_update",
                data={'order_id': str(order.id), 'status': 'picked_up'}
            )

            return Response(
                {'success': True, 'main_app_synced': main_app_synced},
                status=status.HTTP_200_OK,
            )

        except Exception as e:
            return Response(
                {'error': f'Failed to confirm pickup: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )



    def verify_delivery_code(self, request):
        """
        Send delivery code verification request to main app via RabbitMQ
        POST /api/v1/orders/order_verification_code
        Body: { order_id: string, verification_code: string }
        """
        try:
            order_id = request.data.get('order_id')
            verification_code = request.data.get('verification_code')

            if not order_id or not verification_code:
                return Response(
                    {'error': 'order_id and verification_code are required'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if len(str(verification_code).strip()) != 4:
                return Response(
                    {'error': 'verification_code must be 4 digits'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Get rider
            try:
                rider = request.user.rider_profile
            except Rider.DoesNotExist:
                return Response(
                    {'error': 'Rider profile not found'},
                    status=status.HTTP_403_FORBIDDEN
                )

            try:
                order = get_order_by_identifier(order_id)
            except Order.DoesNotExist:
                return Response(
                    {'error': 'Order not found'},
                    status=status.HTTP_404_NOT_FOUND
                )

            if order.rider != rider:
                return Response(
                    {'error': 'Order not assigned to this rider'},
                    status=status.HTTP_403_FORBIDDEN
                )

            if order.delivery_left_at_door or order.photo_required:
                return Response(
                    {
                        'error': (
                            'This order requires photo proof of delivery, '
                            'not a verification code.'
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if order.code_verified_successfully or order.status == 'delivered':
                return Response({
                    'success': True,
                    'pending': False,
                    'message': 'Delivery already completed',
                }, status=status.HTTP_200_OK)

            # Mark as pending verification
            order.code_verification_pending = True
            order.save(update_fields=['code_verification_pending', 'updated_at'])

            # Send verification request via signal (handles RabbitMQ publishing)
            # Signal handler will reset pending status if publishing fails
            verification_code_submitted.send(
                sender=Order,
                order=order,
                verification_code=verification_code,
                rider=rider
            )
            
            # Refresh order to check if pending status was reset (indicates failure)
            order.refresh_from_db()
            
            if order.code_verification_pending:
                return Response({
                    'success': True,
                    'pending': True,
                    'message': 'Verification in progress...'
                }, status=status.HTTP_200_OK)
            else:
                return Response({
                    'success': False,
                    'message': 'Failed to send verification request. Please try again.'
                }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        except Exception as e:
            return Response(
                {'error': f'Failed to verify delivery code: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


    
    def get_verification_status(self, request):
        """
        Get current verification status for polling
        GET /api/v1/orders/verification_status/<order_id>/
        """
        try:
            order_id = (
                request.query_params.get('order_id')
                or request.query_params.get('id')
                or request.data.get('order_id')
            )

            if not order_id:
                return Response(
                    {'error': 'order_id is required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            try:
                order = get_order_by_identifier(order_id)
            except Order.DoesNotExist:
                return Response(
                    {'error': 'Order not found'},
                    status=status.HTTP_404_NOT_FOUND
                )
            
            try:
                rider = request.user.rider_profile
                if order.rider != rider:
                    return Response(
                        {'error': 'Order not assigned to this rider'},
                        status=status.HTTP_403_FORBIDDEN
                    )
            except Rider.DoesNotExist:
                return Response(
                    {'error': 'Rider profile not found'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            already_complete = (
                order.code_verified_successfully or order.status == 'delivered'
            )
            return Response({
                'verified': already_complete,
                'pending': order.code_verification_pending and not already_complete,
                'message': 'Verification complete' if already_complete else None
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            return Response(
                {'error': f'Failed to get verification status: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


    def report_store_closed(self, request):
        """
        Report that a store is closed during pickup attempt
        POST /api/v1/orders/report_store_closed
        Body: {
            order_id: string,
        }
        """
        try:
            order_id = request.data.get('order_id')
            store_id = request.data.get('store_id')
            # Get rider
            try:
                rider = request.user.rider_profile
            except Rider.DoesNotExist:
                return Response(
                    {'error': 'Rider profile not found'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            try:
                order = get_order_by_identifier(order_id)
            except Order.DoesNotExist:
                return Response(
                    {'error': 'Order not found'},
                    status=status.HTTP_404_NOT_FOUND
                )
            
            if order.rider != rider:
                return Response(
                    {'error': 'Order not assigned to this rider'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            from main.models import PickupLocation
            try:
                if store_id:
                    pickup_location = PickupLocation.objects.get(
                        store_id=store_id,
                        order=order
                    )
                else:
                    # If no store_id provided, get first pickup location
                    pickup_location = order.pickup_locations.first()
                    if not pickup_location:
                        return Response(
                            {'error': 'Pickup location not found'},
                            status=status.HTTP_404_NOT_FOUND
                        )
            except PickupLocation.DoesNotExist:
                return Response(
                    {'error': 'Pickup location not found'},
                    status=status.HTTP_404_NOT_FOUND
                )
            
            # Persist incident record before firing signal
            incident = RiderIncident.objects.create(
                order=order,
                rider=rider,
                incident_type='store_closed',
                subject=f'Store closed — order {order.main_app_order_id or order.id}',
                description=request.data.get('notes', ''),
                pickup_location=pickup_location,
                store_id=str(pickup_location.store_id) if pickup_location else '',
                main_app_order_id=str(order.main_app_order_id or ''),
                source_action='report_store_closed',
                priority='high',
            )
            RiderPerformanceSnapshot.capture(incident=incident, rider=rider)

            # Send store closed report via signal (handles RabbitMQ publishing)
            store_closed_reported.send(
                sender=Order,
                order=order,
                pickup_location=pickup_location,
                rider=rider
            )
            
            return Response({
                'success': True,
                'message': 'Store closure reported successfully',
                'incident_number': incident.incident_number,
            }, status=status.HTTP_200_OK)
        
        except Exception as e:
            return Response(
                {'error': f'Failed to report store closed: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


    
    def report_item_unavailable(self, request):
        """
        Report that specific items are unavailable at store
        POST /api/v1/orders/report_item_unavailable
        Body: {
            order_id: string,
            store_id: int,
            item_ids: array of int,
            photo_url: string (optional)
        }
        """
        try:
            order_id = request.data.get('order_id')
            store_id = request.data.get('store_id')
            item_ids = request.data.get('item_ids', [])
            
            if not order_id or not store_id or not item_ids:
                return Response(
                    {'error': 'order_id, store_id, and item_ids are required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            if not isinstance(item_ids, list) or len(item_ids) == 0:
                return Response(
                    {'error': 'item_ids must be a non-empty array'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Get rider
            try:
                rider = request.user.rider_profile
            except Rider.DoesNotExist:
                return Response(
                    {'error': 'Rider profile not found'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            try:
                order = get_order_by_identifier(order_id)
            except Order.DoesNotExist:
                return Response(
                    {'error': 'Order not found'},
                    status=status.HTTP_404_NOT_FOUND
                )
            
            if order.rider != rider:
                return Response(
                    {'error': 'Order not assigned to this rider'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Validate items belong to this order
            from main.models import OrderItem
            valid_items = OrderItem.objects.filter(
                order=order,
                id__in=item_ids
            ).count()
            
            if valid_items != len(item_ids):
                return Response(
                    {'error': 'Some item IDs are invalid for this order'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Persist incident record before firing signal
            from main.models import PickupLocation as PL
            pickup_for_incident = PL.objects.filter(
                store_id=store_id, order=order
            ).first()
            incident = RiderIncident.objects.create(
                order=order,
                rider=rider,
                incident_type='item_unavailable',
                subject=f'Item(s) unavailable — order {order.main_app_order_id or order.id}',
                description=request.data.get('notes', ''),
                pickup_location=pickup_for_incident,
                store_id=str(store_id),
                order_item_ids=item_ids,
                main_app_order_id=str(order.main_app_order_id or ''),
                source_action='report_item_unavailable',
                priority='normal',
            )
            RiderPerformanceSnapshot.capture(incident=incident, rider=rider)

            # Send item unavailable report via signal (handles RabbitMQ publishing)
            item_unavailable_reported.send(
                sender=Order,
                order=order,
                store_id=store_id,
                item_ids=item_ids,
                rider=rider
            )
            
            return Response({
                'success': True,
                'message': f'{len(item_ids)} item(s) reported as unavailable',
                'incident_number': incident.incident_number,
            }, status=status.HTTP_200_OK)
        
        except Exception as e:
            return Response(
                {'error': f'Failed to report item unavailable: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


    def submit_proof_of_delivery(self, request):
        """
        Submit proof of delivery with photo and location
        POST /api/v1/orders/submit_proof_of_delivery
        FormData: {
            order_id: string,
            verification_method: 'photo',
            photo: File,
            latitude: float,
            longitude: float,
            notes: string (optional),
            delivered_to: string
        }
        """
        try:
            order_id = request.data.get('order_id')
            
            # Get rider and validate
            try:
                rider = request.user.rider_profile
            except Rider.DoesNotExist:
                return Response(
                    {'error': 'Rider profile not found'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            try:
                order = get_order_by_identifier(order_id)
            except Order.DoesNotExist:
                return Response(
                    {'error': 'Order not found'},
                    status=status.HTTP_404_NOT_FOUND
                )
            
            if order.rider != rider:
                return Response({'error': 'Order not assigned to this rider'}, 
                              status=status.HTTP_403_FORBIDDEN)
            
            # Create ProofOfDelivery
            proof = ProofOfDelivery.objects.create(
                order=order,
                verification_method=request.data.get('verification_method', 'photo'),
                photo=request.FILES.get('photo'),
                notes=request.data.get('notes', ''),
                latitude=request.data.get('latitude'),
                longitude=request.data.get('longitude')
            )

            order.delivered_to = request.data.get('delivered_to', 'left_at_door')
            order.delivery_notes = request.data.get('notes', '')

            from main.rabbitmq.publisher import RabbitMQPublisher
            publisher = RabbitMQPublisher()

            from main.utils.image_util import get_full_media_url, resolve_storage_file_url

            photo_url = resolve_storage_file_url(request, proof.photo)
            if not photo_url and proof.photo:
                photo_url = get_full_media_url(getattr(proof.photo, "name", None))
            published = publisher.publish_delivery_confirmation(
                main_app_order_id=order.main_app_order_id,
                delivered_at=timezone.now().isoformat(),
                proof_of_delivery={
                    'photo_url': photo_url,
                    'delivered_to': order.delivered_to,
                    'delivery_notes': order.delivery_notes,
                    'latitude': float(proof.latitude) if proof.latitude else None,
                    'longitude': float(proof.longitude) if proof.longitude else None,
                }
            )

            if not published:
                return Response(
                    {'error': 'Failed to notify main app of delivery. Please try again.'},
                    status=status.HTTP_502_BAD_GATEWAY
                )

            order.change_status('delivered', changed_by=rider,
                               notes="Delivered with photo proof")
            
            return Response({
                'success': True,
                'message': 'Delivery proof submitted successfully'
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            return Response(
                {'error': f'Failed to submit proof of delivery: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def _create_notification(self, user, title, message, notification_type, data):
        """Helper to create notification"""
        try:
            Notification.objects.create(
                user=user,
                title=title,
                message=message,
                notification_type=notification_type,
                data=data
            )
        except Exception as e:
            logger = __import__('logging').getLogger(__name__)
            logger.error(f"Failed to create notification: {str(e)}")

