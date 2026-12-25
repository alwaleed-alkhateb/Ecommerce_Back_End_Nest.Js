#!/usr/bin/env sh
# Back up the database to one compressed file.
#   URI="mongodb://..." sh scripts/backup.sh
# Needs mongodump (MongoDB Database Tools).
set -eu
: "${URI:?Set URI to your MongoDB connection string}"
dir="${BACKUP_DIR:-backups}"
mkdir -p "$dir"
file="$dir/shop-$(date +%Y%m%d-%H%M%S).archive.gz"
mongodump --uri="$URI" --archive="$file" --gzip
echo "Backup written to $file"
