-- +goose Up
-- Create core_notification_prefs table for user email notification settings
CREATE TABLE IF NOT EXISTS core_notification_prefs (
    user_id TEXT NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
    key TEXT NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, key)
);
CREATE INDEX IF NOT EXISTS idx_core_notification_prefs_user_id ON core_notification_prefs(user_id);

-- +goose Down
DROP TABLE IF EXISTS core_notification_prefs;
