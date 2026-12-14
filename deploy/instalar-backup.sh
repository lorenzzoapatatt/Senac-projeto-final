#!/bin/sh
set -eu

if [ "$(id -u)" != 0 ]; then
    printf '%s\n' 'Execute este instalador como root na VM Debian.' >&2
    exit 1
fi

cd /root/Senac-projeto-final
test -r .env
git rev-parse --verify HEAD >/dev/null
docker compose config --quiet

install -m 0755 /dev/stdin /usr/local/sbin/senac-backup <<'BACKUP'
#!/bin/sh
set -eu
umask 077
TZ=America/Sao_Paulo
export TZ

destination=${SENAC_BACKUP_DIR:-/var/backups/senac}
case "$destination" in
    /*) ;;
    *) printf '%s\n' 'SENAC_BACKUP_DIR precisa ser um caminho absoluto.' >&2; exit 1 ;;
esac

install -d -m 0700 -- "$destination"
partial=$(mktemp -d "$destination/.incompleto.XXXXXXXX")
snapshot="$destination/senac-$(date +%Y%m%d-%H%M%S)-${partial##*.}"

cleanup() {
    if [ -d "$partial" ]; then
        rm -f -- "$partial/banco.dump" "$partial/codigo.tar.gz" \
            "$partial/configuracao.tar.gz" "$partial/versao.txt" "$partial/SHA256SUMS"
        rmdir -- "$partial"
    fi
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM

docker compose exec -T db pg_dump -U senac -d senac -Fc </dev/null > "$partial/banco.dump"
docker compose exec -T db pg_restore --list < "$partial/banco.dump" >/dev/null

commit=$(git rev-parse --verify HEAD)
git archive --format=tar.gz --output="$partial/codigo.tar.gz" "$commit"
printf 'Commit do clone: %s\nData: %s\n' "$commit" "$(date -Iseconds)" > "$partial/versao.txt"

set -- .env compose.yaml
for config in \
    etc/apache2/sites-available/zz-projetosenac.conf \
    etc/systemd/system/senac-atualizacao.service \
    etc/systemd/system/senac-atualizacao.timer \
    etc/systemd/system/senac-backup.service \
    etc/systemd/system/senac-backup.timer \
    etc/senac-backup.conf \
    usr/local/sbin/senac-atualizar \
    usr/local/sbin/senac-backup
do
    if [ -f "/$config" ]; then
        set -- "$@" -C / "$config"
    fi
done
tar -czf "$partial/configuracao.tar.gz" "$@"

(
    cd "$partial"
    sha256sum banco.dump codigo.tar.gz configuracao.tar.gz versao.txt > SHA256SUMS
)
mv -T -- "$partial" "$snapshot"
printf 'Backup concluído em %s\n' "$snapshot"
BACKUP

install -m 0644 /dev/stdin /etc/systemd/system/senac-backup.service <<'SERVICE'
[Unit]
Description=Backup do projeto Senac
Requires=docker.service
After=docker.service
StartLimitIntervalSec=10min
StartLimitBurst=3

[Service]
Type=oneshot
WorkingDirectory=/root/Senac-projeto-final
EnvironmentFile=-/etc/senac-backup.conf
ExecStart=/usr/local/sbin/senac-backup
TimeoutStartSec=30min
Restart=on-failure
RestartSec=1min
SERVICE

install -m 0644 /dev/stdin /etc/systemd/system/senac-backup.timer <<'TIMER'
[Unit]
Description=Backup diario do projeto Senac as 20h30

[Timer]
OnCalendar=*-*-* 20:30:00 America/Sao_Paulo
AccuracySec=1s
Persistent=true

[Install]
WantedBy=timers.target
TIMER

systemctl daemon-reload
systemctl start senac-backup.service
systemctl enable --now senac-backup.timer
systemctl list-timers --all --no-pager senac-backup.timer
