# Rider App - RabbitMQ Integration Deployment Checklist

## Pre-Deployment

### 1. Environment Configuration

- [ ] Verify `.env` file has all RabbitMQ variables:
  - `RABBITMQ_URL=amqp://guest:guest@rabbitmq:5672//`
  - `CELERY_BROKER_URL=amqp://guest:guest@rabbitmq:5672//`
  - `CELERY_RESULT_BACKEND=redis://redis:6379/0`

### 2. Database Migrations

- [ ] Generate migrations:
  ```bash
  cd rider/server/delivery
  python manage.py makemigrations main
  ```
- [ ] Review migration file to ensure all changes are captured
- [ ] Apply migrations:
  ```bash
  python manage.py migrate
  ```
- [ ] Verify no migration errors

### 3. Code Review

- [ ] Review model changes in `main/models.py`
- [ ] Review serializer updates in `main/serializers.py`
- [ ] Review RabbitMQ consumer in `main/rabbitmq/consumer.py`
- [ ] Review message parser in `main/rabbitmq/message_parser.py`
- [ ] Review order processing task in `main/tasks.py`

## Deployment

### 4. Build and Start Services

- [ ] Build Docker images:
  ```bash
  cd rider
  docker-compose build
  ```
- [ ] Start all services:
  ```bash
  docker-compose up -d
  ```
- [ ] Verify all containers are running:
  ```bash
  docker-compose ps
  ```
  Should show: rider_server, celery_worker, rabbitmq_consumer, redis

### 5. Verify Services

#### Redis

- [ ] Check Redis is healthy:
  ```bash
  docker-compose logs redis
  ```

#### Rider Server

- [ ] Check Django server is running:
  ```bash
  docker-compose logs rider_server
  ```
- [ ] Test API endpoint (if available)

#### Celery Worker

- [ ] Check Celery worker is connected:
  ```bash
  docker-compose logs celery_worker
  ```
- [ ] Look for: "celery@... ready"

#### RabbitMQ Consumer

- [ ] Check consumer is connected:
  ```bash
  docker-compose logs rabbitmq_consumer
  ```
- [ ] Look for: "Started consuming from queue: rider.orders.new"
- [ ] Verify no connection errors

### 6. Network Connectivity

- [ ] Verify rider app is on `lapse_network`:
  ```bash
  docker network inspect lapse_network
  ```
- [ ] Confirm both main app and rider app containers are listed
- [ ] Test RabbitMQ connectivity from rider app container:
  ```bash
  docker-compose exec rider_server python -c "import pika; conn = pika.BlockingConnection(pika.ConnectionParameters(host='rabbitmq', port=5672, credentials=pika.PlainCredentials('guest', 'guest'))); print('Connected'); conn.close()"
  ```

## Post-Deployment Testing

### 7. Integration Testing

#### Test 1: Order Message Reception

- [ ] Have main app send a test order
- [ ] Check consumer logs for message receipt:
  ```bash
  docker-compose logs -f rabbitmq_consumer
  ```
- [ ] Look for: "Received new_order_pickup for order <id>"
- [ ] Look for: "Queued processing for order <id>"

#### Test 2: Order Processing

- [ ] Check Celery logs for task execution:
  ```bash
  docker-compose logs -f celery_worker
  ```
- [ ] Look for: "Created order <uuid> for main app order <id>"
- [ ] Look for: "Successfully processed order"

#### Test 3: Database Verification

- [ ] Connect to database
- [ ] Verify Order was created with correct data
- [ ] Verify PickupLocation(s) were created
- [ ] Verify DeliveryLocation was created
- [ ] Verify OrderItems were created
- [ ] Check that `pickup_location` FK is set on OrderItems

#### Test 4: Response to Main App

- [ ] Check main app logs for confirmation message
- [ ] Verify main app received "order_received_confirmation"
- [ ] Verify order status was updated in main app

### 8. Multi-Store Order Testing

- [ ] Have main app send order with 2+ pickup locations
- [ ] Verify all pickup locations are created
- [ ] Verify items are linked to correct pickup locations
- [ ] Check order processing completes successfully

### 9. Error Handling Testing

#### Test: Invalid Message

- [ ] Send malformed JSON to queue (if possible)
- [ ] Verify message is acknowledged and removed
- [ ] Verify error is logged

#### Test: Missing Required Fields

