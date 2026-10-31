# Vhotis rider

This repository is the delivery service. A rider signs in on the phone, receives a shop order that the main API has already handed off, picks up from one or more stores, and delivers to one address. While the rider is online, this service also publishes their position so Vhotis Ops can see the fleet.

It does not take payment, list products, or own the buyer’s order. Main creates the order and publishes one combined pickup. This service stores its own copy, moves it through delivery, and publishes status back. Support reads positions from Redis; it does not call this API for the live map.

The phone client is the Expo app in `vhotis-logistics/`. Nginx on the main stack is the public door: `/rider/` is stripped and forwarded to this Django process, so the phone calls `https://<host>/rider/api/v1/...`.

## What runs where

```text
vhotis-logistics (Expo)
        │  HTTPS  /rider/api/v1/...
        ▼
nginx (main repo) ──► rider Django :8000
        │
        ├── Postgres          this service's orders, riders, earnings
        ├── RabbitMQ          shared with main (main staging stack owns the broker)
        └── Redis             shared instance, rider uses db 0, 8, and 9
```

Start the main staging stack first. It creates `staging_rabbitmq` and `staging_shared_redis` on `vhotis_network`. This stack only adds its own Postgres and processes.

| Process | Command | Job |
|---------|---------|-----|
| API | `python manage.py runserver 0.0.0.0:8000` | HTTP. Daphne, because `channels` is installed and `ASGI_APPLICATION` is set |
| Celery worker | `celery -A vhotis_rider worker -Q rider_tasks` | Turn a new-order message into rows, send notifications |
| Rabbit consumer | `python manage.py start_rabbitmq_consumer` | `rider.orders.new` and delivery-code replies from main |

`main/management/commands/location_consumer.py` is empty. Location is HTTP from the phone, not a queue.

There is no rider WebSocket yet. `main/routing.py` exports an empty `websocket_urlpatterns`. The channel layer is still configured (Redis DB 9) so a later socket does not land on the cache database.

## Layout

```text
rider/
  server/vhotis_rider/     Django project
  vhotis-logistics/        Expo app the rider uses
  docker-compose-staging.yml
  docker-compose.yml
  RABBITMQ_IMPLEMENTATION.md
  DEPLOYMENT_CHECKLIST.md
```

Django is one app, `main`, on the user model `main.User`. A `Rider` profile hangs off that user. Project settings, ASGI, and root URLs are in `server/vhotis_rider/vhotis_rider/`.

```text
main/
  urls.py              HTTP routes
  models.py            riders, orders, earnings, incidents
  views/               one class per resource
  services/            location write path and the ops presence stream
  tasks/               Celery: new orders, notifications, geo helpers
  rabbitmq/            consumer, publisher, message parser
  signals/             delivery-code, store-closed, item-unavailable
  management/commands/ start_rabbitmq_consumer
```

The phone app uses Expo Router. Screens live under `vhotis-logistics/app/`. API calls go through RTK Query in `app/store/apis/`.

## HTTP API

Root URLconf: `path('api/v1/', include('main.urls'))` and Django admin at `/rider-admin/`. Through nginx the public prefix is `/rider/api/v1/`.

Auth is a SimpleJWT bearer token. Access tokens last 5 minutes; refresh tokens rotate and the old one is blacklisted. The phone stores the refresh token and calls `POST /api/v1/refresh/`.

| Path | File | What it does |
|------|------|----------------|
| `onboarding/` | `views/onboarding.py` | Account, licence, vehicle, bank details before approval |
| `login/` | `views/authentication.py` | Email and password |
| `refresh/` | SimpleJWT | New access token |
| `update-push-token/` | `views/authentication.py` | Expo push token on `Device` |
| `settings/<action>/` | `views/user_settings.py` | Profile and notification preferences |
| `orders/<action>/` | `views/orders.py` | The delivery the rider is on |
| `earnings/<action>/` | `views/earnings.py` | Balance and history |
| `chats/<action>/`, `notifications/<action>/` | `views/communications.py` | In-app messages and notices |
| `rider/availability/` | `views/availability.py` | Go online or offline, and restore that state on launch |
| `location/availability/` | `views/availability.py` | Heartbeat while online. No order id |
| `location/update/` | `views/location.py` | Position plus `order_id`, for the buyer proximity alert. The phone does not call this today |
| `incidents/<action>/` | `views/incidents.py` | Something went wrong on a trip |

