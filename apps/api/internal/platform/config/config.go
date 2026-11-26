package config

import (
	"bufio"
	"errors"
	"flag"
	"fmt"
	"net/url"
	"os"
	"strconv"
	"strings"
)

// loadDotEnv loads key-value pairs from .env if present.
func loadDotEnv() {
	candidates := []string{".env", "apps/api/.env", "../.env", "../../.env"}
	for _, p := range candidates {
		f, err := os.Open(p)
		if err != nil {
			continue
		}
		defer f.Close()

		scanner := bufio.NewScanner(f)
		for scanner.Scan() {
			line := strings.TrimSpace(scanner.Text())
			if line == "" || strings.HasPrefix(line, "#") {
				continue
			}
			parts := strings.SplitN(line, "=", 2)
			if len(parts) == 2 {
				k := strings.TrimSpace(parts[0])
				v := strings.TrimSpace(parts[1])
				v = strings.Trim(v, `"'`)
				if os.Getenv(k) == "" {
					_ = os.Setenv(k, v)
				}
			}
		}
		break
	}
}

// Config represents runtime application configuration.
type Config struct {
	Port                          int
	DatabaseURL                   string
	Env                           string
	DBResetAndReseed              bool
	AppBaseURL                    string
	ResendAPIKey                  string
	ResendFromEmail               string
	XenditSecretKey               string
	XenditWebhookToken            string
	XenditBaseURL                 string
	XenditCredentialEncryptionKey string
}

// Load parses configuration from environment variables and CLI flags.
// CLI flags take precedence over environment variables.
func Load(args []string) (*Config, error) {
	loadDotEnv()
	fs := flag.NewFlagSet("server", flag.ContinueOnError)

	defaultPort := 8085
	if envPort := os.Getenv("PORT"); envPort != "" {
		if p, err := strconv.Atoi(envPort); err == nil {
			defaultPort = p
		}
	}

	defaultDB := os.Getenv("DATABASE_URL")
	if defaultDB == "" {
		defaultDB = "postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable"
	}

	defaultEnv := os.Getenv("ENV")
	if defaultEnv == "" {
		defaultEnv = "development"
	}

	var port int
	var dbURL string
	var env string

	fs.IntVar(&port, "port", defaultPort, "HTTP server listening port")
	fs.StringVar(&dbURL, "database-url", defaultDB, "PostgreSQL connection URL")
	fs.StringVar(&env, "env", defaultEnv, "Environment mode (development, production, test)")

	if err := fs.Parse(args); err != nil {
		return nil, fmt.Errorf("parsing flags: %w", err)
	}

	appBaseURL := strings.TrimRight(strings.TrimSpace(os.Getenv("APP_BASE_URL")), "/")
	if appBaseURL == "" {
		appBaseURL = "http://localhost:3000"
	}

	resendFromEmail := strings.TrimSpace(os.Getenv("RESEND_FROM_EMAIL"))
	if resendFromEmail == "" {
		resendFromEmail = "GiLabs Portal <noreply@gilabs.id>"
	}

	xenditBaseURL := strings.TrimRight(strings.TrimSpace(os.Getenv("XENDIT_BASE_URL")), "/")
	if xenditBaseURL == "" {
		xenditBaseURL = "https://api.xendit.co"
	}

	dbResetAndReseed := false
	if rawReset := strings.TrimSpace(os.Getenv("DB_RESET_AND_RESEED")); rawReset != "" {
		if parsedReset, err := strconv.ParseBool(rawReset); err == nil {
			dbResetAndReseed = parsedReset
		}
	}

	cfg := &Config{
		Port:                          port,
		DatabaseURL:                   dbURL,
		Env:                           env,
		DBResetAndReseed:              dbResetAndReseed,
		AppBaseURL:                    appBaseURL,
		ResendAPIKey:                  strings.TrimSpace(os.Getenv("RESEND_API_KEY")),
		ResendFromEmail:               resendFromEmail,
		XenditSecretKey:               strings.TrimSpace(os.Getenv("XENDIT_BILLING_RECURRING_SECRET_KEY")),
		XenditWebhookToken:            strings.TrimSpace(os.Getenv("XENDIT_BILLING_WEBHOOK_TOKEN")),
		XenditBaseURL:                 xenditBaseURL,
		XenditCredentialEncryptionKey: strings.TrimSpace(os.Getenv("XENDIT_CREDENTIAL_ENCRYPTION_KEY")),
	}

	if err := cfg.Validate(); err != nil {
		return nil, fmt.Errorf("validating config: %w", err)
	}

	return cfg, nil
}

// Validate checks whether the configuration is structurally sound.
func (c *Config) Validate() error {
	if c.Port < 1 || c.Port > 65535 {
		return fmt.Errorf("invalid port %d: must be between 1 and 65535", c.Port)
	}
	if c.DatabaseURL == "" {
		return errors.New("database URL cannot be empty")
	}
	parsed, err := url.Parse(c.DatabaseURL)
	if err != nil || (parsed.Scheme != "postgres" && parsed.Scheme != "postgresql") {
		return fmt.Errorf("invalid database URL scheme, expected postgres or postgresql: %w", err)
	}
	if c.Env != "development" && c.Env != "production" && c.Env != "test" {
		return fmt.Errorf("invalid environment '%s': must be development, production, or test", c.Env)
	}
	if c.DBResetAndReseed && c.Env == "production" {
		return errors.New("DB_RESET_AND_RESEED cannot be enabled when ENV=production")
	}
	return nil
}
