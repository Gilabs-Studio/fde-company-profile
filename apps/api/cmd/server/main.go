package main

import (
	"context"
	"database/sql"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"time"

	"github.com/gin-gonic/gin"
	"gilabs.id/portal/api/internal/modules"
	"gilabs.id/portal/api/internal/platform/config"
	"gilabs.id/portal/api/internal/platform/db"
	"gilabs.id/portal/api/internal/platform/httpx"
	"gilabs.id/portal/api/internal/platform/logger"
	"gilabs.id/portal/api/internal/platform/migrator"
	"gorm.io/gorm"
)

const Version = "1.0.0"

func main() {
	if len(os.Args) < 2 {
		printUsage()
		os.Exit(1)
	}

	command := os.Args[1]
	args := os.Args[2:]

	switch command {
	case "serve":
		runServe(args)
	case "migrate":
		runMigrate(args)
	case "version":
		fmt.Printf("GiLabs Portal API version %s\n", Version)
	case "create-staff":
		runCreateStaff(args)
	default:
		fmt.Fprintf(os.Stderr, "Unknown command: %s\n", command)
		printUsage()
		os.Exit(1)
	}
}

func printUsage() {
	fmt.Println("Usage: server <command> [flags]")
	fmt.Println("Commands:")
	fmt.Println("  serve         Start the HTTP API server")
	fmt.Println("  migrate       Execute pending goose database migrations")
	fmt.Println("  version       Print application version")
	fmt.Println("  create-staff  Create initial staff account (skeleton)")
}

func runCreateStaff(args []string) {
	fmt.Println("create-staff skeleton: to be implemented in P2a")
}

func runMigrate(args []string) {
	cfg, err := config.Load(args)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Config error: %v\n", err)
		os.Exit(1)
	}

	l := logger.New(cfg.Env)
	l.Info("Starting database migrations...")

	_, sqlDB, err := db.Connect(cfg.DatabaseURL, db.DefaultOptions())
	if err != nil {
		l.Error("Failed to connect to database for migrations", slog.Any("error", err))
		os.Exit(1)
	}
	defer sqlDB.Close()

	if err := migrator.RunAll(sqlDB, modules.GetAll()); err != nil {
		l.Error("Migration execution failed", slog.Any("error", err))
		os.Exit(1)
	}

	l.Info("All migrations applied successfully")
}

func runServe(args []string) {
	cfg, err := config.Load(args)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Config error: %v\n", err)
		os.Exit(1)
	}

	l := logger.New(cfg.Env)
	l.Info("Starting GiLabs Portal API server",
		slog.Int("port", cfg.Port),
		slog.String("env", cfg.Env),
		slog.String("version", Version),
	)

	if cfg.Env == "production" {
		gin.SetMode(gin.ReleaseMode)
	} else {
		gin.SetMode(gin.DebugMode)
	}

	gormDB, sqlDB, err := db.Connect(cfg.DatabaseURL, db.DefaultOptions())
	if err != nil {
		l.Error("Database connection failed", slog.Any("error", err))
		os.Exit(1)
	}
	defer sqlDB.Close()

	router := setupRouter(l, gormDB, sqlDB)

	addr := fmt.Sprintf(":%d", cfg.Port)
	srv := &http.Server{
		Addr:         addr,
		Handler:      router,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		l.Error("Server failed", slog.Any("error", err))
		os.Exit(1)
	}
}

func setupRouter(l *slog.Logger, gormDB *gorm.DB, sqlDB *sql.DB) *gin.Engine {
	r := gin.New()

	// Global middlewares
	r.Use(httpx.RequestID())
	r.Use(httpx.Logger(l))
	r.Use(httpx.Recoverer(l))
	r.Use(httpx.SecurityHeaders())
	r.Use(httpx.RequireRequestedWith())

	// API v1 router group
	v1 := r.Group("/api/v1")
	{
		// Health endpoint
		v1.GET("/health", func(c *gin.Context) {
			httpx.Ok(c, gin.H{
				"status":    "ok",
				"timestamp": time.Now().UTC().Format(time.RFC3339),
			}, nil)
		})

		// Ready endpoint (checks DB connection)
		v1.GET("/ready", func(c *gin.Context) {
			ctx, cancel := context.WithTimeout(c.Request.Context(), 2*time.Second)
			defer cancel()

			if err := sqlDB.PingContext(ctx); err != nil {
				httpx.Error(c, http.StatusServiceUnavailable, httpx.ErrCodeInternal,
					"Database tidak siap.",
					"Database not ready.",
					nil,
				)
				return
			}

			httpx.Ok(c, gin.H{
				"status":   "ready",
				"database": "connected",
			}, nil)
		})

		// Register routes for all active modules
		for _, m := range modules.GetAll() {
			m.RegisterRoutes(v1, gormDB)
		}
	}

	return r
}
