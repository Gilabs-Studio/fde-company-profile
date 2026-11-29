-- +goose Up
CREATE TABLE IF NOT EXISTS core_staff_activity_logs (
    id TEXT PRIMARY KEY,
    actor_id TEXT NOT NULL,
    actor_name TEXT NOT NULL,
    actor_email TEXT NOT NULL DEFAULT '',
    actor_role TEXT NOT NULL DEFAULT 'staff_engineer',
    org_id TEXT NOT NULL DEFAULT '',
    org_name TEXT NOT NULL DEFAULT '',
    module TEXT NOT NULL,
    action TEXT NOT NULL,
    project_ref TEXT NOT NULL DEFAULT '',
    project_number TEXT NOT NULL DEFAULT '',
    project_title TEXT NOT NULL DEFAULT '',
    item_ref TEXT NOT NULL DEFAULT '',
    item_title TEXT NOT NULL DEFAULT '',
    item_kind TEXT NOT NULL DEFAULT '',
    priority TEXT NOT NULL DEFAULT '',
    context_text TEXT NOT NULL DEFAULT '',
    outcome_note TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_staff_act_created_at ON core_staff_activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_staff_act_actor_created ON core_staff_activity_logs(actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_staff_act_action_created ON core_staff_activity_logs(action, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_staff_act_org_created ON core_staff_activity_logs(org_id, created_at DESC);

-- +goose Down
DROP TABLE IF EXISTS core_staff_activity_logs;
