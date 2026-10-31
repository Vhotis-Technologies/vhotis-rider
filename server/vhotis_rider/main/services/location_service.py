"""
Location tracking service using shared Redis for geospatial queries
"""
import logging
from main.utils.redis_util import connect_to_presence_redis
from main.services.presence_stream import record_online
from main.tasks.location_tasks import check_proximity_and_notify

logger = logging.getLogger(__name__)


class LocationService:
    """
    Service for tracking rider locations and triggering proximity-based notifications.

    Positions live on the presence Redis database and are streamed to Vhotis Ops
    with no order id. ``order_id`` is only used for the proximity check on an
    active delivery.
    """
    
    def __init__(self):
        # Database 8, shared with the ops reader. Not the cache on database 0.
        self.redis = connect_to_presence_redis()
    
    def update_rider_location(
        self,
        rider_id: str,
        order_id: str,
        latitude: float,
        longitude: float,
        name: str = '',
    ) -> bool:
        """Update a rider's position and run proximity checks for ``order_id``.

        The ops stream gets the position only. ``order_id`` is passed to the
        proximity task, which tells the buyer when the rider is near a stop.
        That task is separate from the presence stream.
        """
        if not self.redis:
            print("Shared Redis client not available")
            return False
        
        try:
            # Same write the availability heartbeat uses. No order id on the stream.
            record_online(self.redis, rider_id, name, latitude, longitude)
            # Buyer "rider is 200m away" alerts. Not read by the ops dashboard.
            check_proximity_and_notify(rider_id, order_id, latitude, longitude)
            print(f"Updated location for rider {rider_id} at ({latitude}, {longitude})")
            return True
        except Exception as e:
            print(f"Error updating rider location: {str(e)}")
            return False

    def register_rider_availability(
        self,
        rider_id: str,
        latitude: float,
        longitude: float,
        name: str = '',
    ) -> bool:
        """
        Register rider position for dispatch and the ops map.

        No active order is required. Online and delivering riders both call this
        from the availability heartbeat.
        """
        if not self.redis:
            logger.warning("Shared Redis client not available")
            return False

        try:
            # Heartbeat path. Online and delivering riders both land here.
            record_online(self.redis, rider_id, name, latitude, longitude)
            print(f"Registered availability for rider {rider_id} at ({latitude}, {longitude})")
            logger.debug(
                "Registered availability for rider %s at (%s, %s)",
                rider_id,
                latitude,
                longitude,
            )
            return True
        except Exception as e:
            print(f"Error registering rider availability: {e}")
            logger.warning("Error registering rider availability: %s", e)
            return False


