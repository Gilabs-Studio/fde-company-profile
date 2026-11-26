-- +goose Up
ALTER TABLE bl_requests
    ADD COLUMN ui_style TEXT NOT NULL DEFAULT 'modern' CHECK (ui_style IN ('clean', 'modern', 'maximal', 'normal')),
    ADD COLUMN color_theme TEXT NOT NULL DEFAULT 'obsidian' CHECK (color_theme IN ('obsidian', 'blue', 'emerald', 'amber', 'rose', 'violet')),
    ADD COLUMN estimated_duration TEXT NOT NULL DEFAULT '',
    ADD COLUMN developer_note TEXT NOT NULL DEFAULT '',
    ADD COLUMN confirmed_at TIMESTAMPTZ,
    ADD COLUMN confirmed_by_name TEXT NOT NULL DEFAULT '',
    ADD COLUMN roadmap_items JSONB NOT NULL DEFAULT '[]'::jsonb;

-- +goose Down
ALTER TABLE bl_requests
    DROP COLUMN IF EXISTS roadmap_items,
    DROP COLUMN IF EXISTS confirmed_by_name,
    DROP COLUMN IF EXISTS confirmed_at,
    DROP COLUMN IF EXISTS developer_note,
    DROP COLUMN IF EXISTS estimated_duration,
    DROP COLUMN IF EXISTS color_theme,
    DROP COLUMN IF EXISTS ui_style;
