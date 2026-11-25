-- +goose Up
-- Add Xendit invoice reference fields and webhook idempotency log, and sync catalog prices with docs.

ALTER TABLE bill_invoices ADD COLUMN IF NOT EXISTS xendit_invoice_id TEXT;
ALTER TABLE bill_invoices ADD COLUMN IF NOT EXISTS xendit_invoice_url TEXT;

CREATE INDEX IF NOT EXISTS idx_bill_invoices_xendit_id ON bill_invoices(xendit_invoice_id);

CREATE TABLE IF NOT EXISTS bill_webhook_events (
    id TEXT PRIMARY KEY,
    provider TEXT NOT NULL,
    event_id TEXT NOT NULL UNIQUE,
    payload JSONB,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

UPDATE bill_plans
SET price_idr = 1700000,
    description = 'Untuk UMKM dan bisnis kecil (1 task aktif, unlimited request backlog).'
WHERE code = 'starter' AND price_idr = 7500000;

UPDATE bill_plans
SET price_idr = 7700000,
    description = 'Untuk bisnis berkembang dan startup (hingga 2 task aktif, API & integrasi).'
WHERE code = 'growth' AND price_idr = 15000000;

UPDATE bill_plans
SET price_idr = 17000000,
    description = 'Engineering pod dengan kapasitas sesuai kesepakatan untuk kebutuhan berkelanjutan.'
WHERE code = 'scale' AND price_idr = 30000000;

-- +goose Down
DROP TABLE IF EXISTS bill_webhook_events;
DROP INDEX IF EXISTS idx_bill_invoices_xendit_id;
ALTER TABLE bill_invoices DROP COLUMN IF EXISTS xendit_invoice_url;
ALTER TABLE bill_invoices DROP COLUMN IF EXISTS xendit_invoice_id;
