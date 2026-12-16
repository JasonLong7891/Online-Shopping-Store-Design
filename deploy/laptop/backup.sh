#!/usr/bin/env bash
# Nightly database backup to the BACKUP drive. Keeps the last 30 days.
# Usage: backup.sh /mnt/backup        (cron: 30 2 * * * /path/to/backup.sh /mnt/backup >> /var/log/yourstore-backup.log 2>&1)
set -euo pipefail
cd "$(dirname "$0")"
DEST="${1:-/mnt/backup}/yourstore"
# Refuse to run if the backup drive is not plugged in, so backups never silently land on the laptop's own disk
mountpoint -q "${1:-/mnt/backup}" || { echo "$(date) Backup drive is NOT mounted at ${1:-/mnt/backup}. Nothing saved."; exit 1; }
mkdir -p "$DEST"
STAMP=$(date +%F_%H%M)
FILE="$DEST/store_$STAMP.dump"
docker compose exec -T db pg_dump -U store -d store -Fc > "$FILE.part"
[ -s "$FILE.part" ] || { echo "Backup is empty, keeping old backups"; rm -f "$FILE.part"; exit 1; }
mv "$FILE.part" "$FILE"
cp .env "$DEST/env_$STAMP.txt"; chmod 600 "$DEST/env_$STAMP.txt"
find "$DEST" -name 'store_*.dump' -mtime +30 -delete
find "$DEST" -name 'env_*.txt' -mtime +30 -delete
echo "$(date) backup ok: $FILE ($(du -h "$FILE" | cut -f1))"
