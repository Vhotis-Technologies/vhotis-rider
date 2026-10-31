"""
ASGI config for vhotis_rider.

Serves plain HTTP and WebSocket from one process. ``channels`` in
INSTALLED_APPS makes ``runserver`` use this application. The channel layer
is Redis database 9 (``settings.REDIS_DB_CHANNELS``), not the cache on
database 0.
"""

import os

from django.core.asgi import get_asgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'vhotis_rider.settings')

django_asgi_app = get_asgi_application()

from channels.routing import ProtocolTypeRouter, URLRouter  # noqa: E402

from main.routing import websocket_urlpatterns  # noqa: E402

application = ProtocolTypeRouter({
    'http': django_asgi_app,
    'websocket': URLRouter(websocket_urlpatterns),
})
