from celery import shared_task
from math import radians, sin, cos, sqrt, atan2
import json
from django.utils import timezone
from main.utils.redis_util import connect_to_redis


@shared_task
def check_proximity_and_notify(rider_id, order_id, lat, lon):
    """
    Check if rider is within proximity thresholds and send notifications
    
    Args:
        rider_id: Rider ID
        order_id: Order ID
        lat: Rider latitude
        lon: Rider longitude
    """
    try:
        from main.models import Order
        
        redis_client = connect_to_redis()
        if not redis_client:
            print("Shared Redis client not available for proximity checks")
            return

        # Get order
        order = Order.objects.filter(main_app_order_id=order_id).first()
        if not order:
            return
        if order.status in ('delivered', 'cancelled', 'failed'):
            return

        # Check proximity to pickup locations
        for pickup in order.pickup_locations.all():
            if pickup.latitude and pickup.longitude:
                distance = calculate_distance(
                    lat, lon, 
                    float(pickup.latitude), float(pickup.longitude)
                )
                notify_on_proximity(
                    distance, 
                    order_id, 
                    pickup.store_id or 0,
                    'pickup',
                    pickup.store_name,
                    thresholds=[200, 100, 50],  # meters
                    redis_client=redis_client
                )
        
        # Check proximity to delivery location
        delivery = order.delivery_location
        if delivery and delivery.latitude and delivery.longitude:
            distance = calculate_distance(
                lat, lon,
                float(delivery.latitude), float(delivery.longitude)
            )
            
            notify_on_proximity(
                distance,
                order_id,
                order.buyer_id,
                'delivery',
                order.buyer_name,
                thresholds=[200, 100, 50],
                redis_client=redis_client
            )
            
    except Exception as e:
        #logger.error(f"Error checking proximity: {str(e)}")
        print(f"Error checking proximity: {str(e)}")
        

def calculate_distance(lat1, lon1, lat2, lon2):
    """
    Calculate distance in meters between two points using Haversine formula
        
    Args:
        lat1, lon1: First point coordinates
        lat2, lon2: Second point coordinates
        
    Returns:
        float: Distance in meters
    """
    try:
        R = 6371000  # Earth radius in meters
        
        lat1, lon1, lat2, lon2 = map(radians, [lat1, lon1, lat2, lon2])
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        
        a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
        c = 2 * atan2(sqrt(a), sqrt(1-a))
        return R * c
    except Exception as e:
        #logger.error(f"Error calculating distance: {str(e)}")
        print(f"Error calculating distance: {str(e)}")
        return None


def notify_on_proximity(distance_meters, order_id, recipient_id, location_type, recipient_name, thresholds, redis_client):
    """
    Send notification if within threshold and not already notified
    
    Args:
        distance_meters: Distance in meters
        order_id: Order ID
        recipient_id: User/Store ID to notify
        location_type: 'pickup' or 'delivery'
        recipient_name: Name of recipient
        thresholds: List of distance thresholds in meters
        redis_client: Redis connection
    """
    
    try:
        if distance_meters is None:
            return

        for threshold in sorted(thresholds):
            if distance_meters <= threshold:
                # Check if already notified for this threshold
                notification_key = f'notified:{order_id}:{location_type}:{threshold}'
                
                if not redis_client.exists(notification_key):
                    # Mark as notified (expires in 1 hour)
                    redis_client.setex(notification_key, 3600, '1')
                    
                    # Publish notification event to shared Redis pub/sub
                    # Main app subscribes to this channel
                    redis_client.publish(
                        f'proximity:order:{order_id}',
                        json.dumps({
                            'order_id': order_id,
                            'recipient_id': recipient_id,
                            'recipient_name': recipient_name,
                            'location_type': location_type,
                            'distance': distance_meters,
                            'threshold': threshold,
                            'message': f'Rider is {threshold}m away!',
                            'timestamp': timezone.now().isoformat()
                        })
                    )
                    
                    #logger.info(f"Proximity notification published: {threshold}m for {location_type} - Order {order_id}")
                    print(f"Proximity notification published: {threshold}m for {location_type} - Order {order_id}")
                
                break  # Only notify for closest threshold
                
    except Exception as e:
        #logger.error(f"Error sending proximity notification: {str(e)}")
        print(f"Error sending proximity notification: {str(e)}")


