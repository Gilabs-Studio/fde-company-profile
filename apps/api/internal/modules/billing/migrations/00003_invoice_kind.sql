-- +goose Up
ALTER TABLE bill_invoices
    ADD COLUMN IF NOT EXISTS invoice_kind TEXT NOT NULL DEFAULT 'subscription';

-- +goose Down
ALTER TABLE bill_invoices
    DROP COLUMN IF EXISTS invoice_kind;
