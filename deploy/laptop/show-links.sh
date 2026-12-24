#!/usr/bin/env bash
# Prints the current quick-test links (Option A). They change every time the tunnels restart.
cd "$(dirname "$0")"
echo "Shop:  $(docker compose logs tunnel-shop 2>/dev/null | grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' | tail -1)"
echo "Admin: $(docker compose logs tunnel-admin 2>/dev/null | grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' | tail -1)"
echo "Solar: $(docker compose logs tunnel-solar 2>/dev/null | grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' | tail -1)"
