package config_test

import (
	"testing"

	"gilabs.id/portal/api/internal/platform/config"
)

func TestConfigLoad(t *testing.T) {
	t.Run("valid custom flags", func(t *testing.T) {
		args := []string{"--port=9090", "--database-url=postgres://user:pass@localhost:5432/testdb", "--env=test"}
		cfg, err := config.Load(args)
		if err != nil {
			t.Fatalf("expected no error, got: %v", err)
		}
		if cfg.Port != 9090 {
			t.Errorf("expected port 9090, got: %d", cfg.Port)
		}
		if cfg.Env != "test" {
			t.Errorf("expected env test, got: %s", cfg.Env)
		}
	})

	t.Run("invalid port", func(t *testing.T) {
		args := []string{"--port=70000"}
		_, err := config.Load(args)
		if err == nil {
			t.Fatalf("expected error for port > 65535, got nil")
		}
	})

	t.Run("invalid env", func(t *testing.T) {
		args := []string{"--env=invalid_env"}
		_, err := config.Load(args)
		if err == nil {
			t.Fatalf("expected error for invalid env, got nil")
		}
	})

	t.Run("invalid database url", func(t *testing.T) {
		args := []string{"--database-url=http://not-postgres"}
		_, err := config.Load(args)
		if err == nil {
			t.Fatalf("expected error for non-postgres url, got nil")
		}
	})
}
