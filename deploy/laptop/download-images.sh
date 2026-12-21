#!/usr/bin/env bash
# Downloads every product photo into your store's own database, so photos show even when the shop they
# came from blocks outside requests. Products without a photo get one found on their shop page.
# Photos are also downloaded automatically the first time someone views them; this does them all now
# and lists any website whose photos could not be downloaded.
#   ./download-images.sh            photos not saved yet
#   ./download-images.sh --retry    also retry photos that failed before
set -euo pipefail
cd "$(dirname "$0")"
docker compose run --rm migrate pnpm db:images "$@"