Order actions are a dict on `OrderView.action_handlers`. Search that dict, then the method it names:

| Action | Method | Effect |
|--------|--------|--------|
| `order_list` | `get_all_orders` | Deliveries for this rider |
| `order_status` | `update_order_status` | Stage change. Publishes the matching event to main |
| `order_pickup` | `confirm_order_pickup` | Store pickup confirmed |
| `order_verification_code` | `verify_delivery_code` | Code the buyer reads out |
| `verification_status` | `get_verification_status` | Whether main has confirmed the code |
| `report_store_closed` | `report_store_closed` | Pickup cannot happen |
| `report_item_unavailable` | `report_item_unavailable` | A line is missing |
| `submit_proof_of_delivery` | `submit_proof_of_delivery` | Photo or door drop. Completes the trip |

Stage names on the rider side map to message types main understands (`views/orders.py`, `STAGE_TO_MAIN_MESSAGE`):

| Rider stage | Message to main |
|-------------|-----------------|
| `enroute_pickup` | `rider_accepted` |
| `picking_up` | `rider_arrived_pickup` |
| `enroute_delivery` | `order_in_transit` |
| `at_delivery` | `rider_arrived_delivery` |

`main/rabbitmq/order_events.py` is the publisher. It also sends delivery confirmation and code-verification requests.

## How an order arrives

Main waits until every store has claimed its lines, then publishes one `new_order_pickup` message. The body has every pickup, one drop-off, and one delivery fee. Shapes are documented in the main repo’s `RABBITMQ_INTEGRATION.md`. Queue names here are `RABBITMQ_QUEUES` in `vhotis_rider/settings.py` and must stay identical to main.

```text
rider.orders.new
    → start_rabbitmq_consumer
    → RabbitMQConsumer (manual ack)
    → Celery process_new_order
    → Order + PickupLocation + DeliveryLocation + OrderItem
```

The parser is `main/rabbitmq/message_parser.py`. The consumer also listens on `rider.code.verification.response` for main’s answer to a delivery code.

Status the other way uses `main.orders.updates` (and the code-verification request queue). `main/rabbitmq/publisher.py` writes those. This service does not update main’s `Order` row over HTTP.

## Where the rider is

Two writes, on purpose.

**Postgres.** `Rider.latitude` / `longitude`, plus a `RiderLocation` row. That is history and the copy attached to order events (so main can show “rider arrived” with a point).

**Redis DB 8** (`PRESENCE_REDIS_URL`). This is what Ops reads. `main/services/presence_stream.py`:

| Key | Role |
|-----|------|
| `rider:{id}` | Last point. Hash. TTL 2 hours if the phone goes quiet |
| `rider:online` | Set of rider ids currently sharing location |
| `rider_locations` | Geo index. Member `rider:{id}`. Dispatch search uses this |
| `rider:presence` | Stream of `rider.location` / `rider.offline` events |

The stream payload is `{type, rider_id, name, latitude, longitude, ts}`. It has no order id. Ops needs the pin whenever the rider is online, including mid-delivery. Order status stays on RabbitMQ.

The phone heartbeats `POST /api/v1/location/availability/` every 15 seconds while online (`vhotis-logistics/app/hook/useRiderAvailability.ts`). `AvailabilityLocationView` calls `LocationService`, which always refreshes the hash, geo index, and online set, and appends a stream entry only if this is the first point, the rider moved about 20 metres, or 30 seconds passed since the last append. Going offline deletes those keys and appends `rider.offline` (`tasks/location_tasks.py`, `remove_rider_location`).

`POST /api/v1/location/update/` still requires `order_id`. That id is only for the buyer proximity pub/sub (`proximity:order:*` on main). The ops stream call from that view is the same `record_online` and still has no order id. The logistics app does not call `location/update/` today.

## Models

All in `main/models.py`.

