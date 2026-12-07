-- +goose Up
ALTER TABLE bill_subscriptions ADD COLUMN IF NOT EXISTS scheduled_plan_id TEXT;
ALTER TABLE bill_subscriptions ADD COLUMN IF NOT EXISTS cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE bill_subscriptions ADD COLUMN IF NOT EXISTS grace_period_end TIMESTAMPTZ;
ALTER TABLE bill_invoices ADD COLUMN IF NOT EXISTS target_plan_id TEXT;
CREATE INDEX IF NOT EXISTS idx_bill_subscriptions_scheduled_plan_id ON bill_subscriptions(scheduled_plan_id) WHERE scheduled_plan_id IS NOT NULL;

-- +goose Down
DROP INDEX IF EXISTS idx_bill_subscriptions_scheduled_plan_id;
ALTER TABLE bill_invoices DROP COLUMN IF EXISTS target_plan_id;
ALTER TABLE bill_subscriptions DROP COLUMN IF EXISTS grace_period_end;
ALTER TABLE bill_subscriptions DROP COLUMN IF EXISTS cancel_at_period_end;
ALTER TABLE bill_subscriptions DROP COLUMN IF EXISTS scheduled_plan_id;
