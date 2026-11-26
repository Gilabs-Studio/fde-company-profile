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

func envIntOrDefault(key string, fallback int) int {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		return fallback
	}
	v, err := strconv.Atoi(raw)
	if err != nil || v <= 0 {
		return fallback
	}
	return v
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

	// Storage & Cloudflare R2
	StorageDriver       string
	StorageDir          string
	R2AccountID         string
	R2AccessKeyID       string
	R2SecretAccessKey   string
	R2BucketName        string
	R2Endpoint          string
	R2PublicBaseURL     string
	MediaRetentionDays  int
	SourceRetentionDays int
	DBRetentionDays     int
	CleanupIntervalMins int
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

	storageDriver := strings.ToLower(strings.TrimSpace(os.Getenv("STORAGE_DRIVER")))
	if storageDriver == "" {
		storageDriver = "local"
	}

	storageDir := strings.TrimSpace(os.Getenv("STORAGE_DIR"))
	if storageDir == "" {
		storageDir = "./data/storage"
	}

	r2AccountID := strings.TrimSpace(os.Getenv("CLOUDFLARE_R2_ACCOUNT_ID"))
	r2Endpoint := strings.TrimRight(strings.TrimSpace(os.Getenv("CLOUDFLARE_R2_ENDPOINT")), "/")
	if r2Endpoint == "" && r2AccountID != "" {
		r2Endpoint = fmt.Sprintf("https://%s.r2.cloudflarestorage.com", r2AccountID)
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

		StorageDriver:       storageDriver,
		StorageDir:          storageDir,
		R2AccountID:         r2AccountID,
		R2AccessKeyID:       strings.TrimSpace(os.Getenv("CLOUDFLARE_R2_ACCESS_KEY_ID")),
		R2SecretAccessKey:   strings.TrimSpace(os.Getenv("CLOUDFLARE_R2_SECRET_ACCESS_KEY")),
		R2BucketName:        strings.TrimSpace(os.Getenv("CLOUDFLARE_R2_BUCKET_NAME")),
		R2Endpoint:          r2Endpoint,
		R2PublicBaseURL:     strings.TrimRight(strings.TrimSpace(os.Getenv("CLOUDFLARE_R2_PUBLIC_BASE_URL")), "/"),
		MediaRetentionDays:  envIntOrDefault("ASSET_MEDIA_RETENTION_DAYS", 30),
		SourceRetentionDays: envIntOrDefault("ASSET_SOURCE_RETENTION_DAYS", 90),
		DBRetentionDays:     envIntOrDefault("ASSET_DB_RETENTION_DAYS", 180),
		CleanupIntervalMins: envIntOrDefault("ASSET_CLEANUP_INTERVAL_MINUTES", 60),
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
	if c.StorageDriver != "local" && c.StorageDriver != "r2" {
		return fmt.Errorf("invalid STORAGE_DRIVER '%s': must be local or r2", c.StorageDriver)
	}
	if c.StorageDriver == "r2" {
		if c.R2Endpoint == "" {
			return errors.New("CLOUDFLARE_R2_ACCOUNT_ID or CLOUDFLARE_R2_ENDPOINT is required when STORAGE_DRIVER=r2")
		}
		if c.R2AccessKeyID == "" || c.R2SecretAccessKey == "" || c.R2BucketName == "" {
			return errors.New("CLOUDFLARE_R2_ACCESS_KEY_ID, CLOUDFLARE_R2_SECRET_ACCESS_KEY, and CLOUDFLARE_R2_BUCKET_NAME are required when STORAGE_DRIVER=r2")
		}
	}
	return nil
}
