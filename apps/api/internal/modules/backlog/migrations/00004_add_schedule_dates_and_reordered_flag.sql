-- +goose Up
ALTER TABLE bl_requests
    ADD COLUMN IF NOT EXISTS target_start_date DATE,
    ADD COLUMN IF NOT EXISTS target_end_date DATE,
    ADD COLUMN IF NOT EXISTS client_reordered BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_bl_requests_target_dates ON bl_requests (target_start_date, target_end_date);

-- +goose Down
DROP INDEX IF EXISTS idx_bl_requests_target_dates;

ALTER TABLE bl_requests
    DROP COLUMN IF EXISTS client_reordered,
    DROP COLUMN IF EXISTS target_end_date,
    DROP COLUMN IF EXISTS target_start_date;
