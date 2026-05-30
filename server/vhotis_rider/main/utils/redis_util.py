import redis
import time
from django.conf import settings


def connect_to_redis(max_retries=30, delay=10):
    """Connect to Redis with retry logic"""
    for attempt in range(max_retries):
        try:
            r = redis.from_url(settings.REDIS_URL, decode_responses=True)
            r.ping()  # Test the connection
            print(f'Successfully connected to Redis on attempt {attempt + 1}')
            return r
        except redis.ConnectionError as e:
            if attempt < max_retries - 1:
                print(f'Redis connection failed: {e}. Retrying in {delay} seconds... (attempt {attempt + 1}/{max_retries})')
                time.sleep(delay)
                continue
            else:
                print(f'Failed to connect to Redis after {max_retries} attempts: {e}')
                raise e


def geoadd_rider_location(redis_client, rider_id, latitude, longitude, key='rider_locations'):
    """
    Add or update a rider in the Redis geospatial index (redis-py 4.x tuple syntax).
    """
    member = f'rider:{rider_id}'
    return redis_client.geoadd(
        key,
        (float(longitude), float(latitude), member),
    )