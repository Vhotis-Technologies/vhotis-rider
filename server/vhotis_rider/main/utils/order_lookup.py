"""Resolve rider orders by rider UUID or main app order id."""
from django.db.models import Q

from main.models import Order


def get_order_by_identifier(order_id: str) -> Order:
    """
    Look up an order using either the rider app's UUID primary key
    or the main marketplace order id (e.g. X300713786821732).
    """
    if not order_id:
        raise Order.DoesNotExist()
    return Order.objects.get(
        Q(pk=order_id) | Q(main_app_order_id=order_id)
    )
