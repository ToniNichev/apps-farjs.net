#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
#  FarJS — Stop server managed by pm2
# ─────────────────────────────────────────────────────────────

set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"

echo "[FarJS] Stopping pm2 process: farjs"

if pm2 describe farjs > /dev/null 2>&1; then
  pm2 stop farjs
  pm2 save
  echo "[FarJS] Stopped. Use './start.sh' to start again."
else
  echo "[FarJS] No pm2 process named 'farjs' is currently running."
fi
