-- +goose Up
CREATE TABLE IF NOT EXISTS goose_dummy_items (
    id TEXT PRIMARY KEY
);

-- +goose Down
DROP TABLE IF EXISTS goose_dummy_items;
