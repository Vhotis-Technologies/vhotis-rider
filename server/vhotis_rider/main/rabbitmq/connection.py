"""
RabbitMQ connection management for inter-app communication
"""
import pika
import logging
from .config import RABBITMQ_CONFIG, QUEUES, EXCHANGES, ROUTING_KEYS

logger = logging.getLogger(__name__)

class RabbitMQConnection:
    """Singleton RabbitMQ connection manager"""
    _instance = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    def __init__(self):
        if not hasattr(self, 'connection'):
            self.connection = None
            self.channel = None
    
    def connect(self):
        """Establish connection to RabbitMQ"""
        try:
            credentials = pika.PlainCredentials(
                RABBITMQ_CONFIG['USER'],
                RABBITMQ_CONFIG['PASSWORD']
            )
            parameters = pika.ConnectionParameters(
                host=RABBITMQ_CONFIG['HOST'],
                port=RABBITMQ_CONFIG['PORT'],
                virtual_host=RABBITMQ_CONFIG['VHOST'],
                credentials=credentials,
                heartbeat=600,
                blocked_connection_timeout=300
            )
            self.connection = pika.BlockingConnection(parameters)
            self.channel = self.connection.channel()
            self._setup_queues()
            logger.info("RabbitMQ connection established")
        except Exception as e:
            logger.error(f"Failed to connect to RabbitMQ: {str(e)}")
            raise
    
    def _setup_queues(self):
        """Setup exchanges and queues for rider app"""
        try:
            # Setup direct exchange for messages
            self.channel.exchange_declare(
                exchange=EXCHANGES['DIRECT'],
                exchange_type='direct',
                durable=True
            )

            # Declare all queues as durable
            for queue_name in QUEUES.values():
                self.channel.queue_declare(
                    queue=queue_name,
                    durable=True,
                    arguments={
                        'x-message-ttl': 86400000,  # 24 hours TTL
                        'x-max-length': 10000  # Max 10k messages
                    }
                )
            
            # Bind queues to exchanges
            self.channel.queue_bind(
                exchange=EXCHANGES['DIRECT'],
                queue=QUEUES['RIDER_ORDERS_NEW'],
                routing_key=ROUTING_KEYS['NEW_ORDER']
            )
            
            self.channel.queue_bind(
                exchange=EXCHANGES['DIRECT'],
                queue=QUEUES['RIDER_ORDERS_STATUS'],
                routing_key=ROUTING_KEYS['STATUS_UPDATE']
            )
            
            self.channel.queue_bind(
                exchange=EXCHANGES['DIRECT'],
                queue=QUEUES['RIDER_CODE_VERIFICATION'],
                routing_key=ROUTING_KEYS['CODE_VERIFY_REQUEST']
            )
            
            self.channel.queue_bind(
                exchange=EXCHANGES['DIRECT'],
                queue=QUEUES['MAIN_ORDERS_UPDATES'],
                routing_key=ROUTING_KEYS['ORDER_UPDATE']
            )

            self.channel.queue_bind(
                exchange=EXCHANGES['DIRECT'],
                queue=QUEUES['RIDER_CODE_VERIFICATION_RESPONSE'],
                routing_key=ROUTING_KEYS['CODE_VERIFY_RESPONSE'],
            )
            
            logger.info("RabbitMQ queues and exchanges configured for rider app")
        except Exception as e:
            logger.error(f"Failed to setup queues: {str(e)}")
            raise
    
    def close(self):
        """Close connection"""
        if self.connection and not self.connection.is_closed:
            self.connection.close()
            logger.info("RabbitMQ connection closed")
    
    def is_connected(self):
        """Check if connection is active"""
        return self.connection and not self.connection.is_closed

