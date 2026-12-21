#!/bin/sh
# Applies the site's database scripts (mounted from ../supabase at /migrations).
# Runs in the `migrate` service on every `docker compose up`; every script is safe to run again.
set -eu

for file in schema.sql admin-upgrade.sql comments.sql new-categories.sql admin-mfa.sql writers.sql seo.sql categories.sql push.sql breaking.sql; do
  echo "Applying $file"
  psql --no-psqlrc -v ON_ERROR_STOP=1 --quiet -f "/migrations/$file"
done

echo "Database is up to date."
