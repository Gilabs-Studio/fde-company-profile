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
	"sync"
)

var (
	currentMu  sync.RWMutex
	currentCfg *Config
)

// SetCurrent registers the active runtime Config for platform/module readers.
func SetCurrent(cfg *Config) {
	currentMu.Lock()
	defer currentMu.Unlock()
	currentCfg = cfg
}

// Current returns the active runtime Config, or nil if Load/SetCurrent has not been called.
func Current() *Config {
	currentMu.RLock()
	defer currentMu.RUnlock()
	return currentCfg
}

// loadDotEnv loads key-value pairs from .env if present.
func loadDotEnv() {
	candidates := []string{".env", "apps/api/.env", "../.env", "../../.env"}
	for _, p := range candidates {
		f, err := os.Open(p)
		if err != nil {
			continue
		}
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
		_ = f.Close()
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

func envInt64OrDefault(key string, fallback int64) int64 {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		return fallback
	}
	v, err := strconv.ParseInt(raw, 10, 64)
	if err != nil || v <= 0 {
		return fallback
	}
	return v
}

func envFloat64OrDefault(key string, fallback float64) float64 {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		return fallback
	}
	v, err := strconv.ParseFloat(raw, 64)
	if err != nil || v <= 0 {
		return fallback
	}
	return v
}

func envBoolOrDefault(key string, fallback bool) bool {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		return fallback
	}
	v, err := strconv.ParseBool(raw)
	if err != nil {
		return fallback
	}
	return v
}

