"""
Helpers to publish rider lifecycle events to the main app via RabbitMQ.
"""
import logging

from main.rabbitmq.publisher import RabbitMQPublisher

logger = logging.getLogger(__name__)


def _rider_location(rider):
    if rider is None:
        return {}
    if rider.latitude is None or rider.longitude is None:
        return {}
    return {
        "latitude": float(rider.latitude),
        "longitude": float(rider.longitude),
    }


def publish_order_lifecycle_event(order, message_type, rider=None, notes=None):
    """
    Publish a lifecycle event for an order to the main app.

    Returns True when publish succeeds, False otherwise.
    """
    publisher = RabbitMQPublisher()
    main_app_order_id = order.main_app_order_id
    rider_id = rider.id if rider else None
    location = _rider_location(rider)

    try:
        if message_type == "rider_accepted":
            return publisher.publish_rider_accepted(
                main_app_order_id, rider_id=rider_id, notes=notes
            )
        if message_type == "rider_arrived_pickup":
            return publisher.publish_rider_arrived_pickup(
                main_app_order_id, rider_id=rider_id, location=location
            )
        if message_type == "order_picked_up":
            return publisher.publish_order_picked_up(
                main_app_order_id, rider_id=rider_id, notes=notes
            )
        if message_type == "order_in_transit":
            eta = None
            if order.estimated_delivery_time:
                eta = order.estimated_delivery_time.isoformat()
            return publisher.publish_order_in_transit(
                main_app_order_id,
                rider_id=rider_id,
                location=location,
                estimated_arrival=eta,
            )
        if message_type == "rider_arrived_delivery":
            return publisher.publish_rider_arrived_delivery(
                main_app_order_id, rider_id=rider_id, location=location
            )
        logger.warning("Unknown lifecycle message type: %s", message_type)
        return False
    except Exception as exc:
        logger.error(
            "Failed to publish %s for order %s: %s",
            message_type,
            main_app_order_id,
            exc,
        )
        return False
