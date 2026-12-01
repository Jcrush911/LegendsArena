#!/bin/bash
# Oracle Cloud Always Free bootstrap for LegendsArena.
# Paste this into the instance's Cloud-init / User data field.
set -euxo pipefail

APP_DIR="/opt/legendsarena"
DATA_DIR="/var/lib/legendsarena"
BRANCH="yandex-guest-websocket-auth"
REPO="https://github.com/Jcrush911/LegendsArena.git"

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl git git-lfs gnupg

# Node.js 22 (required by this repository).
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs

# The exact pnpm version pinned by package.json.
corepack enable
corepack prepare pnpm@10.34.5 --activate

# Caddy provides HTTPS/WSS automatically using a free sslip.io hostname.
install -m 0755 -d /etc/apt/keyrings
curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor -o /etc/apt/keyrings/caddy-stable-archive-keyring.gpg
chmod o+r /etc/apt/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt -o /etc/apt/sources.list.d/caddy-stable.list
chmod o+r /etc/apt/sources.list.d/caddy-stable.list
apt-get update
apt-get install -y caddy

# Build the game client and authoritative WebSocket server from the selected PR branch.
git lfs install
git clone --depth 1 --branch "$BRANCH" "$REPO" "$APP_DIR"
cd "$APP_DIR"
pnpm install --frozen-lockfile
pnpm build
pnpm build:server

install -d -o ubuntu -g ubuntu "$DATA_DIR"
cat >/etc/legendsarena.env <<EOF
PORT=8787
DATA_DIR=$DATA_DIR
TRUST_PROXY=1
ALLOWED_ORIGINS=
EOF
chmod 600 /etc/legendsarena.env

cat >/etc/systemd/system/legendsarena.service <<'EOF'
[Unit]
Description=LegendsArena authoritative game server
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/opt/legendsarena
EnvironmentFile=/etc/legendsarena.env
ExecStart=/usr/bin/node --env-file=/etc/legendsarena.env dist-server/server.cjs
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

# Use the instance's public IPv4 as a free DNS hostname.
PUBLIC_IP="$(curl -4fsS https://api.ipify.org)"
GAME_DOMAIN="${PUBLIC_IP}.sslip.io"
printf '%s {\n  reverse_proxy 127.0.0.1:8787\n}\n' "$GAME_DOMAIN" >/etc/caddy/Caddyfile

systemctl daemon-reload
systemctl enable --now legendsarena
systemctl enable --now caddy

echo "LegendsArena bootstrap complete. Public HTTPS hostname: https://$GAME_DOMAIN"
echo "Set ALLOWED_ORIGINS to the exact Yandex Games iframe origin before opening the game to players."
