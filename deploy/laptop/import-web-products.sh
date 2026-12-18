#!/usr/bin/env bash
# Pulls every product listed by the 10 shops in packages/db/src/web-sources.ts (TechMatched, RB Tech N Games,
# BuyersPK, Surmawala, Al-Fatah, Friends Home, Powerhouse Express, E-Lite, GFC Fans, Royal Fans) and adds the
# new ones to your store, with photos, prices and opening stock.
# It never deletes anything. Takes a few minutes (it waits between requests so it doesn't overload the shops).
#
#   ./import-web-products.sh                      everything
#   ./import-web-products.sh --dry-run            only show what it would add
#   ./import-web-products.sh --source surmawala  one shop
#   ./import-web-products.sh --per-category 40    at most 40 new products per category
#   ./import-web-products.sh --update-prices      also refresh prices of products added by earlier imports
set -euo pipefail
cd "$(dirname "$0")"
docker compose run --rm migrate pnpm db:import-web "$@"
