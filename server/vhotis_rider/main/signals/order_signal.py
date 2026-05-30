"""
Signal handlers for Order model events
Handles RabbitMQ publishing and other side effects
"""
from django.dispatch import receiver, Signal
from django.db.models.signals import post_save, pre_save
from django.utils import timezone
from main.models import Order
from main.rabbitmq.publisher import RabbitMQPublisher
import logging

logger = logging.getLogger(__name__)

# Custom signals for order events
verification_code_submitted = Signal()
store_closed_reported = Signal()
item_unavailable_reported = Signal()


@receiver(post_save, sender=Order)
def handle_order_structured_data(sender, instance, created, **kwargs):
    """Handle order creation"""
    if created:
        # Handle new order creation if needed
        pass


@receiver(verification_code_submitted)
def handle_verification_code_submission(sender, order, verification_code, rider, **kwargs):
    """
    Handle verification code submission
    Publishes verification request to main app via RabbitMQ
    """
    try:
        publisher = RabbitMQPublisher()
        
        message = {
            "message_type": "verify_delivery_code",
            "main_app_order_id": order.main_app_order_id,
            "entered_code": verification_code,
            "rider_id": str(rider.id),
            "timestamp": timezone.now().isoformat()
        }
        
        success = publisher.publish_verification_request(message)
        
        if not success:
            # Reset pending status if publishing failed
            order.code_verification_pending = False
            order.save(update_fields=['code_verification_pending', 'updated_at'])
            logger.error(f"Failed to publish verification request for order {order.main_app_order_id}")
        
        return success
        
    except Exception as e:
        logger.error(f"Error handling verification code submission: {str(e)}")
        # Reset pending status on error
        order.code_verification_pending = False
        order.save(update_fields=['code_verification_pending', 'updated_at'])
        return False


@receiver(store_closed_reported)
def handle_store_closed_report(sender, order, pickup_location, rider, **kwargs):
    """
    Handle store closed report
    Publishes store closed report to main app via RabbitMQ
    """
    try:
        publisher = RabbitMQPublisher()
        
        success = publisher.publish_store_closed_report(
            main_app_order_id=order.main_app_order_id,
            store_id=pickup_location.store_id,
            store_name=pickup_location.store_name,
            pickup_location_id=str(pickup_location.id),
            rider_id=str(rider.id),
        )
        
        if success:
            logger.info(f"Store closed report published for order {order.main_app_order_id}")
        else:
            logger.error(f"Failed to publish store closed report for order {order.main_app_order_id}")
        
        return success
        
    except Exception as e:
        logger.error(f"Error handling store closed report: {str(e)}")
        return False


@receiver(item_unavailable_reported)
def handle_item_unavailable_report(sender, order, store_id, item_ids, rider, **kwargs):
    """
    Handle item unavailable report
    Publishes item unavailable report to main app via RabbitMQ
    """
    try:
        publisher = RabbitMQPublisher()
        
        success = publisher.publish_item_unavailable_report(
            main_app_order_id=order.main_app_order_id,
            store_id=store_id,
            item_ids=item_ids,
        )
        
        if success:
            logger.info(f"Item unavailable report published for order {order.main_app_order_id}, {len(item_ids)} items")
        else:
            logger.error(f"Failed to publish item unavailable report for order {order.main_app_order_id}")
        
        return success
        
    except Exception as e:
        logger.error(f"Error handling item unavailable report: {str(e)}")
        return False
