#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# GiLabs Database Restore Script
# Restores a pg_dump custom archive into the target PostgreSQL database,
# with checksum verification and clean replacement.
# ==============================================================================

if [ -z "${1:-}" ]; then
  echo "Usage: $0 <backup_file.dump> [target_database_url]"
  echo "Example: $0 backups/gilabs_backup_20261124_190000.dump postgres://postgres:postgres@localhost:5434/gilabs_restore_test?sslmode=disable"
  exit 1
fi

BACKUP_FILE="$1"
TARGET_DB_URL="${2:-${DATABASE_URL:-postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable}}"

if [ ! -f "${BACKUP_FILE}" ]; then
  echo "Error: Backup file not found: ${BACKUP_FILE}" >&2
  exit 1
fi

# Verify SHA256 checksum if available
CHECKSUM_FILE="${BACKUP_FILE}.sha256"
if [ -f "${CHECKSUM_FILE}" ]; then
  echo "==> Verifying SHA256 checksum..."
  BACKUP_DIR=$(dirname "${BACKUP_FILE}")
  CHECKSUM_BASE=$(basename "${CHECKSUM_FILE}")
  (cd "${BACKUP_DIR}" && sha256sum --check "${CHECKSUM_BASE}")
  echo "==> Checksum verified successfully."
else
  echo "==> Note: Checksum file ${CHECKSUM_FILE} not found; skipping verification."
fi

echo "==> Restoring database from ${BACKUP_FILE}..."
# pg_restore options:
# -c / --clean: clean (drop) database objects before recreating them
# --if-exists: use IF EXISTS when dropping objects
# --no-owner: do not output commands to set ownership of objects
# --no-privileges: prevent restoration of access privileges (grant/revoke)
pg_restore \
  --clean \
  --if-exists \
  --no-owner \
  --no-privileges \
  --dbname="${TARGET_DB_URL}" \
  "${BACKUP_FILE}" || {
    RET=$?
    # pg_restore exit code 1 indicates non-fatal warnings (e.g. notices about dropping objects that do not exist yet)
    if [ $RET -ne 1 ]; then
      echo "Error: pg_restore failed with exit code $RET" >&2
      exit $RET
    fi
  }

echo "==> Database restored successfully into target."
