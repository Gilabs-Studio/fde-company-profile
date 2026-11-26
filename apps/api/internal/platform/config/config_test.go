package config_test

import (
	"testing"

	"gilabs.id/portal/api/internal/platform/config"
)

func TestLoadDBResetAndReseed(t *testing.T) {
	t.Setenv("PORT", "8085")
	t.Setenv("DATABASE_URL", "postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable")
	t.Setenv("ENV", "development")
	t.Setenv("DB_RESET_AND_RESEED", "true")

	cfg, err := config.Load(nil)
	if err != nil {
		t.Fatalf("expected valid development config with DB_RESET_AND_RESEED=true, got: %v", err)
	}
	if !cfg.DBResetAndReseed {
		t.Fatalf("expected DBResetAndReseed=true")
	}

	t.Setenv("DB_RESET_AND_RESEED", "false")
	cfgFalse, err := config.Load(nil)
	if err != nil {
		t.Fatalf("expected valid config with DB_RESET_AND_RESEED=false, got: %v", err)
	}
	if cfgFalse.DBResetAndReseed {
		t.Fatalf("expected DBResetAndReseed=false")
	}
}

func TestDBResetAndReseedForbiddenInProduction(t *testing.T) {
	t.Setenv("PORT", "8085")
	t.Setenv("DATABASE_URL", "postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable")
	t.Setenv("ENV", "production")
	t.Setenv("DB_RESET_AND_RESEED", "true")

	if _, err := config.Load(nil); err == nil {
		t.Fatalf("expected error when DB_RESET_AND_RESEED=true in production")
	}
}

func TestStorageAndR2ConfigValidation(t *testing.T) {
	t.Setenv("PORT", "8085")
	t.Setenv("DATABASE_URL", "postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable")
	t.Setenv("ENV", "production")
	t.Setenv("DB_RESET_AND_RESEED", "false")
	t.Setenv("STORAGE_DRIVER", "r2")
	t.Setenv("CLOUDFLARE_R2_ACCOUNT_ID", "")
	t.Setenv("CLOUDFLARE_R2_ENDPOINT", "")

	if _, err := config.Load(nil); err == nil {
		t.Fatalf("expected error when STORAGE_DRIVER=r2 without credentials")
	}

	t.Setenv("CLOUDFLARE_R2_ACCOUNT_ID", "acc-123")
	t.Setenv("CLOUDFLARE_R2_ACCESS_KEY_ID", "key-123")
	t.Setenv("CLOUDFLARE_R2_SECRET_ACCESS_KEY", "secret-123")
	t.Setenv("CLOUDFLARE_R2_BUCKET_NAME", "gilabs-bucket")
	t.Setenv("ASSET_MEDIA_RETENTION_DAYS", "30")
	t.Setenv("ASSET_SOURCE_RETENTION_DAYS", "90")
	t.Setenv("ASSET_DB_RETENTION_DAYS", "180")

	cfg, err := config.Load(nil)
	if err != nil {
		t.Fatalf("expected valid R2 config, got: %v", err)
	}
	if cfg.R2Endpoint != "https://acc-123.r2.cloudflarestorage.com" {
		t.Fatalf("unexpected R2 endpoint: %s", cfg.R2Endpoint)
	}
	if cfg.MediaRetentionDays != 30 || cfg.SourceRetentionDays != 90 || cfg.DBRetentionDays != 180 {
		t.Fatalf("unexpected retention defaults: %+v", cfg)
	}
}
