-- +goose Up
ALTER TABLE bl_requests DROP CONSTRAINT IF EXISTS bl_requests_color_theme_check;
ALTER TABLE bl_requests
    ADD CONSTRAINT bl_requests_color_theme_check
    CHECK (color_theme IN ('obsidian', 'blue', 'emerald', 'amber', 'rose', 'violet') OR color_theme ~ '^#[0-9a-fA-F]{6}$');

-- +goose Down
ALTER TABLE bl_requests DROP CONSTRAINT IF EXISTS bl_requests_color_theme_check;
ALTER TABLE bl_requests
    ADD CONSTRAINT bl_requests_color_theme_check
    CHECK (color_theme IN ('obsidian', 'blue', 'emerald', 'amber', 'rose', 'violet'));
