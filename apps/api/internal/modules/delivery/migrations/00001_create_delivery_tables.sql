-- +goose Up
CREATE TABLE IF NOT EXISTS dl_releases (
    id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL,
    title TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft',
    published_at TIMESTAMPTZ,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dl_releases_org_id ON dl_releases(org_id);
CREATE INDEX IF NOT EXISTS idx_dl_releases_org_status ON dl_releases(org_id, status);
CREATE INDEX IF NOT EXISTS idx_dl_releases_published_at ON dl_releases(published_at DESC);

CREATE TABLE IF NOT EXISTS dl_release_items (
    id TEXT PRIMARY KEY,
    release_id TEXT NOT NULL,
    org_id TEXT NOT NULL,
    request_ref TEXT NOT NULL DEFAULT '',
    title_snapshot TEXT NOT NULL,
    kind TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dl_release_items_release_id ON dl_release_items(release_id);
CREATE INDEX IF NOT EXISTS idx_dl_release_items_org_id ON dl_release_items(org_id);

-- +goose Down
DROP TABLE IF EXISTS dl_release_items;
DROP TABLE IF EXISTS dl_releases;
