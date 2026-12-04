#!/usr/bin/env bash
# ==============================================================================
# Deploy backend API (Docker) ke VPS tanpa registry.
#   build lokal -> docker save | gzip | ssh -> docker load -> compose up
#   lalu membuat/memperbarui root admin staff dari ADMIN_* di .env.production
#
# Pemakaian:
#   VPS_HOST=app.gilabs.id bash scripts/vps/deploy-api.sh
# Opsi env: VPS_USER, REMOTE_DIR, TAG, SYNC_ENV=1, SKIP_ADMIN=1, TUNE_HOST=1, KEEP_IMAGES, API_ENV_FILE
# ==============================================================================
set -euo pipefail
cd "$(dirname "$0")/../.."

VPS_HOST="${VPS_HOST:-}"
VPS_USER="${VPS_USER:-root}"
REMOTE_DIR="${REMOTE_DIR:-/opt/gilabs-api}"
KEEP_IMAGES="${KEEP_IMAGES:-4}"
ENV_FILE="${API_ENV_FILE:-apps/api/.env.production}"
IMAGE="gilabs-api"

[[ -n "$VPS_HOST" ]] || read -rp "Hostname/IP VPS (contoh: app.gilabs.id): " VPS_HOST
[[ -f "$ENV_FILE" ]] || { echo "Env file tidak ditemukan: $ENV_FILE (salin dari apps/api/.env.production.example)"; exit 1; }
command -v docker >/dev/null || { echo "docker tidak ditemukan"; exit 1; }

