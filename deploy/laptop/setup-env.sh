#!/usr/bin/env bash
# Creates deploy/laptop/.env with strong random secrets. Safe to run once; it will not overwrite an existing .env.
set -euo pipefail
cd "$(dirname "$0")"
if [ -f .env ]; then echo ".env already exists. Delete it first if you really want new secrets (you would lose access to the existing database password)."; exit 1; fi
r() { openssl rand -hex "$1"; }
read -rp "Shop address (press Enter for later, e.g. https://shop.yourstore.pk): " SHOP
read -rp "Admin address (press Enter for later, e.g. https://admin.yourstore.pk): " ADMIN
read -rp "Folder on the MAIN 4 TB drive for the database (Enter = keep inside Docker), e.g. /srv/yourstore/postgres: " DBDIR
cat > .env <<ENV
# Generated $(date). Keep this file private and keep a copy with your backups.
POSTGRES_PASSWORD=$(r 24)
AUTH_SECRET=$(r 32)
CRON_SECRET=$(r 24)
CAMERA_SIGNING_SECRET=$(r 24)
CAMERA_PUBLISH_USER=storebox
CAMERA_PUBLISH_PASS=$(r 16)
DB_DATA_DIR=${DBDIR}
# Test mode until you have PayFast and FBR credentials
PAYMENT_PROVIDER=mock
FBR_MODE=mock
FBR_API_URL=
FBR_TOKEN=
PAYFAST_MERCHANT_ID=
PAYFAST_SECURED_KEY=
PAYFAST_API_URL=
CAMERA_RELAY_URL=
SHOP_URL=${SHOP:-http://localhost:3000}
ADMIN_URL=${ADMIN:-http://localhost:3001}
TZ=Asia/Karachi
# Cloudflare Tunnel token (only for permanent links on your own domain)
TUNNEL_TOKEN=
ENV
chmod 600 .env
echo "Created deploy/laptop/.env"
