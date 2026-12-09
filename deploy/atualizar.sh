#!/bin/sh
set -eu

project_dir=$(pwd -P)
repository=ghcr.io/lorenzzoapatatt/senac-projeto-final

if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
    printf '%s\n' 'O clone da VM tem alterações locais. A atualização aguarda um clone limpo.' >&2
    exit 1
fi

git fetch --no-tags origin refs/heads/main
revision=$(git rev-parse --verify FETCH_HEAD)
if ! git merge-base --is-ancestor HEAD "$revision"; then
    printf '%s\n' 'O clone da VM divergiu da main. A atualização foi interrompida.' >&2
    exit 1
fi

APP_IMAGE="$repository:$revision"
export APP_IMAGE

compose_file=$(mktemp)
trap 'rm -f -- "$compose_file"' EXIT
trap 'exit 1' HUP INT TERM
git show "$revision:compose.yaml" > "$compose_file"

compose() {
    docker compose --project-directory "$project_dir" --file "$compose_file" "$@"
}

compose config --quiet
app_id=$(compose ps --status running -q app)
revision_and_health='{{ index .Config.Labels "org.opencontainers.image.revision" }} {{if .State.Health}}{{.State.Health.Status}}{{end}}'
if [ -n "$app_id" ] && [ "$(docker inspect --format "$revision_and_health" "$app_id")" = "$revision healthy" ]; then
    git merge --ff-only "$revision"
    exit 0
fi

if ! docker image inspect "$APP_IMAGE" >/dev/null 2>&1; then
    printf 'Buscando a imagem validada de %s no GHCR.\n' "$revision"
    docker pull "$APP_IMAGE"
fi
image_revision=$(docker image inspect --format '{{ index .Config.Labels "org.opencontainers.image.revision" }}' "$APP_IMAGE")
if [ "$image_revision" != "$revision" ]; then
    printf 'A imagem %s declara a revisão %s.\n' "$APP_IMAGE" "$image_revision" >&2
    exit 1
fi

if ! compose up --no-build --pull missing --wait --wait-timeout 180; then
    compose ps -a >&2
    compose logs --tail=60 app migrate db >&2
    exit 1
fi

app_id=$(compose ps --status running -q app)
test -n "$app_id"
test "$(docker inspect --format "$revision_and_health" "$app_id")" = "$revision healthy"
git merge --ff-only "$revision"
printf 'Versão %s em execução e saudável.\n' "$revision"
