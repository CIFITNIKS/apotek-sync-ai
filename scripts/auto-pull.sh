#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/apotek-sync-ai}"
COMPOSE=(docker compose -p apotek-sync-ai --env-file "$APP_DIR/.env" -f "$APP_DIR/compose.yaml")

cd "$APP_DIR"
git fetch --prune origin

local_rev="$(git rev-parse HEAD)"
remote_rev="$(git rev-parse origin/main)"
if [[ "$local_rev" == "$remote_rev" && "${FORCE_DEPLOY:-0}" != "1" ]]; then
  exit 0
fi

echo "[$(date --iso-8601=seconds)] deploying $remote_rev"
git reset --hard "$remote_rev"

"${COMPOSE[@]}" up -d --no-deps --build postgres ds-api ai-service backend
"${COMPOSE[@]}" run --rm --no-deps backend ./node_modules/.bin/node-pg-migrate -m database/migrations up
"${COMPOSE[@]}" run --rm --no-deps -e NODE_ENV=development backend node database/seed-synthetic.mjs
"${COMPOSE[@]}" run --rm --no-deps -e NODE_ENV=development backend node database/seed-demo-users.mjs
"${COMPOSE[@]}" up -d --no-deps backend
