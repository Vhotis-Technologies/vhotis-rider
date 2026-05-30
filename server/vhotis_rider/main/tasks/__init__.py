"""
Celery task package for the rider app.

Importing tasks here ensures autodiscover registers them on the worker.
"""
from main.tasks.order_task import (
    find_and_assign_rider,
    notify_available_riders,
    process_new_order,
)
from main.tasks.location_tasks import check_proximity_and_notify
from main.tasks.notifications import (
    send_order_notification_to_rider,
    send_push_notification,
)

__all__ = [
    "process_new_order",
    "find_and_assign_rider",
    "notify_available_riders",
    "check_proximity_and_notify",
    "send_push_notification",
    "send_order_notification_to_rider",
]
