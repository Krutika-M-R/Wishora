#!/bin/sh
set -e

sed -i 's/scram-sha-256/trust/g' "$PGDATA/pg_hba.conf"
psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "SELECT pg_reload_conf();"
