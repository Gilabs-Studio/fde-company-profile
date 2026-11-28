-- +goose Up
CREATE TABLE IF NOT EXISTS mt_app_tickets (
    id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL,
    app_id TEXT NOT NULL,
    app_name_snapshot TEXT NOT NULL DEFAULT '',
    org_name_snapshot TEXT NOT NULL DEFAULT '',
    kind TEXT NOT NULL DEFAULT 'bug',
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    attachments_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'open',
    reporter_user_id TEXT NOT NULL DEFAULT '',
    reporter_name TEXT NOT NULL DEFAULT '',
    resolved_by_name TEXT NOT NULL DEFAULT '',
    resolution_note TEXT NOT NULL DEFAULT '',
    resolved_update_log_id TEXT NOT NULL DEFAULT '',
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mt_app_tickets_org_app ON mt_app_tickets (org_id, app_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mt_app_tickets_status ON mt_app_tickets (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mt_update_logs_app_created ON mt_update_logs (app_id, created_at DESC);

-- +goose Down
DROP INDEX IF EXISTS idx_mt_update_logs_app_created;
DROP INDEX IF EXISTS idx_mt_app_tickets_status;
DROP INDEX IF EXISTS idx_mt_app_tickets_org_app;
DROP TABLE IF EXISTS mt_app_tickets;
