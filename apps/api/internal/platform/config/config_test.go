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
