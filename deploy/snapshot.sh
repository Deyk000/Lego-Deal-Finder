#!/bin/sh
set -eu
umask 077
backup_dir=/var/lib/brickwatch/backup
stamp=$(date -u +%Y%m%dT%H%M%SZ)
verify_dir=$(mktemp -d)
trap 'rm -rf "$verify_dir"' EXIT
mkdir -p "$backup_dir"
python3 -m backend.runtime_backup "${BRICKWATCH_DB_PATH:?}" \
  "$backup_dir/brickwatch-$stamp.sqlite3" --verify-restore "$verify_dir/restore.sqlite3"
