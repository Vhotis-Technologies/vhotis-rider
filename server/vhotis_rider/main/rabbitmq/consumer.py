"""
RabbitMQ consumer for receiving messages from main app
"""
import pika
import json
from django.utils import timezone
from .connection import RabbitMQConnection
from .config import QUEUES
from main.tasks import process_new_order
import logging

logger = logging.getLogger(__name__)

class RabbitMQConsumer:
    """Consumer for receiving messages from main app via RabbitMQ"""
    
    def __init__(self):
        self.connection_manager = RabbitMQConnection()
        self.connection_manager.connect()
        self.should_stop = False
    
    def start_consuming(self):
        """Start consuming messages from main app"""
        try:
            channel = self.connection_manager.channel
            
            # Setup QoS to process one message at a time
            channel.basic_qos(prefetch_count=1)
            
            # Consume new orders from main app
            channel.basic_consume(
                queue=QUEUES['RIDER_ORDERS_NEW'],
                on_message_callback=self.process_message,
                auto_ack=False  # Manual acknowledgment for safety
            )
            
            # Consume verification responses from main app
            channel.basic_consume(
                queue=QUEUES['RIDER_CODE_VERIFICATION_RESPONSE'],
                on_message_callback=self.process_message,
                auto_ack=False
            )
            
            print(f"Started consuming from queues: {QUEUES['RIDER_ORDERS_NEW']}, {QUEUES['RIDER_CODE_VERIFICATION_RESPONSE']}")
            logger.info(f"Started consuming new orders and verification responses")
            
            channel.start_consuming()
            
        except KeyboardInterrupt:
            logger.info("Received keyboard interrupt, stopping consumer...")
            self.stop_consuming()
        except Exception as e:
            logger.error(f"Error starting consumer: {str(e)}")
            raise
    
    def process_message(self, channel, method, properties, body):
        """
        Process incoming message from main app
        
        Args:
            channel: RabbitMQ channel
            method: Delivery method
            properties: Message properties
            body: Message body (JSON string)
        """
        try:
            message = json.loads(body)
            message_type = message.get('message_type')
            main_app_order_id = message.get('main_app_order_id')
            
            print(f"Received {message_type} for order {main_app_order_id}")
            #logger.info(f"Received {message_type} for order {main_app_order_id}")
            print(f"Received {message_type} for order {main_app_order_id}")
            
            if message_type == 'new_order_pickup':
                # Delegate to Celery task for processing
                process_new_order.delay(message)
                
                # Acknowledge immediately after task is queued
                # The task will handle retries if processing fails
                channel.basic_ack(delivery_tag=method.delivery_tag)
                logger.info(f"Queued processing for order {main_app_order_id}")
                
            elif message_type == 'code_verification_result':
                # Handle verification response from main app
                self.handle_verification_result(message)
                channel.basic_ack(delivery_tag=method.delivery_tag)
                logger.info(f"Processed verification result for order {main_app_order_id}")
                
            else:
                logger.warning(f"Unknown message type: {message_type}")
                # Acknowledge unknown messages to remove them from queue
                channel.basic_ack(delivery_tag=method.delivery_tag)
            
        except json.JSONDecodeError as e:
            logger.error(f"Failed to decode message JSON: {str(e)}")
            # Acknowledge malformed messages to remove them from queue
            channel.basic_ack(delivery_tag=method.delivery_tag)
            
        except Exception as e:
            logger.error(f"Error processing message: {str(e)}")
            # Acknowledge on error to prevent infinite retries at this level
            # The Celery task will handle retries
            channel.basic_ack(delivery_tag=method.delivery_tag)
    


    def handle_verification_result(self, message):
        """
        Handle delivery code verification result from main app
        
        Args:
            message: Verification result message containing:
                - main_app_order_id: Order ID
                - success: Whether verification succeeded
                - message: Result message
                - attempts_used: Number of attempts used
                - remaining_attempts: Remaining attempts
                - locked: Whether code is locked
        """
        try:
            from main.models import Order
            
            order_id = message.get('main_app_order_id')
            success = message.get('success')
            message_text = message.get('message')
            
            #logger.info(f"Processing verification result for order {order_id}: success={success}")
            print(f"Processing verification result for order {order_id}: success={success}")
            
            # Get order
            try:
                order = Order.objects.get(main_app_order_id=order_id)
            except Order.DoesNotExist:
                #logger.error(f"Order {order_id} not found for verification result")
                print(f"Order {order_id} not found for verification result")
                return
            
            # Update order status
            order.code_verification_pending = False
            
            if success:
                order.code_verified_successfully = True
                order.delivery_code_verified_at = timezone.now()
                order.change_status('delivered', notes="Code verified successfully by main app")
                #logger.info(f"Order {order_id} marked as delivered after successful verification")
                print(f"Order {order_id} marked as delivered after successful verification")
                
                # Update rider stats
                if order.rider:
                    try:
                        order.rider.complete_delivery(order)
                        #logger.info(f"Updated rider stats for order {order_id}")
                        print(f"Updated rider stats for order {order_id}")
                    except Exception as e:
                        #logger.error(f"Failed to update rider stats: {str(e)}")
                        print(f"Failed to update rider stats: {str(e)}")
            else:
                #logger.warning(f"Verification failed for order {order_id}: {message_text}")
                print(f"Verification failed for order {order_id}: {message_text}")
            
            order.save()
            
            # TODO: Send push notification to rider app
            # This would notify the rider immediately about the verification result
            # For now, the frontend polls the verification_status endpoint
            
        except Exception as e:
            #logger.error(f"Error handling verification result: {str(e)}")
            print(f"Error handling verification result: {str(e)}")
    
    def stop_consuming(self):
        """Stop consuming messages"""
        try:
            if self.connection_manager.channel:
                self.connection_manager.channel.stop_consuming()
            #logger.info("Stopped consuming messages")
            print("Stopped consuming messages")
        except Exception as e:
            #logger.error(f"Error stopping consumer: {str(e)}")
            print(f"Error stopping consumer: {str(e)}")
    
    def close(self):
        """Close connection"""
        try:
            self.connection_manager.close()
            #logger.info("Consumer connection closed")
            print("Consumer connection closed")
        except Exception as e:
            #logger.error(f"Error closing consumer connection: {str(e)}")
            print(f"Error closing consumer connection: {str(e)}")