func envCSVOrDefault(key string, fallback []string) []string {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		out := make([]string, len(fallback))
		copy(out, fallback)
		return out
	}
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		if trimmed := strings.TrimSpace(p); trimmed != "" {
			out = append(out, trimmed)
		}
	}
	if len(out) == 0 {
		out = make([]string, len(fallback))
		copy(out, fallback)
	}
	return out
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

	// HTTP Server & Reverse Proxy
	TrustedProxies           []string
	HTTPReadHeaderTimeoutSec int
	HTTPReadTimeoutSec       int
	HTTPWriteTimeoutSec      int
	HTTPIdleTimeoutSec       int
	HTTPShutdownTimeoutSec   int
	HTTPMaxHeaderBytes       int
	HTTPMaxBodyBytes         int64

	// Database Pool (sized for 2 vCPU / 7.7 GiB RAM)
	DBMaxOpenConns       int
	DBMaxIdleConns       int
	DBConnMaxLifetimeSec int
	DBConnMaxIdleTimeSec int
	DBSlowThresholdMs    int

	// Auth, Caching & Concurrency
	AuthArgon2MemoryKB         uint32
	AuthArgon2Iterations       uint32
	AuthArgon2Parallelism      uint8
	AuthHashMaxConcurrency     int
	AuthHashWaitTimeoutMs      int
	AuthSessionCacheTTLMs      int
	AuthSessionCacheMaxEntries int
	CatalogCacheTTLSec         int

	// Background Workers & SSE
	NotifyWorkers        int
	NotifyQueueSize      int
	NotifySendTimeoutSec int
	SSEMaxConnsPerOrg    int
	SSEMaxConnsTotal     int
	SSEWriteTimeoutSec   int

	// Rate Limiting, Idempotency & External Resilience
	RateLimitEnabled            bool
	RateLimitReadRPS            float64
	RateLimitReadBurst          int
	RateLimitMutationRPS        float64
	RateLimitMutationBurst      int
	RateLimitMaxEntries         int
	IdempotencyTTLSec           int
	IdempotencyMaxEntries       int
	XenditSyncCooldownSec       int
	XenditHTTPTimeoutSec        int
	CircuitBreakerFailThreshold int
	CircuitBreakerOpenSec       int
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

	dbResetAndReseed := envBoolOrDefault("DB_RESET_AND_RESEED", false)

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

	dbMaxOpen := envIntOrDefault("DB_MAX_OPEN_CONNS", 40)
	dbMaxIdle := envIntOrDefault("DB_MAX_IDLE_CONNS", dbMaxOpen)
	if strings.TrimSpace(os.Getenv("DB_MAX_IDLE_CONNS")) == "" && dbMaxIdle > dbMaxOpen {
		dbMaxIdle = dbMaxOpen
	}

	argon2Mem := uint32(envIntOrDefault("AUTH_ARGON2_MEMORY_KB", 65536))
	argon2Iter := uint32(envIntOrDefault("AUTH_ARGON2_ITERATIONS", 1))
	argon2ParRaw := envIntOrDefault("AUTH_ARGON2_PARALLELISM", 2)
	if argon2ParRaw > 255 {
		argon2ParRaw = 255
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

		TrustedProxies:           envCSVOrDefault("TRUSTED_PROXIES", []string{"127.0.0.1", "::1"}),
		HTTPReadHeaderTimeoutSec: envIntOrDefault("HTTP_READ_HEADER_TIMEOUT_SEC", 5),
		HTTPReadTimeoutSec:       envIntOrDefault("HTTP_READ_TIMEOUT_SEC", 30),
		HTTPWriteTimeoutSec:      envIntOrDefault("HTTP_WRITE_TIMEOUT_SEC", 60),
		HTTPIdleTimeoutSec:       envIntOrDefault("HTTP_IDLE_TIMEOUT_SEC", 75),
		HTTPShutdownTimeoutSec:   envIntOrDefault("HTTP_SHUTDOWN_TIMEOUT_SEC", 20),
		HTTPMaxHeaderBytes:       envIntOrDefault("HTTP_MAX_HEADER_BYTES", 1048576),
		HTTPMaxBodyBytes:         envInt64OrDefault("HTTP_MAX_BODY_BYTES", 12582912),

		DBMaxOpenConns:       dbMaxOpen,
		DBMaxIdleConns:       dbMaxIdle,
		DBConnMaxLifetimeSec: envIntOrDefault("DB_CONN_MAX_LIFETIME_SEC", 1800),
		DBConnMaxIdleTimeSec: envIntOrDefault("DB_CONN_MAX_IDLE_TIME_SEC", 600),
		DBSlowThresholdMs:    envIntOrDefault("DB_SLOW_THRESHOLD_MS", 250),

		AuthArgon2MemoryKB:         argon2Mem,
		AuthArgon2Iterations:       argon2Iter,
		AuthArgon2Parallelism:      uint8(argon2ParRaw),
		AuthHashMaxConcurrency:     envIntOrDefault("AUTH_HASH_MAX_CONCURRENCY", 2),
		AuthHashWaitTimeoutMs:      envIntOrDefault("AUTH_HASH_WAIT_TIMEOUT_MS", 5000),
		AuthSessionCacheTTLMs:      envIntOrDefault("AUTH_SESSION_CACHE_TTL_MS", 5000),
		AuthSessionCacheMaxEntries: envIntOrDefault("AUTH_SESSION_CACHE_MAX_ENTRIES", 4096),
		CatalogCacheTTLSec:         envIntOrDefault("CATALOG_CACHE_TTL_SEC", 60),

		NotifyWorkers:        envIntOrDefault("NOTIFY_WORKERS", 2),
		NotifyQueueSize:      envIntOrDefault("NOTIFY_QUEUE_SIZE", 256),
		NotifySendTimeoutSec: envIntOrDefault("NOTIFY_SEND_TIMEOUT_SEC", 15),
		SSEMaxConnsPerOrg:    envIntOrDefault("SSE_MAX_CONNS_PER_ORG", 32),
		SSEMaxConnsTotal:     envIntOrDefault("SSE_MAX_CONNS_TOTAL", 300),
		SSEWriteTimeoutSec:   envIntOrDefault("SSE_WRITE_TIMEOUT_SEC", 10),

		RateLimitEnabled:            envBoolOrDefault("RATE_LIMIT_ENABLED", true),
		RateLimitReadRPS:            envFloat64OrDefault("RATE_LIMIT_READ_RPS", 600),
		RateLimitReadBurst:          envIntOrDefault("RATE_LIMIT_READ_BURST", 1200),
		RateLimitMutationRPS:        envFloat64OrDefault("RATE_LIMIT_MUTATION_RPS", 25),
		RateLimitMutationBurst:      envIntOrDefault("RATE_LIMIT_MUTATION_BURST", 50),
		RateLimitMaxEntries:         envIntOrDefault("RATE_LIMIT_MAX_ENTRIES", 20000),
		IdempotencyTTLSec:           envIntOrDefault("IDEMPOTENCY_TTL_SEC", 300),
		IdempotencyMaxEntries:       envIntOrDefault("IDEMPOTENCY_MAX_ENTRIES", 4096),
		XenditSyncCooldownSec:       envIntOrDefault("XENDIT_SYNC_COOLDOWN_SEC", 15),
		XenditHTTPTimeoutSec:        envIntOrDefault("XENDIT_HTTP_TIMEOUT_SEC", 10),
		CircuitBreakerFailThreshold: envIntOrDefault("CIRCUIT_BREAKER_FAIL_THRESHOLD", 5),
		CircuitBreakerOpenSec:       envIntOrDefault("CIRCUIT_BREAKER_OPEN_SEC", 30),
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
	if c.DBMaxOpenConns < 1 {
		return errors.New("DB_MAX_OPEN_CONNS must be at least 1")
	}
	if c.DBMaxIdleConns < 1 || c.DBMaxIdleConns > c.DBMaxOpenConns {
		return fmt.Errorf("DB_MAX_IDLE_CONNS (%d) must be between 1 and DB_MAX_OPEN_CONNS (%d)", c.DBMaxIdleConns, c.DBMaxOpenConns)
	}
	if c.AuthArgon2Parallelism < 1 || c.AuthHashMaxConcurrency < 1 {
		return errors.New("AUTH_ARGON2_PARALLELISM and AUTH_HASH_MAX_CONCURRENCY must be at least 1")
	}
	if c.NotifyWorkers < 1 || c.NotifyQueueSize < 1 {
		return errors.New("NOTIFY_WORKERS and NOTIFY_QUEUE_SIZE must be at least 1")
	}
	if c.SSEMaxConnsPerOrg < 1 || c.SSEMaxConnsTotal < 1 {
		return errors.New("SSE_MAX_CONNS_PER_ORG and SSE_MAX_CONNS_TOTAL must be at least 1")
	}
	if c.RateLimitReadRPS <= 0 || c.RateLimitMutationRPS <= 0 {
		return errors.New("RATE_LIMIT_READ_RPS and RATE_LIMIT_MUTATION_RPS must be positive")
	}
	return nil
}
