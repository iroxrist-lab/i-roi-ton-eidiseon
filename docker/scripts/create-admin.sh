#!/bin/sh
# Creates an admin account for /admin, or gives an existing account admin rights.
#
#   cd docker
#   sh scripts/create-admin.sh editor@iroimedia.com
#
# Asks for the password (at least 8 characters). Needs the stack to be running.
set -eu

cd "$(dirname "$0")/.."

email=${1:-}
if [ -z "$email" ]; then
  echo "Usage: sh scripts/create-admin.sh <email>" >&2
  exit 1
fi

if [ ! -f .env ]; then
  echo "Error: docker/.env not found." >&2
  exit 1
fi

env_value() {
  grep "^$1=" .env | tail -n 1 | cut -d= -f2-
}

service_key=$(env_value SERVICE_ROLE_KEY)
port=$(env_value GATEWAY_PORT)
port=${port:-8080}

printf "Password for %s: " "$email"
stty -echo 2>/dev/null || true
read -r password
stty echo 2>/dev/null || true
echo

if [ "${#password}" -lt 8 ]; then
  echo "Error: the password must be at least 8 characters." >&2
  exit 1
fi

json_escape() {
  printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'
}

# Create the account through the Auth admin API. An existing account is kept as it is.
body=$(printf '{"email":"%s","password":"%s","email_confirm":true}' "$(json_escape "$email")" "$(json_escape "$password")")
status=$(curl -s -o /tmp/create-admin.$$ -w '%{http_code}' \
  -X POST "http://127.0.0.1:${port}/auth/v1/admin/users" \
  -H "apikey: ${service_key}" \
  -H "Authorization: Bearer ${service_key}" \
  -H "Content-Type: application/json" \
  --data "$body")
response=$(cat /tmp/create-admin.$$)
rm -f /tmp/create-admin.$$

case "$status" in
  200|201) echo "Account created." ;;
  422) echo "The account already exists; giving it admin rights." ;;
  *) echo "Error: could not create the account (HTTP $status): $response" >&2; exit 1 ;;
esac

# Give the account the admin role.
docker compose exec -T db psql -U postgres -v ON_ERROR_STOP=1 -q -v email="$email" <<'SQL'
insert into public.profiles (id, role)
select id, 'admin' from auth.users where lower(email) = lower(:'email')
on conflict (id) do update set role = 'admin';
SQL

echo "Done: $email can now sign in at /admin."
