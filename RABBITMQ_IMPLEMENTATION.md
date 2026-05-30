# RabbitMQ Integration - Rider App Implementation

## Overview

This document describes the RabbitMQ integration implemented in the rider app to receive and process orders from the main app. The rider app connects to the same RabbitMQ instance as the main app and consumes messages from the `rider.orders.new` queue.

## Architecture

### Communication Flow

```
Main App → RabbitMQ (rider.orders.new queue) → Rider App Consumer → Celery Task → Database
                                                                     ↓
Main App ← RabbitMQ (main.orders.updates queue) ← Rider App Publisher
```

### Key Components

1. **RabbitMQ Consumer** (`main/rabbitmq/consumer.py`)

   - Listens to `rider.orders.new` queue
   - Receives order messages from main app
   - Delegates processing to Celery tasks
   - Manual message acknowledgment for reliability

2. **Message Parser** (`main/rabbitmq/message_parser.py`)

   - Validates incoming messages
   - Parses message structure
   - Converts message data to model format
   - Handles multiple pickup locations

3. **Order Processing Task** (`main/tasks.py`)

   - Celery task for async processing
   - Creates Order, PickupLocations, DeliveryLocation, OrderItems
   - Transaction-based for data integrity
   - Retry logic with exponential backoff
   - Sends confirmation back to main app

4. **RabbitMQ Publisher** (`main/rabbitmq/publisher.py`)
   - Sends status updates to main app
   - Publishes delivery confirmations
   - Sends code verification requests
   - Error notifications

## Model Changes

### Order Model Updates

**Removed Fields:**

- `store_id` - Moved to PickupLocation (supports multi-store)
- `store_name` - Moved to PickupLocation
- `store_phone` - Moved to PickupLocation
- `delivery_instructions` - Moved to DeliveryLocation

**Added Fields:**

- `delivery_left_at_door` - Boolean flag for door delivery
- `photo_required` - Boolean flag for photo proof
- `payment_status` - Payment status from main app

### PickupLocation Model Updates

**Added Fields:**

- `store_id` - Store ID from main app
- `store_name` - Store name
- `phone` - Store contact phone

**Changed Fields:**

- `address` → `full_address` - Complete address as single string
- Made `latitude` and `longitude` nullable

### DeliveryLocation Model Updates

**Added Fields:**

- `delivery_name` - Recipient name
- `delivery_instructions` - Special delivery instructions

**Changed Fields:**

- `address` → `full_address` - Complete address as single string
- Made `latitude` and `longitude` nullable

### OrderItem Model Updates

**Added Fields:**

- `pickup_location` - ForeignKey to PickupLocation (which store this item is from)

**Changed Fields:**

- `weight` - Changed from IntegerField to DecimalField for precision
- Made `main_app_item_id` nullable

## Message Structure

### Incoming Message (from Main App)

```json
{
  "message_type": "new_order_pickup",
  "timestamp": "2025-10-27T10:30:00.000Z",
  "main_app_order_id": "uuid-of-order",

  "buyer": {
    "name": "John Doe",
    "phone": "+1234567890"
  },

  "pickup_locations": [
    {
      "store_name": "Store Name",
      "phone": "+store-phone",
      "full_address": "123 Main St, City",
      "latitude": 51.5074,
      "longitude": -0.1278,
      "items": [
        {
          "product_name": "Pizza",
          "quantity": 2,
          "weight": 1.5,
          "special_instructions": "Extra cheese"
        }
      ]
    }
  ],

  "delivery_address": {
    "full_address": "456 Delivery St, City",
    "latitude": 51.5074,
    "longitude": -0.1278,
    "delivery_name": "Jane Doe",
    "delivery_instructions": "Ring doorbell twice",
    "is_contactless": false
  },

  "financials": {
    "delivery_fee": 7.0,
    "tip_amount": 2.0,
    "commission_deducted": 3.0,
    "total_customer_paid": 10.0
  },

  "delivery_details": {
    "distance_km": 0.0,
    "requires_delivery_code": true,
    "delivery_left_at_door": false,
    "photo_required": false
  },

  "metadata": {
    "order_created_at": "2025-10-27T10:00:00.000Z",
    "payment_status": "completed",
    "pickup_count": 1
  }
}
```

### Outgoing Messages (to Main App)

#### Order Received Confirmation

```json
{
  "message_type": "order_received_confirmation",
  "main_app_order_id": "uuid",
  "rider_app_order_id": "uuid",
  "status": "received",
  "timestamp": "2025-10-27T10:30:05.000Z"
}
```

#### Status Update

```json
{
  "message_type": "order_status_update",
  "main_app_order_id": "uuid",
  "status": "rider_accepted",
  "rider_id": 123,
  "notes": "Rider en route to pickup",
  "timestamp": "2025-10-27T10:35:00.000Z"
}
```

#### Delivery Confirmation

```json
{
  "message_type": "order_delivered",
  "main_app_order_id": "uuid",
  "delivered_at": "2025-10-27T11:00:00.000Z",
  "proof_of_delivery": {
    "method": "photo",
    "photo_url": "https://..."
  },
  "timestamp": "2025-10-27T11:00:05.000Z"
}
```

## Configuration

### Environment Variables (.env)

```bash
# RabbitMQ Configuration
RABBITMQ_URL=amqp://guest:guest@rabbitmq:5672//
RABBITMQ_HOST=rabbitmq
RABBITMQ_PORT=5672
RABBITMQ_USER=guest
RABBITMQ_PASSWORD=guest
RABBITMQ_VHOST=/

# Celery Configuration
CELERY_BROKER_URL=amqp://guest:guest@rabbitmq:5672//
CELERY_RESULT_BACKEND=redis://redis:6379/0
```

