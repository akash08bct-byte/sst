#!/bin/bash
set -euo pipefail
source /etc/sst-backup.env
export RESTIC_REPOSITORY RESTIC_PASSWORD_FILE
db=sst_drill_$(date +%s)
createdb "$db"
trap 'dropdb "$db"' EXIT
restic dump latest --tag sst /sst.dump | pg_restore --exit-on-error --no-owner --no-acl -d "$db"
psql -v ON_ERROR_STOP=1 "$db" -c 'select count(*) from users' -c 'select count(*) from ledger'
