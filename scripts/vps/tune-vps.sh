#!/usr/bin/env bash
# ==============================================================================
# Terapkan konfigurasi kernel (sysctl), systemd LimitNOFILE, dan Nginx host
# untuk VPS produksi GiLabs (2 vCPU / 7.7 GiB RAM).
#
# Pemakaian di VPS (sebagai root / sudo):
#   bash scripts/vps/tune-vps.sh
#   INSTALL_NGINX_MAIN=1 bash scripts/vps/tune-vps.sh
#   API_DOMAIN=app.gilabs.id WEB_ROOT=/var/www/gilabs-web INSTALL_SITE_TEMPLATE=1 bash scripts/vps/tune-vps.sh
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

if [[ "${EUID:-$(id -u)}" -ne 0 ]]; then
  echo "Jalankan script ini sebagai root atau via sudo." >&2
  exit 1
fi

echo "==> [1/4] Memasang sysctl tuning -> /etc/sysctl.d/99-gilabs-tuning.conf"
install -m 0644 "$SCRIPT_DIR/sysctl/99-gilabs-tuning.conf" /etc/sysctl.d/99-gilabs-tuning.conf
sysctl --system >/dev/null

echo "==> [2/4] Memasang systemd drop-in LimitNOFILE -> /etc/systemd/system/nginx.service.d/limits.conf"
mkdir -p /etc/systemd/system/nginx.service.d
install -m 0644 "$SCRIPT_DIR/systemd/nginx-limits.conf" /etc/systemd/system/nginx.service.d/limits.conf
systemctl daemon-reload

if [[ "${INSTALL_NGINX_MAIN:-1}" == "1" ]]; then
  echo "==> [3/4] Memasang /etc/nginx/nginx.conf (backup otomatis bila ada)"
  if [[ -f /etc/nginx/nginx.conf ]]; then
    cp /etc/nginx/nginx.conf "/etc/nginx/nginx.conf.bak.$(date +%Y%m%d-%H%M%S)"
  fi
  install -m 0644 "$SCRIPT_DIR/nginx/nginx.conf" /etc/nginx/nginx.conf
else
  echo "==> [3/4] INSTALL_NGINX_MAIN=0, melewati penimpaan /etc/nginx/nginx.conf"
fi

if [[ "${INSTALL_SITE_TEMPLATE:-0}" == "1" ]]; then
  API_DOMAIN="${API_DOMAIN:-app.gilabs.id}"
  WEB_ROOT="${WEB_ROOT:-/var/www/gilabs-web}"
  SITE_PATH="/etc/nginx/sites-available/$API_DOMAIN"
  echo "==> Merender template site Nginx -> $SITE_PATH"
  if [[ -f "$SITE_PATH" ]]; then
    cp "$SITE_PATH" "$SITE_PATH.bak.$(date +%Y%m%d-%H%M%S)"
  fi
  sed -e "s|\${API_DOMAIN}|$API_DOMAIN|g" -e "s|\${WEB_ROOT}|$WEB_ROOT|g" \
    "$SCRIPT_DIR/nginx/app.gilabs.id.conf.template" > "$SITE_PATH"
  ln -sf "$SITE_PATH" "/etc/nginx/sites-enabled/$API_DOMAIN"
fi

echo "==> [4/4] Validasi & reload Nginx"
nginx -t
systemctl reload nginx

echo "Selesai! Tuning host aktif."
