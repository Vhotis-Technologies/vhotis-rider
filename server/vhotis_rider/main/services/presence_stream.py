"""Live rider positions for Vhotis Ops.

The rider app already heartbeats latitude and longitude while a rider is
online, including during a delivery. This module stores that point and, when
it is worth telling listeners, appends it to the Redis stream ``rider:presence``.

The stream carries no order id. Ops needs the rider's position whenever they
are online. Order events stay on their own path.

Keys, all on ``PRESENCE_REDIS_URL`` (Redis database 8):

- ``rider:presence`` — stream. One JSON field ``data``.
- ``rider:{id}`` — last known position (the snapshot a dashboard reads on connect).
- ``rider:online`` — set of rider ids currently sharing location.
- ``rider_locations`` — geospatial index used by dispatch.

A point is appended only after the rider moves about 20 metres, or 30 seconds
have passed. Every heartbeat still refreshes the hash, so a dashboard that
opens mid-shift sees the current position even when the stream was throttled.
"""

from __future__ import annotations

import json
from datetime import datetime
from math import atan2, cos, radians, sin, sqrt

from django.utils import timezone

STREAM_KEY = 'rider:presence'
GEO_KEY = 'rider_locations'
ONLINE_SET = 'rider:online'
# Hash expires if the phone stops heartbeating. Ops then drops the pin.
HASH_TTL_SECONDS = 7200
# Skip a stream entry when the rider has barely moved and we streamed recently.
MOVE_METERS = 20
MIN_STREAM_SECONDS = 30
# Approximate cap. Old points fall off. The hash, not the stream, is current state.
MAXLEN_APPROX = 10_000
_DATA_FIELD = 'data'


def record_online(client, rider_id: str, name: str, latitude: float, longitude: float) -> bool:
    """Store this rider as online at ``latitude``/``longitude``.

    Always updates the geo index, the online set, and the hash. Those three
    are the snapshot. Appends ``rider.location`` to the stream only when
    ``_should_stream`` says the move is worth broadcasting. The payload has
    no order id: being on a delivery does not change this call.
    """
    rider_id = str(rider_id)
    now = timezone.now()
    key = f'rider:{rider_id}'
    # Previous hash holds the last streamed point, used by the throttle.
    previous = client.hgetall(key) or {}

    # GEOADD member is "rider:{id}". Longitude comes first; that is Redis's order.
    client.geoadd(GEO_KEY, (float(longitude), float(latitude), f'rider:{rider_id}'))
    # SADD is idempotent. A rider already online just stays in the set.
    client.sadd(ONLINE_SET, rider_id)

    mapping = {
        'name': (name or previous.get('name') or '')[:200],
        'latitude': str(latitude),
        'longitude': str(longitude),
        'updated_at': now.isoformat(),
    }
    if _should_stream(previous, latitude, longitude, now):
        # Remember what we broadcast so the next heartbeat can measure the move.
        mapping['last_stream_lat'] = str(latitude)
        mapping['last_stream_lng'] = str(longitude)
        mapping['last_stream_at'] = now.isoformat()
        _xadd(client, {
            'type': 'rider.location',
            'rider_id': rider_id,
            'name': mapping['name'],
            'latitude': float(latitude),
            'longitude': float(longitude),
            'ts': now.isoformat(),
        })

    # HSET only replaces the fields listed. last_stream_* survive a throttled beat.
    client.hset(key, mapping=mapping)
    # Sliding expiry. A quiet phone disappears from the snapshot after two hours.
    client.expire(key, HASH_TTL_SECONDS)
    return True


def record_offline(client, rider_id: str) -> None:
    """Remove the rider from dispatch and from the ops map, then say they left.

    Order of operations: drop the live keys first, then append ``rider.offline``.
    A dashboard that reconnects before it sees the stream entry still will not
    find this rider in the snapshot.
    """
    rider_id = str(rider_id)
    client.zrem(GEO_KEY, f'rider:{rider_id}')
    client.srem(ONLINE_SET, rider_id)
    client.delete(f'rider:{rider_id}')
    _xadd(client, {
        'type': 'rider.offline',
        'rider_id': rider_id,
        'ts': timezone.now().isoformat(),
    })


def _should_stream(previous: dict, latitude: float, longitude: float, now: datetime) -> bool:
    """True when ops should hear about this point.

    First fix for a rider always streams. After that, stream if 30 seconds
    have passed or the rider has moved about 20 metres. A rider sitting still
    still refreshes the hash in ``record_online``; this only limits the stream.
    """
    streamed_at = _parse_ts(previous.get('last_stream_at'))
    if streamed_at is None:
        return True
    elapsed = (now - streamed_at).total_seconds()
    if elapsed >= MIN_STREAM_SECONDS:
        return True
    prev_lat = _float_or_none(previous.get('last_stream_lat'))
    prev_lng = _float_or_none(previous.get('last_stream_lng'))
    if prev_lat is None or prev_lng is None:
        return True
    distance = _distance_meters(prev_lat, prev_lng, latitude, longitude)
    # A failed distance calculation streams anyway rather than going silent.
    return distance is None or distance >= MOVE_METERS


def _xadd(client, payload: dict) -> None:
    """Append one JSON entry. A Redis error is logged and swallowed.

    The hash update in the caller still stands if this fails. The next
    heartbeat, or a dashboard connecting later, reads the hash. ``MAXLEN ~``
    trims old entries approximately so the key cannot grow without bound.
    """
    try:
        client.xadd(
            STREAM_KEY,
            {_DATA_FIELD: json.dumps(payload)},
            maxlen=MAXLEN_APPROX,
            approximate=True,
        )
    except Exception:
        print('rider presence: failed to append %s for rider %s' % (
            payload.get('type'), payload.get('rider_id'),
        ))


def _parse_ts(value: str | None) -> datetime | None:
    """Parse an ISO timestamp stored in the hash. Naive values are made aware."""
    if not value:
        return None
    try:
        parsed = datetime.fromisoformat(value)
    except ValueError:
        return None
    if timezone.is_naive(parsed):
        parsed = timezone.make_aware(parsed, timezone.get_current_timezone())
    return parsed


def _float_or_none(value) -> float | None:
    """Parse a coordinate stored as a Redis string. Blank counts as missing."""
    if value is None or value == '':
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _distance_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float | None:
    """Haversine distance in metres between two WGS84 points."""
    try:
        radius = 6371000
        lat1, lon1, lat2, lon2 = map(radians, [lat1, lon1, lat2, lon2])
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        a = sin(dlat / 2) ** 2 + cos(lat1) * cos(lat2) * sin(dlon / 2) ** 2
        return radius * 2 * atan2(sqrt(a), sqrt(1 - a))
    except Exception:
        return None
