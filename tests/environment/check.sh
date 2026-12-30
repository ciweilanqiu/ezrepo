#!/usr/bin/env bash
# Checks that the test environment runs, and that the internet reaches only the webhooks.
#
# Usage: check.sh [public URL]
#
# Without an argument, the public URL is read from .env. The exit code is 0 only if all checks pass.
set -uo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/../.."
public=${1:-$(sed -n 's/^PUBLIC_URL=//p' .env)}
public=${public%/}
unknown=00000000-0000-4000-8000-000000000000
failures=0

# Usage: expect <description> <HTTP status> <curl arguments>
expect() {
  local status
  status=$(curl --silent --output /dev/null --max-time 15 --write-out '%{http_code}' "${@:3}")
  if [[ $status == "$2" ]]; then
    echo "ok      $1"
  else
    echo "FAILED  $1 (expected $2, got $status)"
    failures=$((failures + 1))
  fi
}

expect 'ezRepo API runs' 200 http://127.0.0.1:3001/api/health
expect 'ezRepo web application runs' 200 --location http://127.0.0.1:3000
expect 'n8n runs' 200 http://127.0.0.1:5678/healthz
# ezRepo itself answers 401, because the repository is unknown.
for path in /api/webhooks /api/v1/webhooks; do
  expect "$path is public" 401 --json '{}' "$public$path/github/$unknown"
done
expect 'The web application is not public' 404 "$public/"
expect 'The API is not public' 404 "$public/api/health"
expect 'Sign-in is not public' 404 --json '{}' "$public/api/v1/auth/login"
expect 'Encoded paths do not leave the webhooks' 404 --path-as-is --json '{}' "$public/api/webhooks/%2e%2e/v1/auth/login"

exit $((failures > 0))
