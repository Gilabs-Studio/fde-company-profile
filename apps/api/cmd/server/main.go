package main

import (
	"bufio"
	"context"
	"database/sql"
	"errors"
	"flag"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"sync"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"
	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/modules"
	"gilabs.id/portal/api/internal/platform/config"
	"gilabs.id/portal/api/internal/platform/db"
	"gilabs.id/portal/api/internal/platform/httpx"
	"gilabs.id/portal/api/internal/platform/logger"
	"gilabs.id/portal/api/internal/platform/migrator"
	"gilabs.id/portal/api/internal/platform/storage"
	"golang.org/x/sync/singleflight"
	"gorm.io/gorm"
	gormlogger "gorm.io/gorm/logger"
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
	fmt.Println("  create-staff  Create or update staff account (--email, --name)")
}

func runCreateStaff(args []string) {
	fs := flag.NewFlagSet("create-staff", flag.ContinueOnError)
	email := fs.String("email", "", "Staff email address (required)")
	name := fs.String("name", "", "Staff full name (required)")
	role := fs.String("role", core.StaffRoleAdmin, "Staff role (staff_admin or staff_engineer)")
	dbURL := fs.String("database-url", "", "PostgreSQL connection URL (optional)")

	if err := fs.Parse(args); err != nil {
		fmt.Fprintf(os.Stderr, "Flags error: %v\n", err)
		os.Exit(1)
	}

	if *email == "" || *name == "" {
		fmt.Fprintln(os.Stderr, "Error: both --email and --name flags are required")
		fs.Usage()
		os.Exit(1)
	}

	// Read password from stdin
	fmt.Print("Enter staff password (min 10 characters): ")
	reader := bufio.NewReader(os.Stdin)
	passBytes, _, err := reader.ReadLine()
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error reading password from stdin: %v\n", err)
		os.Exit(1)
	}
	password := strings.TrimSpace(string(passBytes))
	if len(password) < 10 {
		fmt.Fprintln(os.Stderr, "Error: password must be at least 10 characters")
		os.Exit(1)
	}

	cfg, err := config.Load(nil)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Config error: %v\n", err)
		os.Exit(1)
	}
	if *dbURL != "" {
		cfg.DatabaseURL = *dbURL
	}
	config.SetCurrent(cfg)

	l := logger.New(cfg.Env)
	gormDB, sqlDB, err := db.Connect(cfg.DatabaseURL, db.DefaultOptions())
	if err != nil {
		fmt.Fprintf(os.Stderr, "Database connection failed: %v\n", err)
		os.Exit(1)
	}
	defer sqlDB.Close()

	if err := core.Migrate(sqlDB); err != nil {
		fmt.Fprintf(os.Stderr, "Core migration failed: %v\n", err)
		os.Exit(1)
	}

	coreRepo := core.NewRepository(gormDB)
	coreAudit := core.NewAuditRecorder(gormDB, l)
	coreNumbering := core.NewNumberingService(gormDB)
	coreOrgs := core.NewOrgsService(gormDB)
	coreSvc := core.NewService(coreRepo, coreAudit, coreNumbering, coreOrgs, nil, nil)

	ctx := context.Background()
	user, err := coreSvc.CreateStaff(ctx, *email, *name, password, *role)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Failed to create staff: %v\n", err)
		os.Exit(1)
	}

	fmt.Printf("Staff user successfully created/updated: %s (%s, role: %s)\n", user.Name, user.Email, user.StaffRole)
}

