#!/usr/bin/env bash
# Error demo: stop product-service, try to check out, find the failure in Loki.
# Run from the repo root (Git Bash on Windows), with the stack already up:
#   EMAIL=you@example.com PASSWORD=yourpassword bash scripts/error-demo.sh
# On the VM, also set: COMPOSE="docker compose -f docker-compose.prod.yml -f docker-compose.observability.yml"
set -euo pipefail

BASE=${BASE:-http://localhost:8080}
COMPOSE=${COMPOSE:-docker compose -f docker-compose.yml -f docker-compose.observability.yml}
: "${EMAIL:?set EMAIL}" "${PASSWORD:?set PASSWORD}"

fail() { echo "$1" >&2; exit 1; }

$COMPOSE ps --services | grep -qx order-service || fail "order-service is not running in this stack."

# The login cookie is "secure", so send the token as a header, which also works over plain HTTP.
token=$(curl -si -X POST "$BASE/api/login" -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}" |
  grep -i '^set-cookie: access_token=' | sed 's/^[^=]*=//; s/;.*//') || fail "Login failed."

# product-service will be down, so the ID is never looked up: any well-formed one will do.
product=507f1f77bcf86cd799439011

echo "1. Stopping product-service"
$COMPOSE stop product-service
trap '$COMPOSE start product-service' EXIT # always bring it back

# Several attempts over a minute: Prometheus needs the error count to rise between two scrapes,
# or the 5xx panel stays at zero.
echo "2. Checking out 4 times, 20 seconds apart (each is expected to fail with HTTP 500)"
for attempt in 1 2 3 4; do
  curl -s -w '  HTTP %{http_code}\n' -X POST "$BASE/order/api/orders" \
    -H "Authorization: Bearer $token" -H 'Content-Type: application/json' \
    -d "{\"items\":[{\"productId\":\"$product\",\"quantity\":1}]}"
  sleep 20
done

cat <<'EOF'

3. In Grafana (Explore, Loki), run:
     {container="order-service"} |~ "(?i)error"
   The "5xx errors per second" and "Service up" panels show the same failure.
4. Take the screenshots now, then press Enter to start product-service again.
EOF
read -r || true
