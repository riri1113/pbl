#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="/opt/nichinan-travel"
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
  rsync -a --delete --chown=root:root \
    --exclude='.git/' \
    --exclude='node_modules/' \
    --exclude='dist/' \
    --exclude='.data/' \
    --exclude='.env' \
    "${SOURCE_DIR}/" "${APP_DIR}/"
fi

if [[ -f "${APP_DIR}/package-lock.json" ]]; then
  npm ci --include=dev --prefix "${APP_DIR}"
else
  npm install --no-package-lock --include=dev --prefix "${APP_DIR}"
fi
npm run build --prefix "${APP_DIR}"
echo "Update complete. Nginx serves the updated files from ${APP_DIR}/dist."