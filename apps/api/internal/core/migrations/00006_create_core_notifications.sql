-- +goose Up
CREATE TABLE IF NOT EXISTS core_notifications (
    id TEXT PRIMARY KEY,
    recipient_user_id TEXT NOT NULL,
    org_id TEXT NOT NULL DEFAULT '',
    org_name_snapshot TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'system',
    group_key TEXT NOT NULL DEFAULT '',
    unread_count INTEGER NOT NULL DEFAULT 1,
    title TEXT NOT NULL,
    body_preview TEXT NOT NULL DEFAULT '',
    target_url TEXT NOT NULL DEFAULT '/dashboard',
    actor_name TEXT NOT NULL DEFAULT '',
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_core_notifications_recipient_updated
    ON core_notifications(recipient_user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_core_notifications_recipient_unread
    ON core_notifications(recipient_user_id, read_at, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_core_notifications_recipient_group
    ON core_notifications(recipient_user_id, group_key);

-- +goose Down
DROP TABLE IF EXISTS core_notifications;
