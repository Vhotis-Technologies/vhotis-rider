"""
RabbitMQ configuration imported from Django settings
"""
from django.conf import settings

# Import RabbitMQ configuration from Django settings
RABBITMQ_CONFIG = {
    'HOST': settings.RABBITMQ_HOST,
    'PORT': settings.RABBITMQ_PORT,
    'USER': settings.RABBITMQ_USER,
    'PASSWORD': settings.RABBITMQ_PASSWORD,
    'VHOST': settings.RABBITMQ_VHOST,
}

# Import queue definitions from settings
QUEUES = settings.RABBITMQ_QUEUES
EXCHANGES = settings.RABBITMQ_EXCHANGES
ROUTING_KEYS = settings.RABBITMQ_ROUTING_KEYS

