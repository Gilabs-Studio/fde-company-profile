-- +goose Up
ALTER TABLE bl_requests
    ADD COLUMN IF NOT EXISTS reference_media JSONB NOT NULL DEFAULT '[]';

-- +goose Down
ALTER TABLE bl_requests
    DROP COLUMN IF EXISTS reference_media;
