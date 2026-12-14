#!/bin/sh
set -eu
umask 077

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
app_id=$(compose ps --all -q app)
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

if [ -n "$(compose ps --all -q db)" ]; then
    backup_dir=${STATE_DIRECTORY:-/var/backups/senac}
    install -d -m 0700 -- "$backup_dir"
    backup="$backup_dir/pre-deploy-$revision.dump"
    if [ ! -s "$backup" ]; then
        pending_backup=$(mktemp "$backup_dir/.dump.XXXXXXXX")
        if ! compose exec -T db pg_dump -U senac -d senac -Fc </dev/null > "$pending_backup" ||
            ! compose exec -T db pg_restore --list < "$pending_backup" >/dev/null; then
            rm -f -- "$pending_backup"
            printf '%s\n' 'Falha no backup do PostgreSQL. A atualização foi interrompida.' >&2
            exit 1
        fi
        mv -- "$pending_backup" "$backup"
        printf 'Backup verificado em %s.\n' "$backup"
    fi
fi

if [ -n "$app_id" ]; then
    current_revision=$(docker inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$app_id")
    if [ "$current_revision" != "$revision" ]; then
        current_image=$(docker inspect --format '{{.Image}}' "$app_id")
        docker image tag "$current_image" senac-projetos:anterior
    fi
fi

if ! compose up --no-build --pull missing --wait --wait-timeout 180; then
    compose ps -a >&2
    compose logs --tail=60 app migrate db >&2
    exit 1
fi

app_id=$(compose ps --all -q app)
test -n "$app_id"
test "$(docker inspect --format "$revision_and_health" "$app_id")" = "$revision healthy"
git merge --ff-only "$revision"
printf 'Versão %s em execução e saudável.\n' "$revision"
