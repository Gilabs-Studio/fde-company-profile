-- +goose Up
CREATE INDEX IF NOT EXISTS idx_ws_messages_org_channel_id ON ws_messages(org_id, channel, id DESC);

-- +goose Down
DROP INDEX IF EXISTS idx_ws_messages_org_channel_id;