func runMigrate(args []string) {
	cfg, err := config.Load(args)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Config error: %v\n", err)
		os.Exit(1)
	}
	config.SetCurrent(cfg)

	l := logger.New(cfg.Env)
	l.Info("Starting database migrations...")

	gormDB, sqlDB, err := db.Connect(cfg.DatabaseURL, db.DefaultOptions())
	if err != nil {
		l.Error("Failed to connect to database for migrations", slog.Any("error", err))
		os.Exit(1)
	}
	defer sqlDB.Close()

	if err := bootstrapDatabase(context.Background(), l, cfg, gormDB, sqlDB, nil); err != nil {
		l.Error("Database bootstrap failed", slog.Any("error", err))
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
	config.SetCurrent(cfg)

	core.ConfigurePasswordHasher(core.PasswordHasherConfig{
		MemoryKB:       cfg.AuthArgon2MemoryKB,
		Iterations:     cfg.AuthArgon2Iterations,
		Parallelism:    cfg.AuthArgon2Parallelism,
		MaxConcurrency: cfg.AuthHashMaxConcurrency,
		WaitTimeout:    time.Duration(cfg.AuthHashWaitTimeoutMs) * time.Millisecond,
	})
	core.DefaultEventHub().ConfigureLimits(cfg.SSEMaxConnsPerOrg, cfg.SSEMaxConnsTotal)
	core.SetSSEWriteTimeout(time.Duration(cfg.SSEWriteTimeoutSec) * time.Second)

	l := logger.New(cfg.Env)
	l.Info("Starting GiLabs Portal API server",
		slog.Int("port", cfg.Port),
		slog.String("env", cfg.Env),
		slog.String("version", Version),
		slog.Int("db_max_open", cfg.DBMaxOpenConns),
		slog.Int("db_max_idle", cfg.DBMaxIdleConns),
	)

	if cfg.Env == "production" {
		gin.SetMode(gin.ReleaseMode)
	} else {
		gin.SetMode(gin.DebugMode)
	}

	gormLogLevel := gormlogger.Warn
	if cfg.Env == "production" {
		gormLogLevel = gormlogger.Error
	}
	gormDB, sqlDB, err := db.Connect(cfg.DatabaseURL, db.Options{
		MaxOpenConns:    cfg.DBMaxOpenConns,
		MaxIdleConns:    cfg.DBMaxIdleConns,
		ConnMaxLifetime: time.Duration(cfg.DBConnMaxLifetimeSec) * time.Second,
		ConnMaxIdleTime: time.Duration(cfg.DBConnMaxIdleTimeSec) * time.Second,
		LogLevel:        gormLogLevel,
		SlowThreshold:   time.Duration(cfg.DBSlowThresholdMs) * time.Millisecond,
	})
	if err != nil {
		l.Error("Database connection failed", slog.Any("error", err))
		os.Exit(1)
	}
	defer sqlDB.Close()

	coreRepo := core.NewRepository(gormDB)
	coreAudit := core.NewAuditRecorder(gormDB, l)
	coreNumbering := core.NewNumberingService(gormDB)
	coreOrgs := core.NewOrgsService(gormDB)
	mailer := core.NewMailerFromEnv(l)
	notifier := core.NewNotifier(mailer, l)
	notifier.ConfigurePool(core.NotifierConfig{
		Workers:     cfg.NotifyWorkers,
		QueueSize:   cfg.NotifyQueueSize,
		SendTimeout: time.Duration(cfg.NotifySendTimeoutSec) * time.Second,
	})
	rateLimiter := core.NewBoundedRateLimiter(5, 15*time.Minute, 15*time.Minute, cfg.RateLimitMaxEntries)
	coreSvc := core.NewService(coreRepo, coreAudit, coreNumbering, coreOrgs, notifier, rateLimiter)
	coreSvc.ConfigureAuthCache(
		time.Duration(cfg.AuthSessionCacheTTLMs)*time.Millisecond,
		cfg.AuthSessionCacheMaxEntries,
	)
	core.SetDefaultNotifier(notifier)
	core.SetDefaultService(coreSvc)

	if err := bootstrapDatabase(context.Background(), l, cfg, gormDB, sqlDB, coreSvc); err != nil {
		l.Error("Database bootstrap failed", slog.Any("error", err))
		os.Exit(1)
	}

	store, err := storage.NewStorageFromConfig(cfg)
	if err != nil {
		l.Error("Storage initialization failed", slog.Any("error", err))
		os.Exit(1)
	}
	storage.SetDefaultStorage(store)

	assetSvc := core.NewAssetService(gormDB, store, core.AssetRetentionPolicy{
		MediaRetentionDays:  cfg.MediaRetentionDays,
		SourceRetentionDays: cfg.SourceRetentionDays,
		DBRetentionDays:     cfg.DBRetentionDays,
	}, l)

	sweeperCtx, cancelSweeper := context.WithCancel(context.Background())
	defer cancelSweeper()
	cleanupInterval := time.Duration(cfg.CleanupIntervalMins) * time.Minute
	if cleanupInterval <= 0 {
		cleanupInterval = 60 * time.Minute
	}
	assetSvc.StartSweeper(sweeperCtx, cleanupInterval)
	startAuthArtifactSweeper(sweeperCtx, l, coreSvc, cleanupInterval)

	var ipRateLimiter *httpx.IPRateLimiter
	if cfg.RateLimitEnabled {
		ipRateLimiter = httpx.NewIPRateLimiter(httpx.IPRateLimiterConfig{
			ReadRPS:       cfg.RateLimitReadRPS,
			ReadBurst:     cfg.RateLimitReadBurst,
			MutationRPS:   cfg.RateLimitMutationRPS,
			MutationBurst: cfg.RateLimitMutationBurst,
			MaxEntries:    cfg.RateLimitMaxEntries,
		})
	}
	idempotencyStore := httpx.NewIdempotencyStore(
		time.Duration(cfg.IdempotencyTTLSec)*time.Second,
		cfg.IdempotencyMaxEntries,
	)

	router := setupRouter(l, cfg, gormDB, sqlDB, coreSvc, assetSvc, ipRateLimiter, idempotencyStore)

	addr := fmt.Sprintf(":%d", cfg.Port)
	srv := &http.Server{
		Addr:              addr,
		Handler:           router,
		ReadHeaderTimeout: time.Duration(cfg.HTTPReadHeaderTimeoutSec) * time.Second,
		ReadTimeout:       time.Duration(cfg.HTTPReadTimeoutSec) * time.Second,
		WriteTimeout:      time.Duration(cfg.HTTPWriteTimeoutSec) * time.Second,
		IdleTimeout:       time.Duration(cfg.HTTPIdleTimeoutSec) * time.Second,
		MaxHeaderBytes:    cfg.HTTPMaxHeaderBytes,
	}

	sigCtx, stopSig := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stopSig()

	errCh := make(chan error, 1)
	go func() {
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			errCh <- err
		}
		close(errCh)
	}()

	select {
	case err, ok := <-errCh:
		if ok && err != nil {
			l.Error("Server failed", slog.Any("error", err))
			os.Exit(1)
		}
	case <-sigCtx.Done():
		l.Info("Shutdown signal received, draining active connections...")
		shutdownTimeout := time.Duration(cfg.HTTPShutdownTimeoutSec) * time.Second
		if shutdownTimeout <= 0 {
			shutdownTimeout = 30 * time.Second
		}
		shutdownCtx, cancelShutdown := context.WithTimeout(context.Background(), shutdownTimeout)
		defer cancelShutdown()

		core.DefaultEventHub().Shutdown()
		if err := srv.Shutdown(shutdownCtx); err != nil {
			l.Warn("HTTP server shutdown did not complete cleanly", slog.Any("error", err))
		}
		cancelSweeper()
		rateLimiter.Stop()
		if ipRateLimiter != nil {
			ipRateLimiter.Stop()
		}
		if idempotencyStore != nil {
			idempotencyStore.Stop()
		}
		notifier.Shutdown(shutdownCtx)
		_ = sqlDB.Close()
		l.Info("Graceful shutdown complete")
	}
}

