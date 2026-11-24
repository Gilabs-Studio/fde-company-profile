-- +goose Up
CREATE TABLE IF NOT EXISTS example_items (
    id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_example_items_org_id ON example_items(org_id);

-- +goose Down
DROP TABLE IF EXISTS example_items;
