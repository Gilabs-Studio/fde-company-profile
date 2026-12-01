#!/usr/bin/env bash
# Rollback API ke image sebelumnya di VPS.
# Pemakaian: VPS_HOST=app.gilabs.id [TARGET_TAG=<tag>] bash scripts/vps/rollback-api.sh
set -euo pipefail
VPS_HOST="${VPS_HOST:-}"
VPS_USER="${VPS_USER:-root}"
REMOTE_DIR="${REMOTE_DIR:-/opt/gilabs-api}"
TARGET_TAG="${TARGET_TAG:-}"
IMAGE="gilabs-api"
[[ -n "$VPS_HOST" ]] || read -rp "Hostname/IP VPS: " VPS_HOST
T="$VPS_USER@$VPS_HOST"
SSH_SOCKET="/tmp/ssh-gilabs-api-rb-$$.sock"
SSH_OPTS=(-o "ControlMaster=auto" -o "ControlPath=$SSH_SOCKET" -o "ControlPersist=60s")
trap 'ssh -O exit -o "ControlPath=$SSH_SOCKET" "$T" 2>/dev/null || true; rm -f "$SSH_SOCKET"' EXIT
r_ssh() { ssh "${SSH_OPTS[@]}" "$@"; }

echo "Image di VPS:"; r_ssh "$T" "docker images '$IMAGE' --format '  {{.Tag}} ({{.CreatedSince}})' | grep -v ' latest '"
CURRENT="$(r_ssh "$T" "grep '^API_TAG=' '$REMOTE_DIR/.env' | cut -d= -f2 || true")"
echo "Versi aktif: $CURRENT"
if [[ -z "$TARGET_TAG" ]]; then
  TARGET_TAG="$(r_ssh "$T" "docker images '$IMAGE' --format '{{.Tag}}' | grep -v '^latest\$' | sort -r | grep -v '^$CURRENT\$' | head -n1")"
fi
[[ -n "$TARGET_TAG" ]] || { echo "Tidak ada image sebelumnya."; exit 1; }
echo "Rollback ke: $TARGET_TAG (catatan: migrasi DB tidak ikut di-rollback)"
r_ssh "$T" "cd '$REMOTE_DIR' && sed -i 's|^API_TAG=.*|API_TAG=$TARGET_TAG|' .env && docker compose up -d api"
echo "Selesai. Versi aktif: $TARGET_TAG"
