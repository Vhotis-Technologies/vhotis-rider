"""
Push notification tasks for the rider app.
"""
import logging

from celery import shared_task
from exponent_server_sdk import PushClient, PushMessage

logger = logging.getLogger(__name__)


@shared_task
def send_push_notification(user_id, title, message, notification_type, data=None):
    """Send an Expo push notification to a rider user."""
    from main.models import Notification, User

    try:
        user = User.objects.get(id=user_id)
    except User.DoesNotExist:
        logger.warning("Push notification skipped: user %s not found", user_id)
        return f"User {user_id} not found"

    if not user.push_token or not user.allow_notifications:
        logger.info(
            "Push notification skipped for user %s: missing token or notifications disabled",
            user_id,
        )
        return (
            f"Push notification not sent: user {user_id} has no token "
            "or has disabled notifications"
        )

    notification_data = {
        "type": notification_type,
        "title": title,
        "body": message,
    }
    if data:
        notification_data.update(data)

    try:
        Notification.objects.create(
            user=user,
            title=title,
            message=message,
            notification_type=notification_type,
            data=data or {},
        )
    except Exception as exc:
        logger.warning("Failed to persist in-app notification for user %s: %s", user_id, exc)

    try:
        push_client = PushClient()
        response = push_client.publish(
            PushMessage(
                to=user.push_token,
                title=title,
                body=message,
                data=notification_data,
                category="RIDER_ORDER_NOTIFICATION",
                sound="default",
            )
        )
        if response and hasattr(response, "data") and response.data:
            logger.info("Push notification sent to user %s", user_id)
            return f"Push notification sent successfully to user {user_id}"

        logger.warning("Push notification failed for user %s: invalid response", user_id)
        return f"Push notification failed for user {user_id}: invalid response"
    except Exception as exc:
        error_msg = f"Failed to send push notification to user {user_id}: {exc}"
        logger.error(error_msg)
        return error_msg


@shared_task
def send_order_notification_to_rider(rider_id, order_id):
    """Notify the assigned rider that a new delivery is ready."""
    from main.models import Order, Rider

    try:
        rider = Rider.objects.select_related("user").get(id=rider_id)
        order = Order.objects.get(id=order_id)
    except (Rider.DoesNotExist, Order.DoesNotExist) as exc:
        logger.error(
            "Order assignment notification skipped: rider=%s order=%s (%s)",
            rider_id,
            order_id,
            exc,
        )
        return {"status": "error", "message": str(exc)}

    pickup = order.pickup_locations.first()
    pickup_name = pickup.store_name if pickup else "pickup location"
    title = "New delivery assigned"
    message = f"You have a new delivery from {pickup_name}. Tap to view details."

    send_push_notification.delay(
        user_id=rider.user_id,
        title=title,
        message=message,
        notification_type="new_order",
        data={
            "order_id": str(order.id),
            "main_app_order_id": order.main_app_order_id,
        },
    )

    logger.info(
        "Queued new-order push for rider %s, order %s",
        rider_id,
        order.main_app_order_id,
    )
    return {
        "status": "queued",
        "rider_id": rider_id,
        "order_id": str(order.id),
    }
