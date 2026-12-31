#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
# SPDX-License-Identifier: MIT

# Builds the container image, starts it with a new database and checks that it works. Uses a separate
# project name, so it never touches the containers or data of a ResuVue that is already running.

set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

REGISTRY_PORT="${TEST_REGISTRY_PORT:-5999}"
export RESUVUE_PORT="${TEST_PORT:-3999}" POSTGRES_PASSWORD=containertest
export RESUVUE_IMAGE="127.0.0.1:$REGISTRY_PORT/resuvue"
URL="http://127.0.0.1:$RESUVUE_PORT"
WORK="$(mktemp -d)"
compose() { docker compose --project-name resuvue-container-test -f compose.yaml -f compose.build.yaml "$@"; }
cleanup() {
  local status=$?
  [[ $status -eq 0 ]] || compose logs --tail 40 || true
  COMPOSE_PROFILES=auto-update compose down --volumes >/dev/null 2>&1 || true
  docker rm --force --volumes resuvue-test-registry >/dev/null 2>&1 || true
  docker image rm "$RESUVUE_IMAGE:latest" "$RESUVUE_IMAGE:1" "$RESUVUE_IMAGE:2" >/dev/null 2>&1 || true
  rm -rf "$WORK"
  exit "$status"
}
trap cleanup EXIT

# --cookie-jar would drop the Secure cookie on http, so send it by hand
request() { curl --fail --silent --show-error --max-time 20 -H "Cookie: $(cat "$WORK/cookie" 2>/dev/null)" "$@"; }
json() { node -pe 'JSON.parse(require("fs").readFileSync(0, "utf8"))'"$1"; }

compose up --build --detach --wait --wait-timeout 90

request "$URL/" | grep -q '<div id="app">'
request "$URL/licenses.txt" | grep -qi vue
echo "ok: serves the web interface"

request -D "$WORK/headers" -o /dev/null --json '{"email":"test@example.org","password":"container test"}' "$URL/api/auth/register"
grep -i '^set-cookie:' "$WORK/headers" | sed 's/^[^:]*: *//; s/;.*//' | tr -d '\r\n' > "$WORK/cookie"
ID="$(request --json '{"title":"CV"}' "$URL/api/resumes" | json .id)"
[[ "$(request "$URL/api/resumes/$ID/pdf" | head -c 5)" == "%PDF-" ]]
echo "ok: creates an account, a résumé and a PDF"

[[ "$(compose exec -T app id -un)" == "node" ]]
echo "ok: does not run as root"

compose up --detach --wait --force-recreate >/dev/null 2>&1
[[ "$(request "$URL/api/resumes/$ID" | json .title)" == "CV" ]]
echo "ok: keeps its data when the containers are replaced"

# The updater, with a separate registry in place of GitHub's
published() { docker compose --project-name resuvue-container-test -f compose.yaml "$@"; }
publish() { docker push --quiet "$RESUVUE_IMAGE:latest" >/dev/null; }
app_version() { docker inspect --format '{{ index .Config.Labels "test.version" }}' "$(published ps --quiet app)" 2>/dev/null || true; }
# The updater can replace the container at any moment, so wait for the version and for its answer
wait_for_version() {
  for _ in {1..120}; do
    [[ "$(app_version)" == "$1" ]] && request "$URL/api/health" >/dev/null 2>&1 && return
    sleep 0.5
  done
  echo "Version $1 did not start" >&2
  return 1
}
docker run --detach --name resuvue-test-registry --publish "127.0.0.1:$REGISTRY_PORT:5000" registry:3 >/dev/null
label() { echo "FROM resuvue:local" | docker build --quiet --label "test.version=$1" --tag "$RESUVUE_IMAGE:$1" - >/dev/null; }
# Both now, because the updater removes old images and that can break a build in progress
label 1
label 2
docker tag "$RESUVUE_IMAGE:1" "$RESUVUE_IMAGE:latest"
for _ in {1..20}; do publish 2>/dev/null && break || sleep 0.5; done
export COMPOSE_PROFILES=auto-update UPDATE_INTERVAL=2
published up --detach >/dev/null 2>&1
wait_for_version 1
docker tag "$RESUVUE_IMAGE:2" "$RESUVUE_IMAGE:latest"
publish
docker tag resuvue:local "$RESUVUE_IMAGE:latest" # so that version 2 has to come from the registry
wait_for_version 2
[[ "$(request "$URL/api/resumes/$ID" | json .title)" == "CV" ]]
echo "ok: the updater installs a new version and keeps the data"
