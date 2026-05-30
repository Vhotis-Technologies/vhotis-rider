"""
Django management command to start RabbitMQ consumer for main app communication
"""
from django.core.management.base import BaseCommand
from main.rabbitmq.consumer import RabbitMQConsumer
import logging
import signal
import sys

logger = logging.getLogger(__name__)

class Command(BaseCommand):
    help = 'Start RabbitMQ consumer for receiving orders from main app'
    
    def __init__(self):
        super().__init__()
        self.consumer = None

    def add_arguments(self, parser):
        parser.add_argument(
            '--daemon',
            action='store_true',
            help='Run as daemon process',
        )

    def handle_shutdown(self, signum, frame):
        """Handle shutdown signals gracefully"""
        self.stdout.write(
            self.style.WARNING('\nReceived shutdown signal, stopping consumer...')
        )
        if self.consumer:
            self.consumer.stop_consuming()
            self.consumer.close()
        sys.exit(0)

    def handle(self, *args, **options):
        self.stdout.write(
            self.style.SUCCESS('Starting RabbitMQ consumer...')
        )
        
        # Setup signal handlers for graceful shutdown
        signal.signal(signal.SIGINT, self.handle_shutdown)
        signal.signal(signal.SIGTERM, self.handle_shutdown)
        
        try:
            self.consumer = RabbitMQConsumer()
            self.stdout.write(
                self.style.SUCCESS('Consumer connected successfully')
            )
            self.consumer.start_consuming()
        except KeyboardInterrupt:
            self.stdout.write(
                self.style.WARNING('Stopping RabbitMQ consumer...')
            )
            if self.consumer:
                self.consumer.stop_consuming()
                self.consumer.close()
        except Exception as e:
            self.stdout.write(
                self.style.ERROR(f'Error running consumer: {str(e)}')
            )
            logger.error(f"Consumer error: {str(e)}")
            raise

