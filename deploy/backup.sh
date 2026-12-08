#!/bin/sh
# Cadangan harian database + bukti transfer. Pasang di crontab: 0 2 * * * /opt/arena-cpns/deploy/backup.sh
set -e
cd "$(dirname "$0")/.."
DEST=/home/ubuntu/backups; mkdir -p "$DEST"; TS=$(date +%Y%m%d-%H%M)
docker compose exec -T db pg_dump -U arena -Fc arena_cpns > "$DEST/db-$TS.dump"
docker compose run --rm --no-deps -T --user root -v "$DEST":/out --entrypoint sh app -c "tar czf /out/uploads-$TS.tgz -C /app/data uploads"
find "$DEST" -type f -mtime +14 -delete
