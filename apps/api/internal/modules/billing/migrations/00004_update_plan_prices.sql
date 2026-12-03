-- +goose Up
UPDATE bill_plans SET price_idr = 4500000 WHERE code = 'starter';
UPDATE bill_plans SET price_idr = 8000000 WHERE code = 'growth';
UPDATE bill_plans SET price_idr = 14000000 WHERE code = 'scale';

-- +goose Down
UPDATE bill_plans SET price_idr = 1700000 WHERE code = 'starter';
UPDATE bill_plans SET price_idr = 7700000 WHERE code = 'growth';
UPDATE bill_plans SET price_idr = 17000000 WHERE code = 'scale';
