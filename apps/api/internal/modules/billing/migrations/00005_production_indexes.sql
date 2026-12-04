-- +goose Up
CREATE INDEX IF NOT EXISTS idx_bill_invoices_org_status_created ON bill_invoices (org_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bill_invoices_status_paid_at ON bill_invoices (status, paid_at DESC);
CREATE INDEX IF NOT EXISTS idx_bill_payments_org_status_created ON bill_payments (org_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bill_payments_status_created ON bill_payments (status, created_at DESC);

-- +goose Down
DROP INDEX IF EXISTS idx_bill_payments_status_created;
DROP INDEX IF EXISTS idx_bill_payments_org_status_created;
DROP INDEX IF EXISTS idx_bill_invoices_status_paid_at;
DROP INDEX IF EXISTS idx_bill_invoices_org_status_created;
