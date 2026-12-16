#!/usr/bin/env bash
# Restores a backup file made by backup.sh. Replaces ALL current data.
# Usage: restore.sh /mnt/backup/yourstore/store_2026-12-16_0230.dump
set -euo pipefail
cd "$(dirname "$0")"
[ -f "${1:-}" ] || { echo "Give the path of a store_*.dump file"; exit 1; }
read -rp "This REPLACES all current data with $1. Type YES to continue: " ok
[ "$ok" = "YES" ] || { echo "Cancelled."; exit 1; }
docker compose stop shop admin scheduler
docker compose exec -T db pg_restore -U store -d store --clean --if-exists --no-owner < "$1"
docker compose start shop admin scheduler
echo "Restored from $1"
