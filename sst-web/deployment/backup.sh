#!/bin/bash
set -euo pipefail
umask 077
source /etc/sst-backup.env
export RESTIC_REPOSITORY RESTIC_PASSWORD_FILE
pg_dump -Fc sst | restic backup --stdin --stdin-filename sst.dump --tag sst
restic forget --tag sst --keep-daily "${DAYS:-14}" --keep-weekly 8 --prune
restic check
date -u > /var/lib/postgresql/sst-backup.ok
