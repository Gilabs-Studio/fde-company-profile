-- +goose Up
CREATE TABLE IF NOT EXISTS core_feedbacks (
    id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL DEFAULT '',
    org_name_snapshot TEXT NOT NULL DEFAULT '',
    user_id TEXT NOT NULL,
    user_name_snapshot TEXT NOT NULL DEFAULT '',
    user_email_snapshot TEXT NOT NULL DEFAULT '',
    user_role_snapshot TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'saran',
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'unread',
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_core_feedbacks_created ON core_feedbacks(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_core_feedbacks_status_created ON core_feedbacks(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_core_feedbacks_org_created ON core_feedbacks(org_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_core_feedbacks_user_created ON core_feedbacks(user_id, created_at DESC);

-- +goose Down
DROP TABLE IF EXISTS core_feedbacks;
