-- +goose Up
ALTER TABLE ws_messages
    ADD COLUMN IF NOT EXISTS attachments JSONB NOT NULL DEFAULT '[]';

-- +goose Down
ALTER TABLE ws_messages
    DROP COLUMN IF EXISTS attachments;
