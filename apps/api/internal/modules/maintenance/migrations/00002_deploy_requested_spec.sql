-- +goose Up
ALTER TABLE mt_deploy_requests
    ADD COLUMN IF NOT EXISTS requested_tier TEXT NOT NULL DEFAULT '';

ALTER TABLE mt_deploy_requests
    ADD COLUMN IF NOT EXISTS requested_spec TEXT NOT NULL DEFAULT '';

-- +goose Down
ALTER TABLE mt_deploy_requests
    DROP COLUMN IF EXISTS requested_spec;

ALTER TABLE mt_deploy_requests
    DROP COLUMN IF EXISTS requested_tier;