func startAuthArtifactSweeper(ctx context.Context, l *slog.Logger, coreSvc *core.Service, interval time.Duration) {
	if coreSvc == nil {
		return
	}
	go func() {
		ticker := time.NewTicker(interval)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				purgeCtx, cancel := context.WithTimeout(ctx, 30*time.Second)
				deleted, err := coreSvc.PurgeExpiredAuthArtifacts(purgeCtx)
				cancel()
				if err != nil {
					l.Warn("Failed to purge expired auth artifacts", slog.Any("error", err))
				} else if deleted > 0 {
					l.Info("Purged expired auth artifacts", slog.Int64("deleted", deleted))
				}
			}
		}
	}()
}

func setupRouter(
	l *slog.Logger,
	cfg *config.Config,
	gormDB *gorm.DB,
	sqlDB *sql.DB,
	coreSvc *core.Service,
	assetSvc *core.AssetService,
	ipRateLimiter *httpx.IPRateLimiter,
	idempotencyStore *httpx.IdempotencyStore,
) *gin.Engine {
	r := gin.New()
	if cfg != nil && len(cfg.TrustedProxies) > 0 {
		if err := r.SetTrustedProxies(cfg.TrustedProxies); err != nil {
			l.Warn("Failed to configure trusted proxies", slog.Any("error", err))
		}
	} else {
		_ = r.SetTrustedProxies(nil)
	}

	var maxBody int64 = 12 * 1024 * 1024
	if cfg != nil && cfg.HTTPMaxBodyBytes > 0 {
		maxBody = cfg.HTTPMaxBodyBytes
	}

	// Global middlewares
	r.Use(httpx.RequestID())
	r.Use(httpx.Logger(l))
	r.Use(httpx.Recoverer(l))
	r.Use(httpx.SecurityHeaders())
	r.Use(httpx.MaxBodyBytes(maxBody))
	if ipRateLimiter != nil {
		r.Use(ipRateLimiter.Middleware())
	}
	r.Use(httpx.RequireRequestedWith())
	if idempotencyStore != nil {
		r.Use(idempotencyStore.Middleware())
	}

	// API v1 router group
	v1 := r.Group("/api/v1")
	{
		// Health endpoint (GET & HEAD)
		healthHandler := func(c *gin.Context) {
			httpx.Ok(c, gin.H{
				"status":    "ok",
				"timestamp": time.Now().UTC().Format(time.RFC3339),
			}, nil)
		}
		v1.GET("/health", healthHandler)
		v1.HEAD("/health", healthHandler)

		// Ready endpoint (coalesced & briefly cached DB ping, GET & HEAD)
		var (
			readyGroup   singleflight.Group
			readyMu      sync.Mutex
			readyChecked time.Time
			readyErr     error
		)
		readyHandler := func(c *gin.Context) {
			readyMu.Lock()
			if !readyChecked.IsZero() && time.Since(readyChecked) < time.Second {
				cachedErr := readyErr
				readyMu.Unlock()
				if cachedErr != nil {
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
				return
			}
			readyMu.Unlock()

			_, err, _ := readyGroup.Do("db-ping", func() (any, error) {
				ctx, cancel := context.WithTimeout(context.WithoutCancel(c.Request.Context()), 2*time.Second)
				defer cancel()
				pErr := sqlDB.PingContext(ctx)
				readyMu.Lock()
				readyChecked = time.Now()
				readyErr = pErr
				readyMu.Unlock()
				return nil, pErr
			})
			if err != nil {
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
		}
		v1.GET("/ready", readyHandler)
		v1.HEAD("/ready", readyHandler)

		// Register core API routes
		core.RegisterRoutes(v1, coreSvc)
		core.RegisterAssetRoutes(v1, coreSvc, assetSvc)

		// Register routes for all active modules
		for _, m := range modules.GetAll() {
			m.RegisterRoutes(v1, gormDB)
		}
	}

	return r
}

func bootstrapDatabase(
	ctx context.Context,
	l *slog.Logger,
	cfg *config.Config,
	gormDB *gorm.DB,
	sqlDB *sql.DB,
	coreSvc *core.Service,
) error {
	if cfg.DBResetAndReseed {
		l.Warn("DB_RESET_AND_RESEED=true detected: dropping all public tables before migrating and reseeding")
		if err := migrator.ResetAllTables(sqlDB); err != nil {
			return fmt.Errorf("resetting public tables: %w", err)
		}
	}

	if err := core.Migrate(sqlDB); err != nil {
		return fmt.Errorf("core migrations: %w", err)
	}
	l.Info("Core migrations applied successfully")

	allModules := modules.GetAll()
	if err := migrator.RunAll(sqlDB, allModules); err != nil {
		return fmt.Errorf("module migrations: %w", err)
	}

	for _, m := range allModules {
		if err := m.Seed(ctx, gormDB); err != nil {
			return fmt.Errorf("seeding module '%s': %w", m.ID(), err)
		}
	}

	if cfg.Env == "development" && coreSvc != nil {
		syncDevUsers(ctx, l, coreSvc)
	}
	return nil
}

func syncDevUsers(ctx context.Context, l *slog.Logger, coreSvc *core.Service) {
	seeds := []core.DevUserSeed{
		{
			Email:    os.Getenv("DEV_STAFF_ADMIN_EMAIL"),
			Name:     "Dev Staff Admin",
			Password: os.Getenv("DEV_STAFF_ADMIN_PASSWORD"),
			Role:     core.StaffRoleAdmin,
		},
		{
			Email:    os.Getenv("DEV_STAFF_ENGINEER_EMAIL"),
			Name:     "Dev Staff Engineer",
			Password: os.Getenv("DEV_STAFF_ENGINEER_PASSWORD"),
			Role:     core.StaffRoleEngineer,
		},
		{
			Email:    os.Getenv("DEV_CLIENT_OWNER_EMAIL"),
			Name:     "Dev Client Owner",
			Password: os.Getenv("DEV_CLIENT_OWNER_PASSWORD"),
			Role:     core.RoleClientOwner,
		},
		{
			Email:    os.Getenv("DEV_CLIENT_MEMBER_EMAIL"),
			Name:     "Dev Client Member",
			Password: os.Getenv("DEV_CLIENT_MEMBER_PASSWORD"),
			Role:     core.RoleClientMember,
		},
	}

	for _, seed := range seeds {
		if strings.TrimSpace(seed.Email) == "" || seed.Password == "" {
			continue
		}
		user, err := coreSvc.SyncDevUser(ctx, seed)
		if err != nil {
			l.Warn("Failed to sync dev user",
				slog.String("email", seed.Email),
				slog.String("role", seed.Role),
				slog.Any("error", err),
			)
			continue
		}
		if user != nil {
			l.Info("Synced dev user",
				slog.String("email", user.Email),
				slog.String("role", seed.Role),
			)
		}
	}
}
