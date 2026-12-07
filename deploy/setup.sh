#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="/opt/nichinan-travel"
DOMAIN="${DOMAIN:-nichinan-travel.duckdns.org}"
EXPECTED_IP="${EXPECTED_IP:-44.216.79.140}"
SOURCE_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"

if [[ "${EUID}" -ne 0 ]]; then
  echo "Run this script with sudo: sudo bash deploy/setup.sh" >&2
  exit 1
fi

if [[ ! -f "${SOURCE_DIR}/package.json" ]]; then
  echo "Run this script from a cloned nichinan-travel repository." >&2
  exit 1
fi

if [[ ! "${DOMAIN}" =~ ^[A-Za-z0-9.-]+$ ]]; then
  echo "DOMAIN must be a DNS hostname." >&2
  exit 1
fi

if [[ -z "${EMAIL:-}" ]]; then
  read -r -p "Email for Let's Encrypt certificate notices: " EMAIL
fi
if [[ -z "${EMAIL}" || "${EMAIL}" == *" "* ]]; then
  echo "Enter a valid email address for Let's Encrypt." >&2
  exit 1
fi

RESOLVED_IPS="$(getent ahostsv4 "${DOMAIN}" | awk '{print $1}' | sort -u || true)"
if ! grep -Fxq "${EXPECTED_IP}" <<<"${RESOLVED_IPS}"; then
  echo "DNS for ${DOMAIN} must resolve to ${EXPECTED_IP} before deployment." >&2
  echo "Resolved IPv4 addresses: ${RESOLVED_IPS:-none}" >&2
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl gnupg nginx certbot python3-certbot-nginx rsync

install -d -m 0755 /etc/apt/keyrings
curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key \
  | gpg --dearmor --yes -o /etc/apt/keyrings/nodesource.gpg
chmod a+r /etc/apt/keyrings/nodesource.gpg
NODE_ARCH="$(dpkg --print-architecture)"
echo "deb [arch=${NODE_ARCH} signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_22.x nodistro main" \
  > /etc/apt/sources.list.d/nodesource.list
apt-get update
apt-get install -y nodejs

install -d -m 0755 "${APP_DIR}"
if [[ "${SOURCE_DIR}" != "${APP_DIR}" ]]; then
  rsync -a --delete --chown=root:root \
    --exclude='.git/' \
    --exclude='node_modules/' \
    --exclude='dist/' \
    --exclude='.data/' \
    --exclude='.env' \
    "${SOURCE_DIR}/" "${APP_DIR}/"
fi

bash "${APP_DIR}/deploy/update.sh"

cat > /etc/nginx/sites-available/nichinan-travel <<NGINX
server {
    listen 80;
    server_name ${DOMAIN};
    server_tokens off;
    root ${APP_DIR}/dist;
    index index.html;

    location / {
        try_files \$uri \$uri/ /index.html;
    }
}
NGINX

ln -sfn /etc/nginx/sites-available/nichinan-travel /etc/nginx/sites-enabled/nichinan-travel
rm -f /etc/nginx/sites-enabled/default
nginx -t

systemctl enable --now nginx
systemctl reload nginx

certbot --nginx --non-interactive --agree-tos --redirect \
  --email "${EMAIL}" --domain "${DOMAIN}"

if [[ "$(systemctl show nichinan-travel.service -p LoadState --value)" == "loaded" ]]; then
  systemctl disable --now nichinan-travel.service
fi

curl --fail --silent --show-error --retry 10 --retry-connrefused \
  --retry-delay 3 "https://${DOMAIN}/" >/dev/null
echo
echo "Deployment complete: https://${DOMAIN}"
echo "Nginx status:"
systemctl status nginx --no-pager