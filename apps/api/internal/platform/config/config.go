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
	candidates := []string{".env", "../.env", "../../.env"}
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
	Port        int
	DatabaseURL string
	Env         string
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

	cfg := &Config{
		Port:        port,
		DatabaseURL: dbURL,
		Env:         env,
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
	return nil
}
