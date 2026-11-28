-- +goose Up
CREATE TABLE IF NOT EXISTS mt_servers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    provider TEXT NOT NULL DEFAULT '',
    region TEXT NOT NULL DEFAULT '',
    ip_address TEXT NOT NULL DEFAULT '',
    vcpu INT NOT NULL DEFAULT 2,
    ram_gb INT NOT NULL DEFAULT 4,
    disk_gb INT NOT NULL DEFAULT 50,
    os_info TEXT NOT NULL DEFAULT '',
    monthly_cost_idr BIGINT NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'healthy',
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mt_apps (
    id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL,
    org_name_snapshot TEXT NOT NULL DEFAULT '',
    request_ref TEXT NOT NULL DEFAULT '',
    request_title_snapshot TEXT NOT NULL DEFAULT '',
    server_id TEXT NOT NULL DEFAULT '',
    name TEXT NOT NULL,
    logo_url TEXT NOT NULL DEFAULT '',
    app_url TEXT NOT NULL DEFAULT '',
    repo_url TEXT NOT NULL DEFAULT '',
    stack TEXT NOT NULL DEFAULT '',
    hosting_type TEXT NOT NULL DEFAULT 'gilabs',
    tier TEXT NOT NULL DEFAULT 'basic',
    monthly_price_idr BIGINT NOT NULL DEFAULT 1500000,
    third_party_cost_idr BIGINT NOT NULL DEFAULT 0,
    included_hours INT NOT NULL DEFAULT 2,
    used_hours INT NOT NULL DEFAULT 0,
    current_version TEXT NOT NULL DEFAULT 'v1.0.0',
    latest_version TEXT NOT NULL DEFAULT '',
    health_status TEXT NOT NULL DEFAULT 'healthy',
    uptime_status TEXT NOT NULL DEFAULT 'up',
    security_updates_month INT NOT NULL DEFAULT 0,
    last_security_update_at TIMESTAMPTZ,
    last_deployed_at TIMESTAMPTZ,
    last_backup_at TIMESTAMPTZ,
    ssl_expires_at DATE,
    domain_expires_at DATE,
    status TEXT NOT NULL DEFAULT 'active',
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mt_apps_org_id ON mt_apps (org_id);
CREATE INDEX IF NOT EXISTS idx_mt_apps_request_ref ON mt_apps (request_ref);
CREATE INDEX IF NOT EXISTS idx_mt_apps_server_id ON mt_apps (server_id);

CREATE TABLE IF NOT EXISTS mt_deploy_requests (
    id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL,
    org_name_snapshot TEXT NOT NULL DEFAULT '',
    request_ref TEXT NOT NULL DEFAULT '',
    request_title_snapshot TEXT NOT NULL DEFAULT '',
    app_name TEXT NOT NULL,
    hosting_type TEXT NOT NULL DEFAULT 'gilabs',
    domain TEXT NOT NULL DEFAULT '',
    target_go_live_date DATE,
    emergency_contact TEXT NOT NULL DEFAULT '',
    client_note TEXT NOT NULL DEFAULT '',
    assessment JSONB NOT NULL DEFAULT '{}'::jsonb,
    ready_backup BOOLEAN NOT NULL DEFAULT FALSE,
    ready_monitoring BOOLEAN NOT NULL DEFAULT FALSE,
    ready_security BOOLEAN NOT NULL DEFAULT FALSE,
    ready_docs BOOLEAN NOT NULL DEFAULT FALSE,
    quoted_tier TEXT NOT NULL DEFAULT '',
    setup_fee_idr BIGINT NOT NULL DEFAULT 0,
    monthly_price_idr BIGINT NOT NULL DEFAULT 0,
    third_party_est_idr BIGINT NOT NULL DEFAULT 0,
    included_hours INT NOT NULL DEFAULT 0,
    staff_quote_note TEXT NOT NULL DEFAULT '',
    quoted_at TIMESTAMPTZ,
    quoted_by_name TEXT NOT NULL DEFAULT '',
    approved_at TIMESTAMPTZ,
    invoice_ref TEXT NOT NULL DEFAULT '',
    invoice_number_snapshot TEXT NOT NULL DEFAULT '',
    server_id TEXT NOT NULL DEFAULT '',
    app_id TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'requested',
    created_by TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mt_deploy_requests_org_id ON mt_deploy_requests (org_id);
CREATE INDEX IF NOT EXISTS idx_mt_deploy_requests_status ON mt_deploy_requests (status);
CREATE INDEX IF NOT EXISTS idx_mt_deploy_requests_request_ref ON mt_deploy_requests (request_ref);

CREATE TABLE IF NOT EXISTS mt_update_logs (
    id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL,
    app_id TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'security',
    version_label TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL,
    actor_name TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mt_update_logs_org_id ON mt_update_logs (org_id);
CREATE INDEX IF NOT EXISTS idx_mt_update_logs_app_id ON mt_update_logs (app_id);

-- +goose Down
DROP TABLE IF EXISTS mt_update_logs;
DROP TABLE IF EXISTS mt_deploy_requests;
DROP TABLE IF EXISTS mt_apps;
DROP TABLE IF EXISTS mt_servers;