- [ ] Send message missing required field
- [ ] Verify validation fails gracefully
- [ ] Verify error notification sent to main app

#### Test: Duplicate Order

- [ ] Send same order message twice
- [ ] Verify first processes successfully
- [ ] Verify second is detected as duplicate
- [ ] Verify no duplicate database entry

#### Test: Consumer Restart During Processing

- [ ] Start order processing
- [ ] Restart consumer mid-processing
- [ ] Verify message is requeued
- [ ] Verify duplicate detection prevents double creation

## Monitoring Setup

### 10. Log Monitoring

- [ ] Set up log aggregation for rider app services
- [ ] Configure alerts for ERROR level logs
- [ ] Configure alerts for failed Celery tasks
- [ ] Configure alerts for RabbitMQ connection failures

### 11. RabbitMQ Monitoring

- [ ] Access RabbitMQ Management UI: http://localhost:15672
- [ ] Monitor `rider.orders.new` queue:
  - Ready messages count
  - Unacknowledged messages count
  - Message rate
- [ ] Set up alerts for:
  - Queue depth > 100
  - No consumers connected
  - Message age > 5 minutes

### 12. Performance Monitoring

- [ ] Monitor Celery task execution time
- [ ] Monitor order processing success rate
- [ ] Set baseline metrics for:
  - Average processing time
  - Messages per minute
  - Success vs failure rate

## Rollback Plan

### 13. Rollback Preparation

- [ ] Document current working state
- [ ] Backup database before migration
- [ ] Keep old Docker images tagged
- [ ] Document rollback steps:
  1. Stop services: `docker-compose down`
  2. Restore database backup
  3. Rollback code changes
  4. Rebuild and restart: `docker-compose up -d`

## Production Readiness

### 14. Security Checklist

- [ ] Change default RabbitMQ credentials
- [ ] Use strong passwords in .env
- [ ] Ensure .env is in .gitignore
- [ ] Review network security between services
- [ ] Enable RabbitMQ TLS (if required)

### 15. Documentation

- [ ] Update team wiki with architecture diagrams
- [ ] Document troubleshooting procedures
- [ ] Create runbook for common issues
- [ ] Document RabbitMQ message formats
- [ ] Share RABBITMQ_IMPLEMENTATION.md with team

### 16. Team Training

- [ ] Demo the message flow to team
- [ ] Show how to monitor RabbitMQ queues
- [ ] Train on reading Celery logs
- [ ] Practice troubleshooting scenarios

## Sign-off

- [ ] Development team lead approval
- [ ] QA team sign-off on integration tests
- [ ] DevOps team confirms monitoring setup
- [ ] Product owner acknowledges deployment

## Post-Deployment

### 17. First 24 Hours

- [ ] Monitor logs continuously
- [ ] Check for any errors or warnings
- [ ] Verify order processing success rate > 99%
- [ ] Respond to any alerts immediately

### 18. First Week

- [ ] Review processing metrics daily
- [ ] Check for any performance degradation
- [ ] Gather feedback from riders using the app
- [ ] Fine-tune retry logic if needed

### 19. Ongoing

- [ ] Weekly review of error rates
- [ ] Monthly review of processing performance
- [ ] Quarterly review of architecture for optimizations

---

## Emergency Contacts

- **RabbitMQ Issues**: [DevOps Team]
- **Database Issues**: [Database Team]
- **Application Errors**: [Backend Team Lead]
- **24/7 On-Call**: [On-Call Engineer]

## Useful Commands

### View All Logs

```bash
docker-compose logs -f
```

### View Specific Service Logs

```bash
docker-compose logs -f rabbitmq_consumer
docker-compose logs -f celery_worker
```

### Restart Consumer

```bash
docker-compose restart rabbitmq_consumer
```

### Enter Container Shell

```bash
docker-compose exec rider_server bash
docker-compose exec rabbitmq_consumer bash
```

### Check Queue Status (from container)

```bash
docker-compose exec rider_server python manage.py shell
>>> from main.rabbitmq.connection import RabbitMQConnection
>>> conn = RabbitMQConnection()
>>> conn.connect()
>>> # Check connection
```

### Test Message Parser

```bash
docker-compose exec rider_server python manage.py shell
>>> from main.rabbitmq.message_parser import OrderMessageParser
>>> # Test message validation
```
