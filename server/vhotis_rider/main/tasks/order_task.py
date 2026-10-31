"""
Celery tasks for processing orders from RabbitMQ
"""
from celery import shared_task
from celery.exceptions import Retry
from django.db import transaction
from django.utils import timezone
import logging
from main.tasks.location_tasks import get_available_riders_near_pickup
from main.tasks.notifications import send_order_notification_to_rider
from main.utils.redis_util import connect_to_redis

logger = logging.getLogger(__name__)

RIDER_SEARCH_BASE_RADIUS_M = 5_000
RIDER_SEARCH_MAX_RADIUS_M = 30_000
RIDER_SEARCH_RADIUS_STEP_FACTOR = 0.5


def _rider_search_radius_meters(retry_attempt: int) -> int:
    """Search radius for a given Celery retry (expands until capped at max)."""
    radius = RIDER_SEARCH_BASE_RADIUS_M * (
        1 + retry_attempt * RIDER_SEARCH_RADIUS_STEP_FACTOR
    )
    return min(int(radius), RIDER_SEARCH_MAX_RADIUS_M)


def _rider_search_at_max_radius(retry_attempt: int) -> bool:
    return _rider_search_radius_meters(retry_attempt) >= RIDER_SEARCH_MAX_RADIUS_M


def _rider_search_max_attempts() -> int:
    """Attempts from base radius through the 30 km cap (inclusive)."""
    attempt = 0
    while not _rider_search_at_max_radius(attempt):
        attempt += 1
    return attempt + 1


def _rider_search_celery_max_retries() -> int:
    """Celery retries needed to expand from base radius to max radius."""
    return _rider_search_max_attempts() - 1


RIDER_SEARCH_CELERY_MAX_RETRIES = _rider_search_celery_max_retries()


@shared_task
def process_new_order(message):
    """
    Process new order message from main app
    Creates order in database and triggers async rider search
    
    Args:
        message: Order message dictionary from RabbitMQ
        
    Returns:
        dict: Success/failure status and details
    """
    try:
        from main.rabbitmq.message_parser import OrderMessageParser
        from main.rabbitmq.publisher import RabbitMQPublisher
        from main.models import Order, PickupLocation, DeliveryLocation, OrderItem
        
        # Validate message
        is_valid, error_msg = OrderMessageParser.validate_message(message)
        if not is_valid:
            logger.error(f"Invalid order message: {error_msg}")
            return {
                'status': 'error',
                'message': f'Message validation failed: {error_msg}'
            }
        
        main_app_order_id = message['main_app_order_id']

        logger.info(f"Processing order {main_app_order_id}")
        
        # Check if order already exists (prevent duplicates)
        if Order.objects.filter(main_app_order_id=main_app_order_id).exists():
            logger.warning(f"Order {main_app_order_id} already exists, skipping")
            return {
                'status': 'duplicate',
                'message': f'Order {main_app_order_id} already exists'
            }
        
        # Parse message data
        order_data = OrderMessageParser.parse_order_data(message)
        pickup_locations_data = OrderMessageParser.parse_pickup_locations(message)
        delivery_location_data = OrderMessageParser.parse_delivery_location(message)
        
        # Create order and related objects in a transaction (NO RIDER ASSIGNED YET)
        with transaction.atomic():
            # Create Order without rider
            order = Order.objects.create(**order_data)
            #logger.info(f"Created order {order.id} for main app order {main_app_order_id}")
            logger.info(f"Created order {order.id} for main app order {main_app_order_id}")
            print(f"Created order {order.id} for main app order {main_app_order_id}")
            
            # Create Pickup Locations
            for pickup_data in pickup_locations_data:
                # Extract items before creating pickup location
                items = pickup_data.pop('items', [])
                
                pickup_location = PickupLocation.objects.create(
                    order=order,
                    **pickup_data
                )
                #logger.info(f"Created pickup location for {pickup_data['store_name']}")
                logger.info(f"Created pickup location for {pickup_data['store_name']}")
                print(f"Created pickup location for {pickup_data['store_name']}")
                
                # Create Order Items for this pickup location
                item_objects = OrderMessageParser.parse_order_items({'items': items})
                for item_data in item_objects:
                    OrderItem.objects.create(
                        order=order,
                        pickup_location=pickup_location,
                        **item_data
                    )
                #logger.info(f"Created {len(items)} items for pickup location")
                print(f"Created {len(items)} items for pickup location")
            
            # Create Delivery Location
            delivery_location = DeliveryLocation.objects.create(
                order=order,
                **delivery_location_data
            )
            # logger.info(f"Created delivery location for {delivery_location_data['delivery_name']}")
            print(f"Created delivery location for {delivery_location_data['delivery_name']}")
            
            # Set initial status to searching_rider
            order.change_status('searching_rider', notes='Order received, searching for available rider')
        
        # Send immediate confirmation to main app with timestamp
        try:
            publisher = RabbitMQPublisher()
            if publisher.publish_order_received_confirmation(
                main_app_order_id=main_app_order_id,
                rider_app_order_id=str(order.id),
                status='searching_rider',
            ):
                logger.info(f"Sent confirmation to main app for order {main_app_order_id}")
            else:
                logger.warning(
                    f"Failed to publish order received confirmation for {main_app_order_id}"
                )
        except Exception as e:
            logger.warning(f"Failed to send confirmation to main app: {str(e)}")
            # Don't fail the task if confirmation fails
        
        # Trigger async rider search
        find_and_assign_rider.delay(order_id=str(order.id))
        logger.info(f"Triggered rider search for order {order.id}")
        
        logger.info(
            f"Successfully processed order {main_app_order_id} with "
            f"{len(pickup_locations_data)} pickup locations. Rider search initiated."
        )
        
        return {
            'status': 'success',
            'rider_app_order_id': str(order.id),
            'main_app_order_id': main_app_order_id,
            'pickup_count': len(pickup_locations_data),
            'message': 'Order created, searching for rider'
        }
        
    except Exception as e:
        logger.error(f"Error processing order {message.get('main_app_order_id')}: {str(e)}")
        
        # Send failure notification to main app
        try:
            from main.rabbitmq.publisher import RabbitMQPublisher
            publisher = RabbitMQPublisher()
            publisher.publish_order_processing_failed(
                main_app_order_id=message.get('main_app_order_id'),
                error=str(e)
            )
        except Exception as pub_error:
            logger.error(f"Failed to notify main app of failure: {str(pub_error)}")
        
        return {
            'status': 'error',
            'message': f'Failed to process order: {str(e)}'
        }


