-- +goose Up
CREATE TABLE IF NOT EXISTS core_assets (
    id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL,
    org_name_snapshot TEXT NOT NULL DEFAULT '',
    request_ref TEXT NOT NULL DEFAULT '',
    request_title_snapshot TEXT NOT NULL DEFAULT '',
    roadmap_item_ref TEXT NOT NULL DEFAULT '',
    roadmap_item_title_snapshot TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL,
    version_label TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    original_name TEXT NOT NULL,
    storage_key TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    size_bytes BIGINT NOT NULL DEFAULT 0,
    original_size_bytes BIGINT NOT NULL DEFAULT 0,
    width INT NOT NULL DEFAULT 0,
    height INT NOT NULL DEFAULT 0,
    uploaded_by_id TEXT NOT NULL,
    uploaded_by_name TEXT NOT NULL,
    uploaded_by_role TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    expires_at TIMESTAMPTZ NOT NULL,
    purged_at TIMESTAMPTZ,
    db_purge_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_core_assets_org_created ON core_assets(org_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_core_assets_org_category ON core_assets(org_id, category);
CREATE INDEX IF NOT EXISTS idx_core_assets_request_ref ON core_assets(org_id, request_ref);
CREATE INDEX IF NOT EXISTS idx_core_assets_expires ON core_assets(status, expires_at);
CREATE INDEX IF NOT EXISTS idx_core_assets_db_purge ON core_assets(db_purge_at);

-- +goose Down
DROP TABLE IF EXISTS core_assets;
