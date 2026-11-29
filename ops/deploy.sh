#!/bin/sh
set -eu

revision=${1:?Usage: deploy.sh GIT_COMMIT IMAGE_REFERENCE}
image=${2:?Usage: deploy.sh GIT_COMMIT IMAGE_REFERENCE}
case "$revision" in ""|*[!0-9a-f]*) exit 2 ;; esac
test "${#revision}" -eq 40
case "$image" in ""|*[!a-zA-Z0-9_./:@-]*) exit 2 ;; esac

cd /srv/backschmiede-koelker.de
manifest=".releases/$revision/compose.yml"
test -s "$manifest"
test -s .env.prod

if ! mkdir .deploy.lock 2>/dev/null; then
  echo "Deployment lock exists in $(pwd). Check for an active deployment." >&2
  exit 1
fi
trap 'rmdir .deploy.lock' EXIT
trap 'trap - EXIT; exit 129' HUP
trap 'trap - EXIT; exit 130' INT
trap 'trap - EXIT; exit 143' TERM

case "$image" in
  *@sha256:*) docker pull "$image" ;;
esac
image_id=$(docker image inspect --format '{{.Id}}' "$image")
image_revision=$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$image_id")
test "$image_revision" = "$revision"

compose() {
  IMAGE_REFERENCE="$image_id" IMAGE_PULL_POLICY=never docker compose \
    --project-directory "$PWD" --env-file .env.prod -f "$manifest" "$@"
}

compose config --quiet
previous=$(docker inspect --format '{{.Image}}' backschmiede-koelker 2>/dev/null || true)

compose run --rm --no-deps -T --pull never backschmiede-koelker ./node_modules/.bin/prisma migrate deploy
if ! compose up --detach --no-build --pull never --wait --wait-timeout 180 backschmiede-koelker; then
  if [ -n "$previous" ] && [ -s compose.yml ]; then
    echo "Starting previous image after failed deployment." >&2
    IMAGE_REFERENCE="$previous" IMAGE_PULL_POLICY=never docker compose \
      --env-file .env.prod -f compose.yml up --detach --no-build --pull never --wait --wait-timeout 180 backschmiede-koelker || true
  fi
  exit 1
fi

install -m 0644 "$manifest" compose.yml.next
printf 'IMAGE_REFERENCE=%s\nIMAGE_PULL_POLICY=never\n' "$image_id" > .env.deploy.next
mv -f compose.yml.next compose.yml
mv -f .env.deploy.next .env.deploy
printf '%s\n' "$revision" > .current-revision.next
mv -f .current-revision.next .current-revision
