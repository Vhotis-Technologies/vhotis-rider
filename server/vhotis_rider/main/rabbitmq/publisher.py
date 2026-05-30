"""
RabbitMQ publisher for sending messages to main app
"""
import pika
import json
from django.utils import timezone
from .connection import RabbitMQConnection
from .config import QUEUES, EXCHANGES, ROUTING_KEYS
import logging

logger = logging.getLogger(__name__)

class RabbitMQPublisher:
    """Publisher for sending messages to main app via RabbitMQ"""
    
    def __init__(self):
        self.connection_manager = RabbitMQConnection()
    
    def _ensure_connection(self):
        """Ensure connection is active"""
        if not self.connection_manager.is_connected():
            self.connection_manager.connect()
    
    def publish_order_status_update(self, main_app_order_id, status, rider_id=None, notes=None):
        """
        Publish order status update to main app
        
        Args:
            main_app_order_id: Order ID from main app
            status: New order status
            rider_id: ID of rider (if assigned)
            notes: Additional notes
            
        Returns:
            bool: True if published successfully, False otherwise
        """
        try:
            self._ensure_connection()
            channel = self.connection_manager.channel
            
            message = {
                "message_type": "order_status_update",
                "main_app_order_id": main_app_order_id,
                "status": status,
                "rider_id": rider_id,
                "notes": notes,
                "timestamp": timezone.now().isoformat()
            }
            
            channel.basic_publish(
                exchange=EXCHANGES['DIRECT'],
                routing_key=ROUTING_KEYS['STATUS_UPDATE'],
                body=json.dumps(message),
                properties=pika.BasicProperties(
                    delivery_mode=2,  # Persistent
                    content_type='application/json'
                )
            )
            
            logger.info(f"Published status update for order {main_app_order_id}: {status}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to publish status update: {str(e)}")
            return False
    
    def publish_order_received_confirmation(self, main_app_order_id, rider_app_order_id, status):
        """
        Send confirmation that order was received and processed
        
        Args:
            main_app_order_id: Order ID from main app
            rider_app_order_id: Order ID in rider app
            status: Processing status (received, error, etc.)
            
        Returns:
            bool: True if published successfully
        """
        try:
            self._ensure_connection()
            channel = self.connection_manager.channel
            
            message = {
                "message_type": "order_received_confirmation",
                "main_app_order_id": main_app_order_id,
                "rider_app_order_id": rider_app_order_id,
                "status": status,
                "timestamp": timezone.now().isoformat()
            }
            
            channel.basic_publish(
                exchange=EXCHANGES['DIRECT'],
                routing_key=ROUTING_KEYS['STATUS_UPDATE'],
                body=json.dumps(message),
                properties=pika.BasicProperties(
                    delivery_mode=2,
                    content_type='application/json'
                )
            )
            
            logger.info(f"Published order received confirmation for {main_app_order_id}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to publish confirmation: {str(e)}")
            return False
    
    def publish_order_processing_failed(self, main_app_order_id, error):
        """
        Notify main app that order processing failed
        
        Args:
            main_app_order_id: Order ID from main app
            error: Error message
            
        Returns:
            bool: True if published successfully
        """
        try:
            self._ensure_connection()
            channel = self.connection_manager.channel
            
            message = {
                "message_type": "order_processing_failed",
                "main_app_order_id": main_app_order_id,
                "error": error,
                "timestamp": timezone.now().isoformat()
            }
            
            channel.basic_publish(
                exchange=EXCHANGES['DIRECT'],
                routing_key=ROUTING_KEYS['STATUS_UPDATE'],
                body=json.dumps(message),
                properties=pika.BasicProperties(
                    delivery_mode=2,
                    content_type='application/json'
                )
            )
            
            logger.info(f"Published processing failure for {main_app_order_id}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to publish failure notification: {str(e)}")
            return False
    
    def publish_delivery_confirmation(self, main_app_order_id, delivered_at, proof_of_delivery=None):
        """
        Publish delivery confirmation to main app
        
        Args:
            main_app_order_id: Order ID from main app
            delivered_at: Delivery timestamp
            proof_of_delivery: Proof of delivery data (photo URL, code, etc.)
            
        Returns:
            bool: True if published successfully
        """
        try:
            self._ensure_connection()
            channel = self.connection_manager.channel
            
            message = {
                "message_type": "order_delivered",
                "main_app_order_id": main_app_order_id,
                "delivered_at": delivered_at,
                "proof_of_delivery": proof_of_delivery,
                "timestamp": timezone.now().isoformat()
            }
            
            channel.basic_publish(
                exchange=EXCHANGES['DIRECT'],
                routing_key=ROUTING_KEYS['DELIVERY_CONFIRM'],
                body=json.dumps(message),
                properties=pika.BasicProperties(
                    delivery_mode=2,
                    content_type='application/json'
                )
            )
            
            logger.info(f"Published delivery confirmation for {main_app_order_id}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to publish delivery confirmation: {str(e)}")
            return False
    
    def publish_verification_request(self, message):
        """
        Send verification request to main app
        
        Args:
            message: Dictionary containing verification request data with keys:
                - message_type: "verify_delivery_code"
                - main_app_order_id: Order ID from main app
                - entered_code: Code entered by rider
                - rider_id: Rider ID
                - timestamp: Request timestamp
                
        Returns:
            bool: True if published successfully
        """
        try:
            self._ensure_connection()
            channel = self.connection_manager.channel
            
            channel.basic_publish(
                exchange=EXCHANGES['DIRECT'],
                routing_key=ROUTING_KEYS['CODE_VERIFY_REQUEST'],
                body=json.dumps(message),
                properties=pika.BasicProperties(
                    delivery_mode=2,
                    content_type='application/json'
                )
            )
            
            logger.info(f"Sent verification request for order {message.get('main_app_order_id')}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to publish verification request: {str(e)}")
            return False
    
    def publish_code_verification_request(self, main_app_order_id, entered_code):
        """
        Request verification of delivery code from main app (legacy method)
        
        Args:
            main_app_order_id: Order ID from main app
            entered_code: Code entered by rider
            
        Returns:
            bool: True if published successfully
        """
        message = {
            "message_type": "verify_delivery_code",
            "main_app_order_id": main_app_order_id,
            "entered_code": entered_code,
            "timestamp": timezone.now().isoformat()
        }
        return self.publish_verification_request(message)
    
    def _publish_status_message(self, message):
        """Publish a rider lifecycle message to the main app status queue."""
        try:
            self._ensure_connection()
            channel = self.connection_manager.channel
            channel.basic_publish(
                exchange=EXCHANGES['DIRECT'],
                routing_key=ROUTING_KEYS['STATUS_UPDATE'],
                body=json.dumps(message),
                properties=pika.BasicProperties(
                    delivery_mode=2,
                    content_type='application/json',
                ),
            )
            logger.info(
                "Published %s for order %s",
                message.get('message_type'),
                message.get('main_app_order_id'),
            )
            return True
        except Exception as e:
            logger.error(
                "Failed to publish %s for order %s: %s",
                message.get('message_type'),
                message.get('main_app_order_id'),
                str(e),
            )
            return False

    def publish_rider_assigned(
        self,
        main_app_order_id,
        rider_id,
        rider_name,
        assigned_at,
        rider_phone=None,
        distance_meters=None,
    ):
        """
        Publish rider assignment notification to main app.
        """
        message = {
            "message_type": "rider_assigned",
            "main_app_order_id": str(main_app_order_id),
            "rider_id": rider_id,
            "rider_name": rider_name,
            "rider_phone": rider_phone or "",
            "assigned_at": assigned_at,
            "distance_meters": distance_meters,
            "timestamp": timezone.now().isoformat(),
        }
        return self._publish_status_message(message)

    def publish_rider_accepted(self, main_app_order_id, rider_id=None, notes=None):
        message = {
            "message_type": "rider_accepted",
            "main_app_order_id": str(main_app_order_id),
            "rider_id": rider_id,
            "notes": notes or "",
            "timestamp": timezone.now().isoformat(),
        }
        return self._publish_status_message(message)

    def publish_rider_arrived_pickup(self, main_app_order_id, rider_id=None, location=None):
        message = {
            "message_type": "rider_arrived_pickup",
            "main_app_order_id": str(main_app_order_id),
            "rider_id": rider_id,
            "location": location or {},
            "timestamp": timezone.now().isoformat(),
        }
        return self._publish_status_message(message)

    def publish_order_picked_up(self, main_app_order_id, rider_id=None, notes=None):
        message = {
            "message_type": "order_picked_up",
            "main_app_order_id": str(main_app_order_id),
            "rider_id": rider_id,
            "notes": notes or "",
            "timestamp": timezone.now().isoformat(),
        }
        return self._publish_status_message(message)

    def publish_order_in_transit(
        self,
        main_app_order_id,
        rider_id=None,
        location=None,
        estimated_arrival=None,
    ):
        message = {
            "message_type": "order_in_transit",
            "main_app_order_id": str(main_app_order_id),
            "rider_id": rider_id,
            "location": location or {},
            "estimated_arrival": estimated_arrival,
            "timestamp": timezone.now().isoformat(),
        }
        return self._publish_status_message(message)

    def publish_rider_arrived_delivery(self, main_app_order_id, rider_id=None, location=None):
        message = {
            "message_type": "rider_arrived_delivery",
            "main_app_order_id": str(main_app_order_id),
            "rider_id": rider_id,
            "location": location or {},
            "timestamp": timezone.now().isoformat(),
        }
        return self._publish_status_message(message)
    
    def publish_rider_search_failed(self, main_app_order_id, reason, retry_count=None):
        """
        Notify main app that rider search failed after retries
        
        Args:
            main_app_order_id: Order ID from main app
            reason: Reason for failure
            retry_count: Number of retries attempted (optional)
            
        Returns:
            bool: True if published successfully
        """
        try:
            self._ensure_connection()
            channel = self.connection_manager.channel
            
            message = {
                "message_type": "rider_search_failed",
                "main_app_order_id": main_app_order_id,
                "reason": reason,
                "retry_count": retry_count,
                "timestamp": timezone.now().isoformat()
            }
            
            channel.basic_publish(
                exchange=EXCHANGES['DIRECT'],
                routing_key=ROUTING_KEYS['STATUS_UPDATE'],
                body=json.dumps(message),
                properties=pika.BasicProperties(
                    delivery_mode=2,  # Persistent
                    content_type='application/json'
                )
            )
            
            logger.info(f"Published rider search failure for order {main_app_order_id}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to publish rider search failure: {str(e)}")
            return False
    
    def publish_store_closed_report(self, main_app_order_id, store_id, store_name, pickup_location_id, rider_id, photo_url=None):
        """
        Publish store closed report to main app
        Rider reports that store is closed during pickup attempt
        
        Args:
            main_app_order_id: Order ID from main app
            store_id: ID of the closed store
            store_name: Name of the closed store
            pickup_location_id: Pickup location UUID
            rider_id: ID of reporting rider
            photo_url: Optional photo proof URL
            
        Returns:
            bool: True if published successfully
        """
        try:
            self._ensure_connection()
            channel = self.connection_manager.channel
            
            message = {
                "message_type": "store_closed_report",
                "main_app_order_id": main_app_order_id,
                "store_id": store_id,
                "store_name": store_name,
                "rider_id": rider_id,
                "timestamp": timezone.now().isoformat()
            }
            
            channel.basic_publish(
                exchange=EXCHANGES['DIRECT'],
                routing_key=ROUTING_KEYS['STATUS_UPDATE'],
                body=json.dumps(message),
                properties=pika.BasicProperties(
                    delivery_mode=2,  # Persistent
                    content_type='application/json'
                )
            )
            
            logger.info(f"Published store closed report for order {main_app_order_id}, store {store_name}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to publish store closed report: {str(e)}")
            return False
    
    def publish_item_unavailable_report(self, main_app_order_id, store_id, item_ids, photo_url=None):
        """
        Publish item unavailable report to main app
        Rider reports that specific items are unavailable at store
        
        Args:
            main_app_order_id: Order ID from main app
            store_id: ID of the store with unavailable items
            item_ids: List of unavailable item IDs
            photo_url: Optional photo proof URL
            
        Returns:
            bool: True if published successfully
        """
        try:
            self._ensure_connection()
            channel = self.connection_manager.channel
            
            message = {
                "message_type": "item_unavailable_report",
                "main_app_order_id": main_app_order_id,
                "store_id": store_id,
                "item_ids": item_ids,
                "timestamp": timezone.now().isoformat()
            }
            
            channel.basic_publish(
                exchange=EXCHANGES['DIRECT'],
                routing_key=ROUTING_KEYS['STATUS_UPDATE'],
                body=json.dumps(message),
                properties=pika.BasicProperties(
                    delivery_mode=2,  # Persistent
                    content_type='application/json'
                )
            )
            
            logger.info(f"Published item unavailable report for order {main_app_order_id}, {len(item_ids)} items")
            return True
            
        except Exception as e:
            logger.error(f"Failed to publish item unavailable report: {str(e)}")
            return False

