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

func TestProductionDefaultsAndOverrides(t *testing.T) {
	t.Setenv("PORT", "8085")
	t.Setenv("DATABASE_URL", "postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable")
	t.Setenv("ENV", "production")
	t.Setenv("STORAGE_DRIVER", "local")

	cfg, err := config.Load(nil)
	if err != nil {
		t.Fatalf("expected valid default config: %v", err)
	}
	if cfg.DBMaxOpenConns != 40 || cfg.DBMaxIdleConns != 40 {
		t.Fatalf("expected DB pool 40/40 for 2-vCPU profile, got %d/%d", cfg.DBMaxOpenConns, cfg.DBMaxIdleConns)
	}
	if cfg.HTTPIdleTimeoutSec <= 60 {
		t.Fatalf("expected HTTPIdleTimeoutSec > 60 (Nginx keepalive), got %d", cfg.HTTPIdleTimeoutSec)
	}
	if cfg.AuthArgon2Parallelism != 2 || cfg.AuthHashMaxConcurrency != 2 {
		t.Fatalf("expected Argon2 parallelism/concurrency 2/2, got %d/%d", cfg.AuthArgon2Parallelism, cfg.AuthHashMaxConcurrency)
	}

	// Custom DB_MAX_OPEN_CONNS without explicit DB_MAX_IDLE_CONNS should clamp idle conns cleanly
	t.Setenv("DB_MAX_OPEN_CONNS", "15")
	t.Setenv("TRUSTED_PROXIES", "127.0.0.1, 10.0.0.1")
	cfg2, err := config.Load(nil)
	if err != nil {
		t.Fatalf("expected valid overridden config: %v", err)
	}
	if cfg2.DBMaxOpenConns != 15 || cfg2.DBMaxIdleConns != 15 {
		t.Fatalf("expected clamped DB pool 15/15, got %d/%d", cfg2.DBMaxOpenConns, cfg2.DBMaxIdleConns)
	}
	if len(cfg2.TrustedProxies) != 2 || cfg2.TrustedProxies[1] != "10.0.0.1" {
		t.Fatalf("unexpected TrustedProxies: %+v", cfg2.TrustedProxies)
	}

	// Explicit DB_MAX_IDLE_CONNS > DB_MAX_OPEN_CONNS should fail validation
	t.Setenv("DB_MAX_IDLE_CONNS", "50")
	if _, err := config.Load(nil); err == nil {
		t.Fatalf("expected validation error when DB_MAX_IDLE_CONNS > DB_MAX_OPEN_CONNS")
	}
}
