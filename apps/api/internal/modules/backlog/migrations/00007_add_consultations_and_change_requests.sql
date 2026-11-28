-- +goose Up
ALTER TABLE bl_requests
    ADD COLUMN IF NOT EXISTS origin TEXT NOT NULL DEFAULT 'self_service' CHECK (origin IN ('self_service', 'consultation')),
    ADD COLUMN IF NOT EXISTS consultation_id TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS original_problem_text TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS bl_consultations (
    id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL,
    consultation_number BIGINT NOT NULL,
    business_problem TEXT NOT NULL,
    desired_outcome TEXT NOT NULL,
    target_deadline TEXT NOT NULL DEFAULT '',
    preferred_mode TEXT NOT NULL DEFAULT 'written' CHECK (preferred_mode IN ('call', 'written')),
    preferred_time_note TEXT NOT NULL DEFAULT '',
    scheduled_note TEXT NOT NULL DEFAULT '',
    brief_title TEXT NOT NULL DEFAULT '',
    brief_summary TEXT NOT NULL DEFAULT '',
    open_decisions TEXT NOT NULL DEFAULT '',
    acceptance_criteria TEXT NOT NULL DEFAULT '',
    preliminary_estimate TEXT NOT NULL DEFAULT '',
    proposed_roadmap JSONB NOT NULL DEFAULT '[]',
    client_revision_note TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'scheduled', 'brief_ready', 'converted', 'cancelled')),
    quota_consumed BOOLEAN NOT NULL DEFAULT FALSE,
    converted_request_id TEXT NOT NULL DEFAULT '',
    requested_by TEXT NOT NULL,
    requested_by_name TEXT NOT NULL,
    handled_by_name TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_bl_consultations_org_id ON bl_consultations(org_id);
CREATE INDEX IF NOT EXISTS idx_bl_consultations_status ON bl_consultations(org_id, status);
CREATE INDEX IF NOT EXISTS idx_bl_consultations_created_at ON bl_consultations(org_id, created_at DESC);

CREATE TABLE IF NOT EXISTS bl_change_requests (
    id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL,
    request_id TEXT NOT NULL REFERENCES bl_requests(id) ON DELETE CASCADE,
    target_type TEXT NOT NULL CHECK (target_type IN ('project', 'feature')),
    target_item_id TEXT NOT NULL DEFAULT '',
    target_title_snapshot TEXT NOT NULL DEFAULT '',
    current_description_snapshot TEXT NOT NULL DEFAULT '',
    action TEXT NOT NULL CHECK (action IN ('edit', 'remove', 'cancel')),
    proposed_title TEXT NOT NULL DEFAULT '',
    proposed_description TEXT NOT NULL DEFAULT '',
    proposed_kind TEXT NOT NULL DEFAULT '',
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    requested_by TEXT NOT NULL,
    requested_by_name TEXT NOT NULL,
    reviewed_by TEXT NOT NULL DEFAULT '',
    reviewed_by_name TEXT NOT NULL DEFAULT '',
    review_note TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_bl_change_requests_org_id ON bl_change_requests(org_id);
CREATE INDEX IF NOT EXISTS idx_bl_change_requests_request_id ON bl_change_requests(request_id);
CREATE INDEX IF NOT EXISTS idx_bl_change_requests_status ON bl_change_requests(status, created_at DESC);

-- +goose Down
DROP TABLE IF EXISTS bl_change_requests;
DROP TABLE IF EXISTS bl_consultations;

ALTER TABLE bl_requests
    DROP COLUMN IF EXISTS version,
    DROP COLUMN IF EXISTS original_problem_text,
    DROP COLUMN IF EXISTS consultation_id,
    DROP COLUMN IF EXISTS origin;