### Django Settings

RabbitMQ configuration is added to `delivery/settings.py`:

```python
# RabbitMQ Queues (must match main app)
RABBITMQ_QUEUES = {
    'RIDER_ORDERS_NEW': 'rider.orders.new',
    'RIDER_ORDERS_STATUS': 'rider.orders.status',
    'MAIN_ORDERS_UPDATES': 'main.orders.updates',
    # ... other queues
}

# RabbitMQ Exchanges
RABBITMQ_EXCHANGES = {
    'ORDERS': 'orders_exchange',
    'DIRECT': 'direct_exchange',
}

# RabbitMQ Routing Keys
RABBITMQ_ROUTING_KEYS = {
    'NEW_ORDER': 'new_order',
    'STATUS_UPDATE': 'status_update',
    # ... other routing keys
}
```

## Docker Setup

### Services Added to docker-compose.yml

```yaml
rabbitmq_consumer:
  build:
    context: ./server
    dockerfile: Dockerfile
  restart: unless-stopped
  env_file:
    - .env
  environment:
    - TZ=Europe/London
  volumes:
    - ./server/delivery:/app
  command: python manage.py start_rabbitmq_consumer
  depends_on:
    redis:
      condition: service_healthy
  networks:
    - lapse_network
```

## Running the System

### 1. Apply Database Migrations

```bash
cd rider/server/delivery
python manage.py makemigrations main
python manage.py migrate
```

### 2. Start Services

```bash
cd rider
docker-compose up -d
```

This will start:

- `rider_server` - Django REST API
- `celery_worker` - Celery worker for background tasks
- `rabbitmq_consumer` - RabbitMQ consumer listening for orders
- `redis` - Redis for Celery and caching

### 3. Verify Consumer is Running

```bash
docker-compose logs -f rabbitmq_consumer
```

You should see:

```
Starting RabbitMQ consumer...
Consumer connected successfully
Started consuming from queue: rider.orders.new
```

### 4. Test Order Processing

When the main app sends an order, you should see in the logs:

```
Received new_order_pickup for order <order-id>
Queued processing for order <order-id>
Created order <uuid> for main app order <order-id>
Created pickup location for Store Name
Created 2 items for pickup location
Created delivery location for Customer Name
Successfully processed order <order-id> with 1 pickup locations
```

## Reliability Features

### 1. Message Persistence

- Messages are persistent (delivery_mode=2)
- Queues are durable
- Messages survive RabbitMQ restarts

### 2. Message Acknowledgment

- Manual acknowledgment after successful processing
- Prevents message loss on crashes
- Messages requeued on consumer failure

### 3. Task Retries

- Celery tasks retry on failure (max 3 retries)
- Exponential backoff: 60s, 120s, 240s
- Failed messages sent to main app

### 4. Transaction Safety

- Database operations in atomic transactions
- Rollback on partial failure
- No incomplete orders in database

### 5. Duplicate Prevention

- Check for existing orders by main_app_order_id
- Skip duplicate messages
- Log warnings for duplicates

## Monitoring and Debugging

### View Consumer Logs

```bash
docker-compose logs -f rabbitmq_consumer
```

### View Celery Worker Logs

```bash
docker-compose logs -f celery_worker
```

### Check RabbitMQ Queue Status

Access main app's RabbitMQ management interface at:

- URL: http://localhost:15672
- Username: guest
- Password: guest

Check queue: `rider.orders.new`

### Common Issues

#### Consumer Not Receiving Messages

1. Check if consumer is connected: `docker-compose ps rabbitmq_consumer`
2. Verify network connectivity: Both apps should use `lapse_network`
3. Check RabbitMQ connection in logs
4. Verify queue name matches main app configuration

#### Messages Acknowledged But Not Processed

1. Check Celery worker logs for task errors
2. Verify database connection
3. Check model field validations
4. Review message structure against parser expectations

#### Duplicate Orders

- Normal if consumer restarts during processing
- Messages are requeued on consumer crash
- Duplicate check prevents database issues

## Future Enhancements

1. **Dead Letter Queue**

   - Add DLQ for permanently failed messages
   - Manual review and reprocessing

2. **Rider Notifications**

   - Implement push notifications to available riders
   - Proximity-based rider selection
   - Real-time order broadcasts

3. **Delivery Code Sync**

   - Main app should send delivery codes in message
   - Currently set to None in order creation

4. **Performance Monitoring**

   - Add metrics for processing time
   - Track success/failure rates
   - Alert on high failure rates

5. **Order Prioritization**
   - Priority queue for urgent orders
   - Dynamic rider assignment based on load

## Files Created/Modified

### New Files

- `main/rabbitmq/__init__.py`
- `main/rabbitmq/config.py`
- `main/rabbitmq/connection.py`
- `main/rabbitmq/consumer.py`
- `main/rabbitmq/publisher.py`
- `main/rabbitmq/message_parser.py`
- `main/management/__init__.py`
- `main/management/commands/__init__.py`
- `main/management/commands/start_rabbitmq_consumer.py`

### Modified Files

- `main/models.py` - Updated Order, PickupLocation, DeliveryLocation, OrderItem
- `main/serializers.py` - Updated serializers for model changes
- `main/tasks.py` - Added order processing tasks
- `delivery/settings.py` - Added RabbitMQ configuration
- `docker-compose.yml` - Added rabbitmq_consumer service

## Support

For issues or questions:

1. Check logs for error messages
2. Verify configuration matches main app
3. Test with main app in development mode
4. Review RabbitMQ management interface for queue status
