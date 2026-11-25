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

	t.Run("xendit and resend env fields", func(t *testing.T) {
		t.Setenv("APP_BASE_URL", "https://app.gilabs.id/")
		t.Setenv("RESEND_API_KEY", "re_test_key")
		t.Setenv("RESEND_FROM_EMAIL", "GiLabs <noreply@gilabs.id>")
		t.Setenv("XENDIT_BILLING_RECURRING_SECRET_KEY", "xnd_test_secret")
		t.Setenv("XENDIT_BILLING_WEBHOOK_TOKEN", "xnd_webhook_tok")
		t.Setenv("XENDIT_BASE_URL", "https://api.xendit.co/")
		t.Setenv("XENDIT_CREDENTIAL_ENCRYPTION_KEY", "01234567890123456789012345678901")

		cfg, err := config.Load(nil)
		if err != nil {
			t.Fatalf("expected no error, got: %v", err)
		}
		if cfg.AppBaseURL != "https://app.gilabs.id" {
			t.Errorf("expected trimmed AppBaseURL, got %s", cfg.AppBaseURL)
		}
		if cfg.ResendAPIKey != "re_test_key" || cfg.ResendFromEmail != "GiLabs <noreply@gilabs.id>" {
			t.Errorf("unexpected Resend config: %+v", cfg)
		}
		if cfg.XenditSecretKey != "xnd_test_secret" || cfg.XenditWebhookToken != "xnd_webhook_tok" {
			t.Errorf("unexpected Xendit config: %+v", cfg)
		}
		if cfg.XenditBaseURL != "https://api.xendit.co" {
			t.Errorf("expected trimmed XenditBaseURL, got %s", cfg.XenditBaseURL)
		}
		if cfg.XenditCredentialEncryptionKey != "01234567890123456789012345678901" {
			t.Errorf("unexpected encryption key: %s", cfg.XenditCredentialEncryptionKey)
		}
	})
}
