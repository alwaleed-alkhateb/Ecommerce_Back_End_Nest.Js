#!/usr/bin/env sh
# Restore a backup made by backup.sh. Test it on a SEPARATE database first:
# --drop replaces the collections that are in the backup.
#   URI="mongodb://.../shop" sh scripts/restore.sh backups/shop-XXXX.archive.gz
set -eu
: "${URI:?Set URI to the database to restore into}"
file="${1:?Usage: restore.sh <backup file>}"
mongorestore --uri="$URI" --archive="$file" --gzip --drop
echo "Restored $file"
