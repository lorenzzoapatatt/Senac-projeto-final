#!/bin/sh
set -eu

if [ "$(id -u)" != 0 ]; then
    printf '%s\n' 'Execute este instalador como root na VM Debian.' >&2
    exit 1
fi

installer_dir=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd -P)
cd /root/Senac-projeto-final
test -r .env
docker compose config --quiet

install -m 0755 "$installer_dir/atualizar.sh" /usr/local/sbin/senac-atualizar

install -m 0644 /dev/stdin /etc/systemd/system/senac-atualizacao.service <<'SERVICE'
[Unit]
Description=Atualizar o projeto Senac pela main
Wants=network-online.target
Requires=docker.service
After=network-online.target docker.service

[Service]
Type=oneshot
WorkingDirectory=/root/Senac-projeto-final
ExecStart=/usr/local/sbin/senac-atualizar
StateDirectory=senac-atualizacao
StateDirectoryMode=0700
TimeoutStartSec=15min
SERVICE

install -m 0644 /dev/stdin /etc/systemd/system/senac-atualizacao.timer <<'TIMER'
[Unit]
Description=Verificar atualizações do projeto Senac

[Timer]
OnBootSec=1min
OnUnitInactiveSec=2min
AccuracySec=15s

[Install]
WantedBy=timers.target
TIMER

systemctl daemon-reload
systemctl enable --now senac-atualizacao.timer
systemctl start senac-atualizacao.service
systemctl list-timers --all --no-pager senac-atualizacao.timer
