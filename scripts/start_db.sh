#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
# SPDX-License-Identifier: MIT

# Starts PostgreSQL for development in a Docker container, with the databases "resuvue" and
# "resuvue_test". Creates the container the first time. Data is kept in a Docker volume. Set
# DB_PORT before the first run if port 5432 is taken and change .env to match.
#
# Stop it with:             docker stop resuvue-db
# Delete it with its data:  docker rm -f resuvue-db && docker volume rm resuvue-db

set -euo pipefail

NAME="resuvue-db"
PORT="${DB_PORT:-5432}"

if docker container inspect "$NAME" >/dev/null 2>&1; then
  docker start "$NAME" >/dev/null
else
  # Reachable from this computer only, because the password is not a secret. On Linux the container
  # uses the host's network: VPN applications such as Mullvad block the network that Docker creates.
  if [[ "$(uname)" == "Linux" ]]; then
    network=(--network host)
    server=(postgres -c listen_addresses=127.0.0.1 -c port="$PORT")
  else
    network=(--publish "127.0.0.1:$PORT:$PORT")
    server=(postgres -c port="$PORT")
  fi
  docker run --detach --name "$NAME" "${network[@]}" \
    --volume "$NAME:/var/lib/postgresql" \
    --env PGPORT="$PORT" \
    --env POSTGRES_USER=resuvue --env POSTGRES_PASSWORD=resuvue --env POSTGRES_DB=resuvue \
    postgres:19-alpine "${server[@]}" >/dev/null
fi

# Over TCP, because the server only accepts sockets while it is setting itself up
query() { docker exec "$NAME" psql --host 127.0.0.1 --username resuvue --quiet --tuples-only --no-align "$@" 2>/dev/null; }

for _ in {1..60}; do
  if query --command "SELECT 1" >/dev/null; then
    if [[ -z "$(query --command "SELECT 1 FROM pg_database WHERE datname = 'resuvue_test'")" ]]; then
      query --command "CREATE DATABASE resuvue_test"
    fi
    echo "PostgreSQL is ready on 127.0.0.1:$(docker exec "$NAME" printenv PGPORT)"
    exit 0
  fi
  sleep 0.5
done
echo "PostgreSQL did not start. See: docker logs $NAME" >&2
exit 1
