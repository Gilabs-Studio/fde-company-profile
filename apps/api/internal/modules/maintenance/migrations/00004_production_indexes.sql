-- +goose Up
CREATE INDEX IF NOT EXISTS idx_mt_apps_org_status ON mt_apps (org_id, status);
CREATE INDEX IF NOT EXISTS idx_mt_deploy_requests_org_status ON mt_deploy_requests (org_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mt_app_tickets_app_status ON mt_app_tickets (app_id, status);

-- +goose Down
DROP INDEX IF EXISTS idx_mt_app_tickets_app_status;
DROP INDEX IF EXISTS idx_mt_deploy_requests_org_status;
DROP INDEX IF EXISTS idx_mt_apps_org_status;
