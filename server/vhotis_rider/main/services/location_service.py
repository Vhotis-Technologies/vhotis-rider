"""
Location tracking service using shared Redis for geospatial queries
"""
import json
from django.conf import settings
from django.utils import timezone
from decimal import Decimal
from math import radians, sin, cos, sqrt, atan2
import logging
import redis
from main.utils.redis_util import connect_to_redis, geoadd_rider_location
from main.tasks.location_tasks import check_proximity_and_notify

logger = logging.getLogger(__name__)


class LocationService:
    """
    Service for tracking rider locations and triggering proximity-based notifications
    Uses shared Redis for geospatial data and pub/sub
    """
    
    def __init__(self):
        self.redis = connect_to_redis()
    
    def update_rider_location(self, rider_id: str, order_id: str, latitude: float, longitude: float) -> bool:
        """
        Update rider location in shared Redis with geospatial data
        
        Args:
            rider_id: Rider ID
            order_id: Active order ID
            latitude: Current latitude
            longitude: Current longitude
        """
        if not self.redis:
            #logger.warning("Shared Redis client not available")
            print("Shared Redis client not available")
            return False
        
        try:
            geoadd_rider_location(self.redis, rider_id, latitude, longitude)
            
            # Store order-specific data in hash
            self.redis.hset(f'rider:{rider_id}', mapping={
                'order_id': order_id,
                'latitude': str(latitude),
                'longitude': str(longitude),
                'last_updated': timezone.now().isoformat()
            })
            
            # Set expiry for rider data (2 hours)
            self.redis.expire(f'rider:{rider_id}', 7200)  # 2 hours
            self.redis.setex(f'order:{order_id}:rider', 7200, f'rider:{rider_id}')
            
            # Publish location update for real-time subscribers
            self.redis.publish(
                f'location:rider:{rider_id}',
                json.dumps({
                    'rider_id': rider_id,
                    'order_id': order_id,
                    'latitude': latitude,
                    'longitude': longitude,
                    'timestamp': timezone.now().isoformat()
                })
            )
            
            # Check proximity and trigger notifications
            check_proximity_and_notify(rider_id, order_id, latitude, longitude)
            
            #logger.info(f"Updated location for rider {rider_id} at ({latitude}, {longitude})")
            print(f"Updated location for rider {rider_id} at ({latitude}, {longitude})")
            return True
            
        except Exception as e:
            #logger.error(f"Error updating rider location: {str(e)}")
            print(f"Error updating rider location: {str(e)}")
            return False

    def register_rider_availability(self, rider_id: str, latitude: float, longitude: float) -> bool:
        """
        Register rider position for dispatch (no active order required).
        Updates Redis geospatial index and rider hash without proximity checks.
        """
        if not self.redis:
            logger.warning("Shared Redis client not available")
            return False

        try:
            geoadd_rider_location(self.redis, rider_id, latitude, longitude)
            self.redis.hset(
                f'rider:{rider_id}',
                mapping={
                    'availability': 'online',
                    'latitude': str(latitude),
                    'longitude': str(longitude),
                    'last_updated': timezone.now().isoformat(),
                },
            )
            self.redis.expire(f'rider:{rider_id}', 7200)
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


