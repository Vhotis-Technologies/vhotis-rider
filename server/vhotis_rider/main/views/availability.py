"""
Rider online/offline and availability location endpoints.
"""
import logging

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from main.models import Rider
from main.services.location_service import LocationService
from main.tasks.location_tasks import remove_rider_location

logger = logging.getLogger(__name__)


def _availability_payload(rider):
    active_order = rider.get_active_delivery_order()
    return {
        'success': True,
        'online': rider.is_location_sharing_active(),
        'status': rider.status,
        'has_active_order': active_order is not None,
        'active_order_id': str(active_order.id) if active_order else None,
        'main_app_order_id': active_order.main_app_order_id if active_order else None,
    }


class RiderAvailabilityView(APIView):
    """
    Rider online/offline and availability sync.
    GET  /api/v1/rider/availability/?latitude=&longitude=  — restore state on app launch
    POST /api/v1/rider/availability/  — toggle online/offline
    Body: { online: bool, latitude?: float, longitude?: float }
    """

    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            try:
                rider = request.user.rider_profile
            except Rider.DoesNotExist:
                return Response(
                    {'error': 'Rider profile not found'},
                    status=status.HTTP_403_FORBIDDEN,
                )

            latitude = request.query_params.get('latitude')
            longitude = request.query_params.get('longitude')
            if latitude is not None and longitude is not None:
                rider.sync_availability(float(latitude), float(longitude))
            else:
                rider.sync_availability()

            payload = _availability_payload(rider)
            if payload['has_active_order'] and payload['online']:
                payload['message'] = (
                    'Active delivery in progress — you are online'
                )
            return Response(payload, status=status.HTTP_200_OK)
        except ValueError as exc:
            return Response({'error': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as exc:
            logger.error('Error fetching rider availability: %s', exc)
            return Response(
                {'error': f'Failed to fetch availability: {str(exc)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

    def post(self, request):
        try:
            online = request.data.get('online')
            if online is None:
                return Response(
                    {'error': 'online is required'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            try:
                rider = request.user.rider_profile
            except Rider.DoesNotExist:
                return Response(
                    {'error': 'Rider profile not found'},
                    status=status.HTTP_403_FORBIDDEN,
                )

            if online:
                latitude = request.data.get('latitude')
                longitude = request.data.get('longitude')
                if latitude is None or longitude is None:
                    return Response(
                        {'error': 'latitude and longitude are required when going online'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                try:
                    rider.go_online()
                    registered = rider.sync_availability(
                        float(latitude), float(longitude)
                    )
                except ValueError as exc:
                    return Response(
                        {'error': str(exc)},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                if not registered:
                    return Response(
                        {
                            **_availability_payload(rider),
                            'success': False,
                            'message': 'Went online but failed to register location in Redis',
                        },
                        status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    )

                return Response(
                    {
                        **_availability_payload(rider),
                        'message': 'You are now online and available for deliveries',
                    },
                    status=status.HTTP_200_OK,
                )

            try:
                rider.go_offline()
            except ValueError as exc:
                return Response(
                    {'error': str(exc)},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            remove_rider_location(str(rider.id))
            return Response(
                {
                    **_availability_payload(rider),
                    'online': False,
                    'message': 'You are now offline',
                },
                status=status.HTTP_200_OK,
            )

        except ValueError as exc:
            return Response({'error': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as exc:
            logger.error("Error updating rider availability: %s", exc)
            return Response(
                {'error': f'Failed to update availability: {str(exc)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class AvailabilityLocationView(APIView):
    """
    Heartbeat while online — keeps Redis geospatial index fresh.
    POST /api/v1/location/availability/
    Body: { latitude: float, longitude: float }
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Store this online rider's latest point. No order id is required.

        The phone calls this about every 15 seconds while status is online,
        including during a delivery. ``register_rider_availability`` refreshes
        the ops snapshot and, when the rider has moved, the presence stream.
        """
        try:
            latitude = request.data.get('latitude')
            longitude = request.data.get('longitude')
            if latitude is None or longitude is None:
                return Response(
                    {'error': 'latitude and longitude are required'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            try:
                rider = request.user.rider_profile
            except Rider.DoesNotExist:
                return Response(
                    {'error': 'Rider profile not found'},
                    status=status.HTTP_403_FORBIDDEN,
                )

            if not rider.is_location_sharing_active():
                rider.sync_availability()
            if not rider.is_location_sharing_active():
                return Response(
                    {'error': 'Rider must be online to send availability location'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            location_service = LocationService()
            success = location_service.register_rider_availability(
                str(rider.id),
                float(latitude),
                float(longitude),
                name=rider.user.full_name,
            )
            if success:
                rider.update_location(float(latitude), float(longitude))
                return Response(
                    {'success': True, 'message': 'Availability location updated'},
                    status=status.HTTP_200_OK,
                )

            return Response(
                {'success': False, 'message': 'Failed to update availability location'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        except ValueError as exc:
            return Response({'error': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as exc:
            logger.error("Error updating availability location: %s", exc)
            return Response(
                {'error': f'Failed to update location: {str(exc)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
