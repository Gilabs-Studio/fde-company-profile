-- +goose Up
CREATE TABLE ws_messages (
    id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL,
    channel TEXT NOT NULL DEFAULT 'general',
    request_ref TEXT NOT NULL DEFAULT '',
    request_title_snapshot TEXT NOT NULL DEFAULT '',
    sender_id TEXT NOT NULL,
    sender_name TEXT NOT NULL,
    sender_role TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_ws_messages_org_channel ON ws_messages(org_id, channel, created_at ASC);
CREATE INDEX idx_ws_messages_org_created ON ws_messages(org_id, created_at DESC);

-- +goose Down
DROP TABLE IF EXISTS ws_messages;
