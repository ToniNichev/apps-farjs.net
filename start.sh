#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
#  FarJS — Start server with pm2
# ─────────────────────────────────────────────────────────────

set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Load .env if present
if [ -f "$DIR/.env" ]; then
  echo "[FarJS] Loading config from .env"
  set -o allexport
  source "$DIR/.env"
  set +o allexport
fi

# Defaults
FARJS_PORT="${FARJS_PORT:-1337}"
FARJS_SSL="${FARJS_SSL:-false}"
FARJS_SSL_KEY="${FARJS_SSL_KEY:-/etc/letsencrypt/live/farjs.net/privkey.pem}"
FARJS_SSL_CERT="${FARJS_SSL_CERT:-/etc/letsencrypt/live/farjs.net/fullchain.pem}"

# Validate SSL certificates
if [ "$FARJS_SSL" = "true" ]; then
  if [ ! -f "$FARJS_SSL_KEY" ]; then
    echo "[FarJS] ERROR: SSL private key not found at: $FARJS_SSL_KEY"
    exit 1
  fi
  if [ ! -f "$FARJS_SSL_CERT" ]; then
    echo "[FarJS] ERROR: SSL certificate not found at: $FARJS_SSL_CERT"
    exit 1
  fi
  echo "[FarJS] SSL certificates found ✓"
fi

echo "[FarJS] Starting on port $FARJS_PORT (SSL=$FARJS_SSL)"

cd "$DIR"

export FARJS_PORT
export FARJS_SSL
export FARJS_SSL_KEY
export FARJS_SSL_CERT

# If already running under pm2, restart it; otherwise start fresh
if pm2 describe farjs > /dev/null 2>&1; then
  echo "[FarJS] Restarting existing pm2 process..."
  pm2 restart farjs
else
  echo "[FarJS] Starting new pm2 process..."
  pm2 start server.js --name farjs
fi

pm2 save
echo "[FarJS] Done. Use 'pm2 logs farjs' to tail logs."
