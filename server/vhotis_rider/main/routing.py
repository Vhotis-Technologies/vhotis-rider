"""WebSocket URL routing for the rider service.

Nginx forwards ``/ws/rider/`` to this process unchanged, so patterns include
that prefix. The channel layer itself is Redis database 9
(``REDIS_DB_CHANNELS`` in settings). Add consumers here when a socket exists.
"""

websocket_urlpatterns = []
