#!/bin/sh
set -e

echo "==> GiLabs Portal API Container Starting..."
echo "==> Running database migrations..."
/app/server migrate

echo "==> Migrations complete. Launching server..."
exec /app/server serve
