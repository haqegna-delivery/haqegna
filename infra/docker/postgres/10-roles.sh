#!/bin/sh
# Local development: runs the shared bootstrap (infra/db/bootstrap-roles.sql) on the first
# start of the database volume. Passwords come from infra/docker/.env (`make env`).
set -eu
psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --no-psqlrc \
  -v db="$POSTGRES_DB" \
  -v migrator_pw="$HAQEGNA_MIGRATOR_PASSWORD" \
  -v app_pw="$HAQEGNA_APP_PASSWORD" \
  -f /haqegna-db/bootstrap-roles.sql
