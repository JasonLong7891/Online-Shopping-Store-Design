#!/usr/bin/env bash
# Adds the new catalogue products (and the Fans category) to your database, with opening stock in every store.
# It does NOT delete anything: sales, customers, installments and stock history stay as they are. Safe to run twice.
set -euo pipefail
cd "$(dirname "$0")"
docker compose run --rm migrate pnpm db:products
