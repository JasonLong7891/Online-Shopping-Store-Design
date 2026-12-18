#!/usr/bin/env bash
# Adds the bundled catalogue products that are missing from your database (193 in all: the Computer parts
# section, and more TVs, phones, fridges, washing machines, fans and appliances), with opening stock in every store.
# It does NOT delete anything: sales, customers, installments and stock history stay as they are. Safe to run twice.
set -euo pipefail
cd "$(dirname "$0")"
docker compose run --rm migrate pnpm db:products