@shared_task(bind=True, max_retries=RIDER_SEARCH_CELERY_MAX_RETRIES, acks_late=True)
def find_and_assign_rider(self, order_id):
    """
    Find and assign an available rider to an order
    Uses Redis geospatial queries to find nearby riders
    Retries with expanding search radius until 30 km, then fails
    
    Args:
        order_id: Order ID to assign rider to
        
    Returns:
        dict: Success/failure status and rider details
    """
    from main.models import Order
    from main.rabbitmq.publisher import RabbitMQPublisher

    try:
        try:
            order = Order.objects.get(id=order_id)
        except Order.DoesNotExist:
            logger.error(f"Order {order_id} not found")
            return {'status': 'error', 'message': 'Order not found'}

        # Ensure the order is not already assigned to a rider
        if order.rider_id:
            logger.info(
                "Order %s already assigned to rider %s; skipping search",
                order.main_app_order_id,
                order.rider_id,
            )
            return {
                'status': 'already_assigned',
                'order_id': str(order.id),
                'rider_id': order.rider_id,
            }

        # Ensure the order has a valid pickup location
        first_pickup = order.pickup_locations.first()
        if not first_pickup or not first_pickup.latitude or not first_pickup.longitude:
            logger.error(f"Order {order_id} has no valid pickup location with coordinates")
            return {'status': 'error', 'message': 'No valid pickup location'}

        retry_attempt = self.request.retries
        radius = _rider_search_radius_meters(retry_attempt)
        max_attempts = _rider_search_max_attempts()
        at_max_radius = _rider_search_at_max_radius(retry_attempt)

        print(
            f"Searching for riders within {radius}m of pickup location "
            f"for order {order.main_app_order_id} "
            f"(attempt {retry_attempt + 1}/{max_attempts}, max {RIDER_SEARCH_MAX_RADIUS_M}m)"
        )

        # Connect to Redis
        redis_client = connect_to_redis()
        if not redis_client:
            logger.warning("Redis unavailable for rider search on order %s", order_id)
            if at_max_radius:
                return {'status': 'error', 'message': 'Redis connection failed'}
            raise self.retry(countdown=30 * (2 ** retry_attempt))

        available_riders = get_available_riders_near_pickup(
            latitude=float(first_pickup.latitude),
            longitude=float(first_pickup.longitude),
            radius_meters=int(radius),
            redis_client=redis_client,
        )

        logger.info(
            "Found %s dispatchable rider(s) within %.0fm for order %s",
            len(available_riders),
            radius,
            order.main_app_order_id,
        )

        if available_riders:
            # Assign the closest rider (list is already sorted by distance)
            rider_data = available_riders[0]
            rider = rider_data['rider']
            distance = rider_data['distance']
            
            # Assign rider to order
            with transaction.atomic():
                order.rider = rider
                order.assigned_at = timezone.now()
                order.save()
                order.change_status(
                    'rider_found',
                    changed_by=rider,
                    notes=f'Assigned to {rider.user.full_name}, distance: {distance:.0f}m'
                )
            
            logger.info(
                f"Successfully assigned rider {rider.id} ({rider.user.full_name}) "
                f"to order {order.main_app_order_id}. Distance: {distance:.0f}m"
            )
            
            # Send rider assignment notification to main app
            try:
                publisher = RabbitMQPublisher()
                if publisher.publish_rider_assigned(
                    main_app_order_id=order.main_app_order_id,
                    rider_id=rider.id,
                    rider_name=rider.user.full_name,
                    assigned_at=order.assigned_at.isoformat(),
                    rider_phone=getattr(rider.user, 'phone', None) or '',
                    distance_meters=distance,
                ):
                    logger.info(
                        f"Sent rider assignment notification to main app "
                        f"for order {order.main_app_order_id}"
                    )
                else:
                    logger.warning(
                        f"Failed to publish rider_assigned for order {order.main_app_order_id}"
                    )
            except Exception as e:
                logger.warning(f"Failed to send rider assignment to main app: {str(e)}")
                # Don't fail the task if notification fails
            
            try:
                send_order_notification_to_rider.delay(
                    rider_id=rider.id,
                    order_id=str(order.id),
                )
            except Exception as notify_error:
                logger.warning(
                    "Failed to queue rider push notification for order %s: %s",
                    order.main_app_order_id,
                    notify_error,
                )
            
            return {
                'status': 'success',
                'order_id': str(order.id),
                'rider_id': rider.id,
                'rider_name': rider.user.full_name,
                'distance': distance
            }

        logger.warning(
            "No available riders found for order %s within %sm (attempt %s/%s)",
            order.main_app_order_id,
            radius,
            retry_attempt + 1,
            max_attempts,
        )

        if at_max_radius:
            publisher = RabbitMQPublisher()
            publisher.publish_rider_search_failed(
                main_app_order_id=order.main_app_order_id,
                reason=(
                    f'No available riders found within {RIDER_SEARCH_MAX_RADIUS_M // 1000}km '
                    'after expanding search radius'
                ),
                retry_count=retry_attempt + 1,
            )
            return {
                'status': 'failed',
                'message': (
                    f'No riders available within {RIDER_SEARCH_MAX_RADIUS_M // 1000}km search radius'
                ),
                'retry_count': retry_attempt + 1,
                'max_radius_m': RIDER_SEARCH_MAX_RADIUS_M,
            }

        countdown = min(30 * (2 ** retry_attempt), 300)
        raise self.retry(countdown=countdown)

    except Retry:
        raise
    except self.MaxRetriesExceededError:
        try:
            order = Order.objects.get(id=order_id)
            publisher = RabbitMQPublisher()
            publisher.publish_rider_search_failed(
                main_app_order_id=order.main_app_order_id,
                reason=(
                    f'No available riders found within {RIDER_SEARCH_MAX_RADIUS_M // 1000}km '
                    'after expanding search radius'
                ),
                retry_count=_rider_search_max_attempts(),
            )
        except Exception as exc:
            logger.error("Failed to handle max retries for order %s: %s", order_id, exc)

        return {
            'status': 'failed',
            'message': (
                f'No riders available within {RIDER_SEARCH_MAX_RADIUS_M // 1000}km search radius'
            ),
            'retry_count': _rider_search_max_attempts(),
            'max_radius_m': RIDER_SEARCH_MAX_RADIUS_M,
        }
    except Exception as e:
        logger.error(f"Error finding rider for order {order_id}: {str(e)}")
        if _rider_search_at_max_radius(self.request.retries):
            return {
                'status': 'error',
                'message': f'Failed after reaching max search radius: {str(e)}',
            }
        raise self.retry(exc=e, countdown=min(60 * (2 ** self.request.retries), 300))


@shared_task
def notify_available_riders(order_id):
    """
    Notify available riders about new order (push notifications)
    DEPRECATED: Replaced by find_and_assign_rider which auto-assigns closest rider
    
    Args:
        order_id: Order ID to notify riders about
    """
    try:
        from main.models import Order, User
        
        order = Order.objects.get(id=order_id)
        
        # TODO: Implement rider notification logic
        # 1. Find available riders near pickup location
        # 2. Send push notifications to eligible riders
        # 3. Track who was notified
        
        logger.info(f"Notified riders about order {order.main_app_order_id}")
        
    except Order.DoesNotExist:
        logger.error(f"Order {order_id} not found for rider notification")
    except Exception as e:
        logger.error(f"Error notifying riders about order {order_id}: {str(e)}")

