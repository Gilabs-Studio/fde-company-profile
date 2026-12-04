-- +goose Up
CREATE INDEX IF NOT EXISTS idx_core_users_lower_email ON core_users (LOWER(email)) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_core_sessions_last_seen ON core_sessions (last_seen_at);
CREATE INDEX IF NOT EXISTS idx_core_invites_org_active ON core_invites (org_id, accepted_at, expires_at);

-- +goose Down
DROP INDEX IF EXISTS idx_core_invites_org_active;
DROP INDEX IF EXISTS idx_core_sessions_last_seen;
DROP INDEX IF EXISTS idx_core_users_lower_email;