| Model | Role |
|-------|------|
| `User` | Login. `AUTH_USER_MODEL` |
| `Rider` | Approval, online status, vehicle, last coordinates. `is_location_sharing_active` is true when status is online or delivering |
| `RiderLocation` | A stored point |
| `EmergencyContact` | Follow-my-ride contacts |
| `Order` | This service’s copy. `main_app_order_id` points at main’s order |
| `PickupLocation`, `OrderItem` | One pickup per store, items under it |
| `DeliveryLocation` | The single drop-off |
| `DeliverySession`, `ProofOfDelivery` | The active trip and how it was completed |
| `Earnings`, `Transaction` | What the rider is owed |
| `Rating` | After delivery |
| `Notification`, `Device` | In-app notices and the push token |
| `Issue` | Older issue reports |
| `RiderIncident`, `RiderIncidentEvidence`, `RiderPerformanceSnapshot` | Incidents raised from the phone and the snapshot around them |

## Phone app

`vhotis-logistics/` is Expo Router. `app.json` sets `baseURL` to `https://<host>/rider` and a websocket URL under `/ws/`. The API client prefixes `api/v1/`.

| Area | Where to read |
|------|----------------|
| Launch and auth gate | `app/index.tsx`, `app/context/AuthContextProvider.tsx` |
| Onboarding | `app/onboard/` |
| Home, online toggle, active delivery | `app/main/(tabs)/home/`, `app/hook/useRiderAvailability.ts`, `app/hook/useOrders.tsx` |
| GPS watch | `app/context/LocationProvider.tsx` |
| Map | `app/context/MapsProvider.tsx` |
| Earnings, wallet, settings | `app/main/(tabs)/earnings/`, `app/main/(tabs)/menu/` |
| Chats and notifications | `app/main/(tabs)/communication/` |
| HTTP | `app/store/apis/` |

`LocationProvider` is the device GPS watch. `useRiderAvailability` is what posts coordinates to the server. Dashboard mounts that hook, so a rider who is online and has the home tab mounted is the one Ops can see.

## Redis

Same Redis process as main and support. Indexes:

| DB | Use |
|----|-----|
| 0 | Django cache (`KEY_PREFIX=vhotis_rider`) and Celery results. Main’s cache is also DB 0, with prefix `vhotis_server`. Do not flush DB 0 |
| 8 | Presence. Support reads this same URL. A cache flush must not touch it |
| 9 | Channels. No consumers yet |

## Running staging

```bash
docker network create vhotis_network
# main staging must already be up
docker compose -f docker-compose-staging.yml up -d --build
```

| Container | Port on the host | Role |
|-----------|------------------|------|
| `rider_staging_postgres` | 5436 | This service’s database |
| `rider_staging_server` | 8101 | API. Code is mounted from `server/vhotis_rider` |
| `rider_staging_celery_worker` | — | Queue `rider_tasks` |
| `rider_staging_rabbitmq_consumer` | — | Orders from main |

Clients should use nginx on port 80 (`/rider/`), not 8101, so the path matches the phone. Environment is `.env.staging`: `DATABASE_URL`, `DJANGO_SECRET_KEY`, `BASE_URL`, `VHOTIS_ENV=staging`, `REDIS_HOST=staging_shared_redis`. The public host has to be in `ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, `CORS_ALLOW_ORIGINS`, and `ALLOWED_HOSTS` in `settings.py`.

```bash
docker compose -f docker-compose-staging.yml exec rider_staging_server python manage.py migrate
```

The Expo app is not in this compose file. Run it from `vhotis-logistics/` with `npx expo start` after `npm install`. Change `baseURL` in `app.json` when the public host changes, then rebuild the dev client so the new host is in the binary.

## How to follow a feature

1. Phone call: find the URL in `vhotis-logistics/app/store/apis/`.
2. Server: the same path in `main/urls.py`, then the view. Order behaviour is the `action_handlers` map.
3. If the view publishes, open `rabbitmq/order_events.py` or `rabbitmq/publisher.py`. Main’s consumer applies it to the shop order.
4. If the feature is “Ops can see the rider”, stay in `services/presence_stream.py` and `services/location_service.py`. The support README describes the socket that reads Redis DB 8.
5. If the feature is “a new order appeared”, start at `rabbitmq/consumer.py` and `tasks/order_task.py`, not at a view.

## Further reading

| Document | Subject |
|----------|---------|
| `RABBITMQ_IMPLEMENTATION.md` | Consumer, parser, and the publisher back to main |
| `DEPLOYMENT_CHECKLIST.md` | Env vars and migrate-before-traffic notes for the broker |
| Main repo `RABBITMQ_INTEGRATION.md` | The message main sends, including multi-store pickups |
