#!/bin/sh
# Smoke test for a running stack.
# Usage: sh scripts/smoke-test.sh [base-url]
set -eu

BASE="${1:-http://127.0.0.1:8080}"

fail() {
  echo "FAIL: $1" >&2
  exit 1
}

health=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/api/health")
[ "$health" = "200" ] || fail "health returned $health"
echo "PASS health returns 200"

created=$(curl -s -X POST "$BASE/api/quotes" -H 'Content-Type: application/json' -d '{"text":"Smoke test quote","author":"Smoke"}')
id=$(echo "$created" | sed -n 's/.*"id":\([0-9][0-9]*\).*/\1/p')
[ -n "$id" ] || fail "create did not return an id: $created"
echo "PASS quote $id created"

code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/api/quotes/$id")
[ "$code" = "200" ] || fail "read returned $code"
echo "PASS quote $id can be read"

code=$(curl -s -o /dev/null -w '%{http_code}' -X DELETE "$BASE/api/quotes/$id")
[ "$code" = "204" ] || fail "delete returned $code"
echo "PASS quote $id deleted"

page=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/")
[ "$page" = "200" ] || fail "web page returned $page"
echo "PASS web page returns 200"

echo "All smoke checks passed."
