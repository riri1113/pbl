#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="/opt/nichinan-travel"
SERVICE_USER="nichinan-travel"
SOURCE_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"

if [[ "${EUID}" -ne 0 ]]; then
  echo "Run this script with sudo: sudo bash deploy/update.sh" >&2
  exit 1
fi

if [[ ! -f "${APP_DIR}/package.json" ]]; then
  echo "Application is not installed at ${APP_DIR}; run deploy/setup.sh first." >&2
  exit 1
fi

if [[ "${SOURCE_DIR}" != "${APP_DIR}" ]]; then
  rsync -a --delete \
    --exclude='.git/' \
    --exclude='node_modules/' \
    --exclude='dist/' \
    --exclude='.data/' \
    --exclude='.env' \
    "${SOURCE_DIR}/" "${APP_DIR}/"
fi

chown -R root:root "${APP_DIR}"
install -d -o "${SERVICE_USER}" -g "${SERVICE_USER}" -m 0750 "${APP_DIR}/.data"
chown -R "${SERVICE_USER}:${SERVICE_USER}" "${APP_DIR}/.data"
if [[ -f "${APP_DIR}/.env" ]]; then
  chown "root:${SERVICE_USER}" "${APP_DIR}/.env"
  chmod 0640 "${APP_DIR}/.env"
fi

if [[ -f "${APP_DIR}/package-lock.json" ]]; then
  npm ci --include=dev --prefix "${APP_DIR}"
else
  npm install --no-package-lock --include=dev --prefix "${APP_DIR}"
fi
npm run build --prefix "${APP_DIR}"
systemctl restart nichinan-travel

if ! systemctl is-active --quiet nichinan-travel; then
  systemctl status nichinan-travel --no-pager >&2 || true
  echo "nichinan-travel did not start successfully." >&2
  exit 1
fi

echo "Update complete. Service is active."