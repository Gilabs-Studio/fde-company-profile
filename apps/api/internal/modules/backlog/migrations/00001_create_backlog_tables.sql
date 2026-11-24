-- +goose Up
CREATE TABLE bl_requests (
    id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL,
    request_number BIGINT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    acceptance_criteria TEXT NOT NULL DEFAULT '',
    kind TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'normal',
    status TEXT NOT NULL DEFAULT 'inbox',
    position DOUBLE PRECISION NOT NULL DEFAULT 0,
    requested_by TEXT NOT NULL,
    requested_by_name TEXT NOT NULL,
    started_at TIMESTAMPTZ,
    done_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_bl_requests_org_id ON bl_requests(org_id);
CREATE INDEX idx_bl_requests_status ON bl_requests(org_id, status);
CREATE INDEX idx_bl_requests_position ON bl_requests(org_id, position);
CREATE INDEX idx_bl_requests_created_at ON bl_requests(org_id, created_at DESC);

CREATE TABLE bl_comments (
    id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL,
    request_id TEXT NOT NULL REFERENCES bl_requests(id) ON DELETE CASCADE,
    body TEXT NOT NULL,
    author_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    is_internal BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_bl_comments_org_id ON bl_comments(org_id);
CREATE INDEX idx_bl_comments_request_id ON bl_comments(request_id);

CREATE TABLE bl_status_history (
    id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL,
    request_id TEXT NOT NULL REFERENCES bl_requests(id) ON DELETE CASCADE,
    from_status TEXT NOT NULL,
    to_status TEXT NOT NULL,
    actor_id TEXT NOT NULL,
    actor_name TEXT NOT NULL,
    actor_type TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_bl_status_history_org_id ON bl_status_history(org_id);
CREATE INDEX idx_bl_status_history_request_id ON bl_status_history(request_id);

-- +goose Down
DROP TABLE IF EXISTS bl_status_history;
DROP TABLE IF EXISTS bl_comments;
DROP TABLE IF EXISTS bl_requests;
