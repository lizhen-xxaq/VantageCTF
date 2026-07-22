#!/bin/bash
set -eo pipefail

WORKERS=${WORKERS:-$(nproc)}  # 自适应宿主 CPU 核数; 仍可被 WORKERS env 覆盖
WORKER_CLASS=${WORKER_CLASS:-gevent}
ACCESS_LOG=${ACCESS_LOG:--}
ERROR_LOG=${ERROR_LOG:--}
WORKER_TEMP_DIR=${WORKER_TEMP_DIR:-/dev/shm}

if [ ! -f .ctfd_secret_key ] && [ -z "$SECRET_KEY" ]; then
    if [ $WORKERS -gt 1 ]; then
        echo "[ ERROR ] SECRET_KEY required for multi-worker"
        exit 1
    fi
fi

if [ -n "$DATABASE_URL" ]; then
    database=$(echo "$DATABASE_URL" | sed -n 's|.*@\([^/]*\)/.*|\1|p' | cut -d: -f1)
    port=$(echo "$DATABASE_URL" | sed -n 's|.*@\([^/]*\)/.*|\1|p' | awk -F: '{print ($2==""?3306:$2)}')
    [ -z "$database" ] && database=db
    [ -z "$port" ] && port=3306
    echo "Waiting for $database:$port to be ready"
    while ! mysqladmin ping -h "$database" -P "$port" --silent; do
        echo -n '.'
        sleep 1
    done
    echo "$database is ready"
    sleep 1
fi

python manage.py db upgrade
echo "Starting CTFd"
MAX_REQ_ARGS=""
[ "${MAX_REQUESTS:-0}" -gt 0 ] 2>/dev/null && MAX_REQ_ARGS="--max-requests $MAX_REQUESTS --max-requests-jitter ${MAX_REQUESTS_JITTER:-0}"
echo "[gunicorn] workers=$WORKERS class=$WORKER_CLASS max_requests=${MAX_REQUESTS:-0} jitter=${MAX_REQUESTS_JITTER:-0}"
exec gunicorn 'CTFd:create_app()' \
    --bind '0.0.0.0:4000' \
    --workers $WORKERS \
    --worker-tmp-dir "$WORKER_TEMP_DIR" \
    --worker-class "$WORKER_CLASS" \
    --access-logfile "$ACCESS_LOG" \
    --error-logfile "$ERROR_LOG" \
    $MAX_REQ_ARGS
