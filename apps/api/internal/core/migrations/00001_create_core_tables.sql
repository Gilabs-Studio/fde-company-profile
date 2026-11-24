-- +goose Up
-- Create core tables for GiLabs Portal

CREATE TABLE IF NOT EXISTS core_users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    staff_role TEXT NOT NULL DEFAULT '' CHECK (staff_role IN ('', 'staff_admin', 'staff_engineer')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_core_users_email ON core_users(email);
CREATE INDEX IF NOT EXISTS idx_core_users_deleted_at ON core_users(deleted_at);

CREATE TABLE IF NOT EXISTS core_orgs (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
    active_slot_limit INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_core_orgs_slug ON core_orgs(slug);
CREATE INDEX IF NOT EXISTS idx_core_orgs_status ON core_orgs(status);

CREATE TABLE IF NOT EXISTS core_memberships (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
    org_id TEXT NOT NULL REFERENCES core_orgs(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('client_owner', 'client_member')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_core_memberships_user_org UNIQUE (user_id, org_id)
);
CREATE INDEX IF NOT EXISTS idx_core_memberships_org_id ON core_memberships(org_id);
CREATE INDEX IF NOT EXISTS idx_core_memberships_user_id ON core_memberships(user_id);

CREATE TABLE IF NOT EXISTS core_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    ip_address TEXT,
    user_agent TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_core_sessions_token_hash ON core_sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_core_sessions_user_id ON core_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_core_sessions_expires_at ON core_sessions(expires_at);

CREATE TABLE IF NOT EXISTS core_invites (
    id TEXT PRIMARY KEY,
    org_id TEXT NOT NULL REFERENCES core_orgs(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('client_owner', 'client_member')),
    token_hash TEXT NOT NULL UNIQUE,
    invited_by TEXT NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    accepted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_core_invites_org_id ON core_invites(org_id);
CREATE INDEX IF NOT EXISTS idx_core_invites_token_hash ON core_invites(token_hash);

CREATE TABLE IF NOT EXISTS core_password_resets (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES core_users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_core_password_resets_token_hash ON core_password_resets(token_hash);
CREATE INDEX IF NOT EXISTS idx_core_password_resets_user_id ON core_password_resets(user_id);

CREATE TABLE IF NOT EXISTS core_audit_logs (
    id TEXT PRIMARY KEY,
    org_id TEXT,
    user_id TEXT,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    details JSONB DEFAULT '{}'::jsonb,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_core_audit_logs_org_id ON core_audit_logs(org_id);
CREATE INDEX IF NOT EXISTS idx_core_audit_logs_user_id ON core_audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_core_audit_logs_created_at ON core_audit_logs(created_at);

CREATE TABLE IF NOT EXISTS core_counters (
    org_id TEXT NOT NULL,
    key TEXT NOT NULL,
    current_val BIGINT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (org_id, key)
);

-- +goose Down
DROP TABLE IF EXISTS core_counters;
DROP TABLE IF EXISTS core_audit_logs;
DROP TABLE IF EXISTS core_password_resets;
DROP TABLE IF EXISTS core_invites;
DROP TABLE IF EXISTS core_sessions;
DROP TABLE IF EXISTS core_memberships;
DROP TABLE IF EXISTS core_orgs;
DROP TABLE IF EXISTS core_users;
