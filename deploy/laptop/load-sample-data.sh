#!/usr/bin/env bash
# Loads the demo data (3 stores, 4 months of history, test logins). WIPES everything in the database first.
set -euo pipefail
cd "$(dirname "$0")"
read -rp "This deletes ALL data in the database and loads sample data. Type YES to continue: " ok
[ "$ok" = "YES" ] || { echo "Cancelled."; exit 1; }
docker compose run --rm -e SEED_CONFIRM=wipe-and-load-sample-data migrate pnpm db:seed
