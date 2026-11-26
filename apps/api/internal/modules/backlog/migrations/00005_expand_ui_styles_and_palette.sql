-- +goose Up
ALTER TABLE bl_requests DROP CONSTRAINT IF EXISTS bl_requests_ui_style_check;

ALTER TABLE bl_requests
    ADD COLUMN IF NOT EXISTS ui_style_note TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS secondary_color TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS accent_color TEXT NOT NULL DEFAULT '';

ALTER TABLE bl_requests
    ADD CONSTRAINT bl_requests_ui_style_check
    CHECK (ui_style IN ('clean', 'modern', 'maximal', 'normal', 'glassmorphic', 'clay', 'custom'));

-- +goose Down
ALTER TABLE bl_requests DROP CONSTRAINT IF EXISTS bl_requests_ui_style_check;

ALTER TABLE bl_requests
    DROP COLUMN IF EXISTS accent_color,
    DROP COLUMN IF EXISTS secondary_color,
    DROP COLUMN IF EXISTS ui_style_note;

ALTER TABLE bl_requests
    ADD CONSTRAINT bl_requests_ui_style_check
    CHECK (ui_style IN ('clean', 'modern', 'maximal', 'normal'));