def get_riders_near_location(latitude, longitude, radius_meters=5000, redis_client=None):
    """
    Get all riders within radius of a location using Redis geospatial query
    
    Args:
        latitude: Target latitude
        longitude: Target longitude
        radius_meters: Search radius in meters
        redis_client: Optional redis connection to reuse
        
    Returns:
        list: List of rider IDs within radius
    """
    try:
        redis_connection = redis_client or connect_to_redis()
        if not redis_connection:
            print("Shared Redis client not available for geosearch")
            return []

        # Redis GEORADIUS query
        results = redis_connection.georadius(
            'rider_locations',
            longitude,
            latitude,
            radius_meters,
            unit='m',
            withdist=True,
            withcoord=True
        )
        
        riders = []
        for result in results:
            rider_key = result[0]
            distance = result[1]
            coords = result[2]
            
            # Extract rider ID from key (format: rider:{rider_id})
            rider_id = rider_key.split(':')[1] if ':' in rider_key else rider_key
            
            riders.append({
                'rider_id': rider_id,
                'distance': distance,
                'latitude': coords[1],
                'longitude': coords[0]
            })
        
        #logger.info(f"Found {len(riders)} riders within {radius_meters}m")
        print(f"Found {len(riders)} riders within {radius_meters}m")
        return riders
        
    except Exception as e:
        #logger.error(f"Error querying nearby riders: {str(e)}")
        print(f"Error querying nearby riders: {str(e)}")
        return []


def filter_available_riders(riders_list):
    """
    Filter riders by checking their status in the database
    Only returns riders with status='online'
    
    Args:
        riders_list: List of dictionaries with 'rider_id' and 'distance' keys
        
    Returns:
        list: List of dictionaries with rider objects and distance, sorted by distance
    """
    try:
        from main.models import Rider
        
        if not riders_list:
            return []
        
        # Extract rider IDs and convert to integers (assuming numeric IDs)
        rider_ids = []
        for rider_data in riders_list:
            try:
                # Try converting to int first (numeric ID)
                rider_id = int(rider_data['rider_id'])
                rider_ids.append(rider_id)
            except (ValueError, TypeError):
                # If it's not numeric, skip or handle differently
                continue
        
        if not rider_ids:
            return []

        available_riders = Rider.objects.filter(
            id__in=rider_ids,
            status='online',
        ).select_related('user')
        
        # Create a dict for quick lookup
        available_rider_dict = {str(rider.id): rider for rider in available_riders}
        
        # Build result list with rider objects and distances, sorted by distance
        result = []
        for rider_data in riders_list:
            rider_id_str = str(rider_data['rider_id'])
            if rider_id_str in available_rider_dict:
                result.append({
                    'rider': available_rider_dict[rider_id_str],
                    'distance': rider_data['distance'],
                    'latitude': rider_data.get('latitude'),
                    'longitude': rider_data.get('longitude')
                })
        
        # Sort by distance (nearest first)
        result.sort(key=lambda x: x['distance'])
        
        return result
        
    except Exception as e:
        print(f"Error filtering available riders: {str(e)}")
        return []


def get_available_riders_near_pickup(
    latitude,
    longitude,
    radius_meters=5000,
    redis_client=None,
):
    """
    Find online, eligible riders near a pickup location.
    Uses Redis geospatial search first, then falls back to DB coordinates.
    """
    redis_connection = redis_client or connect_to_redis()
    nearby_riders = get_riders_near_location(
        latitude=latitude,
        longitude=longitude,
        radius_meters=radius_meters,
        redis_client=redis_connection,
    )
    available_riders = filter_available_riders(nearby_riders)
    if available_riders:
        print(
            f"Found {len(available_riders)} available rider(s) via Redis "
            f"within {radius_meters}m"
        )
        return available_riders

    from main.models import Rider

    print(
        f"No riders in Redis within {radius_meters}m; "
        "falling back to database coordinates"
    )
    eligible = Rider.objects.filter(
        status='online',
        user__is_active=True,
        is_verified=True,
        is_approved=True,
        employment_status='active',
        latitude__isnull=False,
        longitude__isnull=False,
    ).select_related('user')

    results = []
    for rider in eligible:
        distance = calculate_distance(
            latitude,
            longitude,
            float(rider.latitude),
            float(rider.longitude),
        )
        if distance is not None and distance <= radius_meters:
            results.append({
                'rider': rider,
                'distance': distance,
                'latitude': float(rider.latitude),
                'longitude': float(rider.longitude),
            })

    results.sort(key=lambda item: item['distance'])
    print(f"Database fallback found {len(results)} rider(s) within {radius_meters}m")
    return results


def remove_rider_location(rider_id: str):
    """
    Remove rider from geospatial index (when going offline)
    
    Args:
        rider_id: Rider ID
    """
    
    try:
        redis_client = connect_to_redis()
        if not redis_client:
            print("Shared Redis client not available to remove rider location")
            return

        redis_client.zrem('rider_locations', f'rider:{rider_id}')

        # Remove order mapping if it exists
        order_id = redis_client.hget(f'rider:{rider_id}', 'order_id')
        if order_id:
            redis_client.delete(f'order:{order_id}:rider')

        redis_client.delete(f'rider:{rider_id}')

        #logger.info(f"Removed location data for rider {rider_id}")
        print(f"Removed location data for rider {rider_id}")
    except Exception as e:
        #logger.error(f"Error removing rider location: {str(e)}")
        print(f"Error removing rider location: {str(e)}")

