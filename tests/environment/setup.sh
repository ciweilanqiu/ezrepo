#!/usr/bin/env bash
# Creates the configuration of the test environment with random secrets. It never changes existing files.
#
# Usage: setup.sh <public host name of the tunnel>
set -euo pipefail

host=${1:-}
cd "$(dirname "${BASH_SOURCE[0]}")/../.."

if [[ ! $host =~ ^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$ ]]; then
  echo 'Usage: setup.sh <public host name of the tunnel, for example ezrepo-test.example.com>' >&2
  exit 2
fi
if [[ -e .env ]]; then
  echo 'The file .env exists already. Move it away first, because its keys may protect existing data.' >&2
  exit 1
fi

umask 077
password=$(openssl rand -hex 24)
sed \
  -e "s|replace-with-a-unique-postgresql-password|$password|" \
  -e "s|replace-with-a-unique-random-jwt-secret|$(openssl rand -hex 32)|" \
  -e "s|replace-with-a-base64-encoded-32-byte-key|$(openssl rand -base64 32)|" \
  -e "s|^PUBLIC_URL=.*|PUBLIC_URL=https://$host|" \
  .env.example >.env
cat >>.env <<EOF

# Test environment
COMPOSE_PROJECT_NAME=ezrepo-test
COMPOSE_FILE=compose.yml:tests/environment/compose.yaml
EZREPO_API_PORT=127.0.0.1:3001
EZREPO_WEB_PORT=127.0.0.1:3000
EOF
[[ -e tests/environment/tunnel.env ]] || echo 'TUNNEL_TOKEN=' >tests/environment/tunnel.env

echo 'Created .env. Enter the token of the tunnel in tests/environment/tunnel.env.'
