-- +goose Up
ALTER TABLE bl_consultations
    ALTER COLUMN business_problem SET DEFAULT '',
    ALTER COLUMN desired_outcome SET DEFAULT '',
    ADD COLUMN IF NOT EXISTS form_schema_version TEXT NOT NULL DEFAULT 'v1',
    ADD COLUMN IF NOT EXISTS discovery_answers JSONB NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS current_step TEXT NOT NULL DEFAULT 'A',
    ADD COLUMN IF NOT EXISTS clarification_rounds JSONB NOT NULL DEFAULT '[]',
    ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ;

ALTER TABLE bl_consultations DROP CONSTRAINT IF EXISTS bl_consultations_status_check;
ALTER TABLE bl_consultations
    ADD CONSTRAINT bl_consultations_status_check
    CHECK (status IN ('draft', 'requested', 'submitted', 'needs_clarification', 'scheduled', 'brief_ready', 'converted', 'cancelled'));

-- +goose Down
ALTER TABLE bl_consultations DROP CONSTRAINT IF EXISTS bl_consultations_status_check;
ALTER TABLE bl_consultations
    ADD CONSTRAINT bl_consultations_status_check
    CHECK (status IN ('requested', 'scheduled', 'brief_ready', 'converted', 'cancelled'));

ALTER TABLE bl_consultations
    DROP COLUMN IF EXISTS submitted_at,
    DROP COLUMN IF EXISTS clarification_rounds,
    DROP COLUMN IF EXISTS current_step,
    DROP COLUMN IF EXISTS discovery_answers,
    DROP COLUMN IF EXISTS form_schema_version;
