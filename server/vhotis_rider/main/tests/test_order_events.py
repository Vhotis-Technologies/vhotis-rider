"""
Tests for rider lifecycle RabbitMQ publish helpers.
"""
from unittest.mock import patch, MagicMock

from django.test import TestCase
from django.utils import timezone

from main.rabbitmq.order_events import publish_order_lifecycle_event


class PublishOrderLifecycleEventTestCase(TestCase):
    def setUp(self):
        self.order = MagicMock()
        self.order.main_app_order_id = "ORD-100"
        self.order.estimated_delivery_time = None

        self.rider = MagicMock()
        self.rider.id = 7
        self.rider.latitude = 51.5
        self.rider.longitude = -0.12

    @patch("main.rabbitmq.order_events.RabbitMQPublisher")
    def test_publish_order_picked_up(self, mock_publisher_cls):
        publisher = mock_publisher_cls.return_value

        result = publish_order_lifecycle_event(
            self.order, "order_picked_up", rider=self.rider, notes="Picked up"
        )

        self.assertTrue(result)
        publisher.publish_order_picked_up.assert_called_once_with(
            "ORD-100", rider_id=7, notes="Picked up"
        )

    @patch("main.rabbitmq.order_events.RabbitMQPublisher")
    def test_publish_rider_arrived_pickup_includes_location(self, mock_publisher_cls):
        publisher = mock_publisher_cls.return_value

        publish_order_lifecycle_event(
            self.order, "rider_arrived_pickup", rider=self.rider
        )

        publisher.publish_rider_arrived_pickup.assert_called_once_with(
            "ORD-100",
            rider_id=7,
            location={"latitude": 51.5, "longitude": -0.12},
        )

    @patch("main.rabbitmq.order_events.RabbitMQPublisher")
    def test_publish_rider_assigned_optional_phone_via_publisher(self, mock_publisher_cls):
        from main.rabbitmq.publisher import RabbitMQPublisher

        publisher = RabbitMQPublisher()
        with patch.object(
            RabbitMQPublisher, "_publish_status_message", return_value=True
        ) as mock_publish:
            publisher.publish_rider_assigned(
                main_app_order_id="ORD-100",
                rider_id=7,
                rider_name="Alex",
                assigned_at=timezone.now().isoformat(),
            )
            message = mock_publish.call_args[0][0]
            self.assertEqual(message["message_type"], "rider_assigned")
            self.assertEqual(message["rider_phone"], "")
