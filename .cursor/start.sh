#!/usr/bin/env bash
# Per-boot startup for the Vhotis Rider development environment.
# Starts the infrastructure services (PostgreSQL, Redis, RabbitMQ), waits for
# them to become ready, and applies any pending migrations. Long-running
# application processes (Django, Celery, the RabbitMQ consumer and the Expo web
# server) run as terminals defined in environment.json.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SERVER_DIR="$REPO_ROOT/server"
DJANGO_DIR="$SERVER_DIR/vhotis_rider"

echo "==> Starting infrastructure services"
sudo service postgresql start || true
sudo service redis-server start || true
sudo service rabbitmq-server start || true

echo "==> Waiting for PostgreSQL"
for _ in $(seq 1 30); do
  if sudo -u postgres pg_isready -q; then break; fi
  sleep 1
done

echo "==> Waiting for Redis"
for _ in $(seq 1 30); do
  if redis-cli ping 2>/dev/null | grep -q PONG; then break; fi
  sleep 1
done

echo "==> Waiting for RabbitMQ"
for _ in $(seq 1 60); do
  if sudo rabbitmqctl status >/dev/null 2>&1; then break; fi
  sleep 2
done

if [ -f "$SERVER_DIR/.env" ]; then
  echo "==> Applying any pending migrations"
  cd "$SERVER_DIR"
  # shellcheck disable=SC1091
  . .venv/bin/activate
  set -a
  # shellcheck disable=SC1091
  . ./.env
  set +a
  cd "$DJANGO_DIR"
  python manage.py migrate --noinput || true
fi

echo "==> Startup complete. Infrastructure services are ready."
