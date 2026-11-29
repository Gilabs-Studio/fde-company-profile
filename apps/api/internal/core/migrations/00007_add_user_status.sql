-- +goose Up
ALTER TABLE core_users
    ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended'));
CREATE INDEX IF NOT EXISTS idx_core_users_staff_role ON core_users(staff_role) WHERE staff_role != '';

-- +goose Down
DROP INDEX IF EXISTS idx_core_users_staff_role;
ALTER TABLE core_users DROP COLUMN IF EXISTS status;
