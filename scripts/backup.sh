#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# GiLabs Database Backup Script
# Creates a timestamped pg_dump custom archive, generates SHA256 checksum,
# and cleans up backups older than the retention threshold (7 days).
# ==============================================================================

BACKUP_DIR="${BACKUP_DIR:-backups}"
mkdir -p "${BACKUP_DIR}"

DATABASE_URL="${DATABASE_URL:-${1:-postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable}}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILENAME="gilabs_backup_${TIMESTAMP}.dump"
BACKUP_FILE="${BACKUP_DIR}/${BACKUP_FILENAME}"

echo "==> Starting database backup..."
echo "==> Target file: ${BACKUP_FILE}"

# Run pg_dump with custom compressed archive format
pg_dump --dbname="${DATABASE_URL}" --format=c --file="${BACKUP_FILE}"

# Generate SHA256 checksum
(cd "${BACKUP_DIR}" && sha256sum "${BACKUP_FILENAME}" > "${BACKUP_FILENAME}.sha256")

BACKUP_SIZE=$(ls -lh "${BACKUP_FILE}" | awk '{print $5}')
echo "==> Backup completed successfully: ${BACKUP_FILE} (${BACKUP_SIZE})"
echo "==> Checksum created: ${BACKUP_FILE}.sha256"

# Retention policy: remove backups older than 7 days
echo "==> Cleaning up backups older than 7 days in ${BACKUP_DIR}..."
find "${BACKUP_DIR}" -name "gilabs_backup_*.dump*" -type f -mtime +7 -print -delete || true

echo "==> Backup procedure finished."
