#!/usr/bin/env bash
# Apply all migrations against a throwaway local Postgres DB and run SQL tests.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DB_NAME="${KIDS_CHORES_TEST_DB:-kids_chores_test}"
PGUSER="${PGUSER:-postgres}"
export PGUSER

echo "==> Recreating database ${DB_NAME}"
sudo -u postgres psql -v ON_ERROR_STOP=1 <<SQL
SELECT pg_terminate_backend(pid)
FROM pg_stat_activity
WHERE datname = '${DB_NAME}' AND pid <> pg_backend_pid();
DROP DATABASE IF EXISTS ${DB_NAME};
CREATE DATABASE ${DB_NAME};
SQL

PSQL=(sudo -u postgres psql -v ON_ERROR_STOP=1 -d "${DB_NAME}")

echo "==> Auth stub"
"${PSQL[@]}" -f "${ROOT}/supabase/tests/00_auth_stub.sql"

echo "==> Migrations"
mapfile -t MIGRATIONS < <(ls -1 "${ROOT}/supabase/migrations/"*.sql | sort)
for migration in "${MIGRATIONS[@]}"; do
  echo "    -> $(basename "${migration}")"
  "${PSQL[@]}" -f "${migration}"
done

echo "==> Grant authenticated ability to be assumed"
"${PSQL[@]}" -c "GRANT authenticated TO postgres;"

echo "==> Schema tests"
"${PSQL[@]}" -f "${ROOT}/supabase/tests/01_schema_tests.sql"

echo "==> Stage 5 notifications / decay tests"
"${PSQL[@]}" -f "${ROOT}/supabase/tests/02_stage5_notifications_decay.sql"

echo "==> All local schema tests passed"