# Muat ADMIN_* dan API_DOMAIN dari env file (tanpa mengeksekusi isinya)
get_env() { grep -E "^$1=" "$ENV_FILE" | tail -n1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//'; }
ADMIN_EMAIL="$(get_env ADMIN_EMAIL)"
ADMIN_NAME="$(get_env ADMIN_NAME)"
ADMIN_PASSWORD="$(get_env ADMIN_PASSWORD)"
API_DOMAIN="${API_DOMAIN:-$(get_env API_DOMAIN)}"
API_DOMAIN="${API_DOMAIN:-$VPS_HOST}"

if grep -qE "CHANGE_ME|^SESSION_SECRET=$" "$ENV_FILE"; then
  echo "$ENV_FILE masih berisi placeholder CHANGE_ME / SESSION_SECRET kosong."; exit 1
fi
if [[ "${SKIP_ADMIN:-0}" != "1" ]]; then
  [[ -n "$ADMIN_EMAIL" && -n "$ADMIN_NAME" && ${#ADMIN_PASSWORD} -ge 10 ]] \
    || { echo "ADMIN_EMAIL/ADMIN_NAME/ADMIN_PASSWORD (min 10 karakter) wajib diisi di $ENV_FILE"; exit 1; }
fi

GIT_TAG="$(git describe --tags --exact-match 2>/dev/null || echo "")"
TAG="${TAG:-${GIT_TAG:-$(date -u +%Y%m%d-%H%M%S)-$(git rev-parse --short HEAD 2>/dev/null || echo nogit)}}"
SSH_TARGET="$VPS_USER@$VPS_HOST"

SSH_SOCKET="/tmp/ssh-gilabs-api-$$.sock"
SSH_OPTS=(-o "ControlMaster=auto" -o "ControlPath=$SSH_SOCKET" -o "ControlPersist=120s" -o "ConnectTimeout=15")
trap 'ssh -O exit -o "ControlPath=$SSH_SOCKET" "$SSH_TARGET" 2>/dev/null || true; rm -f "$SSH_SOCKET"' EXIT
r_ssh() { ssh "${SSH_OPTS[@]}" "$@"; }
r_scp() { scp "${SSH_OPTS[@]}" "$@"; }

echo "==> [1/6] Build image $IMAGE:$TAG"
DOCKER_BUILDKIT=1 docker build -f deploy/Dockerfile.api -t "$IMAGE:$TAG" -t "$IMAGE:latest" .

echo "==> [2/6] Menyiapkan $REMOTE_DIR di VPS"
r_ssh "$SSH_TARGET" "mkdir -p '$REMOTE_DIR' && chmod 700 '$REMOTE_DIR'"
r_scp -q scripts/vps/api.compose.yml "$SSH_TARGET:$REMOTE_DIR/docker-compose.yml"

if [[ "${SYNC_ENV:-0}" == "1" ]] || ! r_ssh "$SSH_TARGET" "test -f '$REMOTE_DIR/api.env'"; then
  echo "    Mengirim env runtime -> $REMOTE_DIR/api.env"
  # ADMIN_PASSWORD tidak perlu tersimpan di runtime API
  grep -vE '^(ADMIN_PASSWORD|API_DOMAIN)=' "$ENV_FILE" | r_ssh "$SSH_TARGET" "cat > '$REMOTE_DIR/api.env' && chmod 600 '$REMOTE_DIR/api.env'"
fi

r_ssh "$SSH_TARGET" "cd '$REMOTE_DIR' && [ -f .env ] || { echo \"POSTGRES_PASSWORD=\$(openssl rand -hex 24)\" > .env; chmod 600 .env; echo '    .env baru dibuat dengan POSTGRES_PASSWORD acak'; }; \
  grep -q '^API_DOMAIN=' .env && sed -i 's|^API_DOMAIN=.*|API_DOMAIN=$API_DOMAIN|' .env || echo 'API_DOMAIN=$API_DOMAIN' >> .env"

echo "==> [3/6] Mengirim image ke VPS (gzip via SSH pipe)"
docker save "$IMAGE:$TAG" | gzip -1 | r_ssh "$SSH_TARGET" "gunzip | docker load"

echo "==> [4/6] Menjalankan container (migrasi otomatis lewat entrypoint)"
r_ssh "$SSH_TARGET" "cd '$REMOTE_DIR' \
  && { grep -q '^API_TAG=' .env && sed -i 's|^API_TAG=.*|API_TAG=$TAG|' .env || echo 'API_TAG=$TAG' >> .env; } \
  && docker compose up -d --remove-orphans"

echo "==> [5/6] Health check"
if ! r_ssh "$SSH_TARGET" bash -s <<EOS
for i in \$(seq 1 40); do
  s=\$(docker inspect -f '{{.State.Health.Status}}' gilabs_prod_api 2>/dev/null || echo starting)
  [ "\$s" = healthy ] && { echo "    [OK: SEHAT]"; exit 0; }
  printf "."; sleep 3
done
echo " [TIMEOUT]"; docker logs --tail 50 gilabs_prod_api || true; exit 1
EOS
then
  echo "API gagal sehat. Rollback: bash scripts/vps/rollback-api.sh"; exit 1
fi

if [[ "${SKIP_ADMIN:-0}" != "1" ]]; then
  echo "==> [6/6] Membuat/memperbarui root admin: $ADMIN_EMAIL"
  # Password dikirim lewat stdin SSH (tidak muncul di argumen proses)
  printf '%s\n' "$ADMIN_PASSWORD" | r_ssh "$SSH_TARGET" \
    "docker exec -i gilabs_prod_api /app/server create-staff --email '$ADMIN_EMAIL' --name '$ADMIN_NAME' --role staff_admin"
else
  echo "==> [6/6] SKIP_ADMIN=1, root admin dilewati"
fi

r_ssh "$SSH_TARGET" "docker images '$IMAGE' --format '{{.Tag}}' | grep -v '^latest\$' | sort -r | tail -n +$((KEEP_IMAGES + 1)) | xargs -r -I{} docker rmi '$IMAGE:{}' 2>/dev/null; docker image prune -f >/dev/null 2>&1 || true"

if [[ "${TUNE_HOST:-0}" == "1" ]]; then
  echo "==> [EXTRA] Menerapkan host sysctl/Nginx tuning via scripts/vps/tune-vps.sh"
  r_ssh "$SSH_TARGET" "mkdir -p '$REMOTE_DIR/tuning/sysctl' '$REMOTE_DIR/tuning/systemd' '$REMOTE_DIR/tuning/nginx'"
  r_scp -q scripts/vps/tune-vps.sh "$SSH_TARGET:$REMOTE_DIR/tuning/tune-vps.sh"
  r_scp -q scripts/vps/sysctl/99-gilabs-tuning.conf "$SSH_TARGET:$REMOTE_DIR/tuning/sysctl/99-gilabs-tuning.conf"
  r_scp -q scripts/vps/systemd/nginx-limits.conf "$SSH_TARGET:$REMOTE_DIR/tuning/systemd/nginx-limits.conf"
  r_scp -q scripts/vps/nginx/nginx.conf "$SSH_TARGET:$REMOTE_DIR/tuning/nginx/nginx.conf"
  r_scp -q scripts/vps/nginx/app.gilabs.id.conf.template "$SSH_TARGET:$REMOTE_DIR/tuning/nginx/app.gilabs.id.conf.template"
  r_ssh "$SSH_TARGET" "INSTALL_NGINX_MAIN=1 bash '$REMOTE_DIR/tuning/tune-vps.sh'"
fi

echo ""
echo "=================================================="
echo " Deployment sukses! Versi: $TAG"
echo " API: https://$API_DOMAIN/api/v1/health"
echo "=================================================="
