import redis
import time
from django.conf import settings


def connect_to_redis(max_retries=30, delay=10, url=None):
    """Connect to Redis with retry logic.

    ``url`` defaults to ``settings.REDIS_URL`` (cache, database 0). Presence
    callers pass ``settings.PRESENCE_REDIS_URL``.
    """
    target = url or settings.REDIS_URL
    for attempt in range(max_retries):
        try:
            # decode_responses so hashes and stream fields come back as str, not bytes.
            r = redis.from_url(target, decode_responses=True)
            r.ping()  # Fail fast if this DB is unreachable, then retry.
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


def connect_to_presence_redis(max_retries=3, delay=1):
    """Short-lived client for the shared rider-presence database (db 8).

    Heartbeats call this. Fewer retries than the cache helper so a down Redis
    does not hold the location request for several minutes.
    """
    return connect_to_redis(
        max_retries=max_retries,
        delay=delay,
        url=settings.PRESENCE_REDIS_URL,
    )


def geoadd_rider_location(redis_client, rider_id, latitude, longitude, key='rider_locations'):
    """
    Add or update a rider in the Redis geospatial index (redis-py 4.x tuple syntax).

    Redis stores longitude first. The member name ``rider:{id}`` is what
    nearby-rider search splits back into an id.
    """
    member = f'rider:{rider_id}'
    return redis_client.geoadd(
        key,
        (float(longitude), float(latitude), member),
    )