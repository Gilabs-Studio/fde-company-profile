-- +goose Up
-- Add WhatsApp contact column to core_users
ALTER TABLE core_users ADD COLUMN IF NOT EXISTS whatsapp TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_core_users_whatsapp ON core_users(whatsapp);

-- +goose Down
DROP INDEX IF EXISTS idx_core_users_whatsapp;
ALTER TABLE core_users DROP COLUMN IF EXISTS whatsapp;
