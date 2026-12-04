package db

import (
	"context"
	"database/sql"
	"fmt"
	"io"
	"log"
	"os"
	"time"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	gormlogger "gorm.io/gorm/logger"
)

// Options holds pool and connection parameters.
type Options struct {
	MaxOpenConns    int
	MaxIdleConns    int
	ConnMaxLifetime time.Duration
	ConnMaxIdleTime time.Duration
	LogLevel        gormlogger.LogLevel
	SlowThreshold   time.Duration
}

// DefaultOptions returns conservative, safe defaults sized for 2 vCPU / 7.7 GiB RAM.
func DefaultOptions() Options {
	return Options{
		MaxOpenConns:    40,
		MaxIdleConns:    40,
		ConnMaxLifetime: 30 * time.Minute,
		ConnMaxIdleTime: 10 * time.Minute,
		LogLevel:        gormlogger.Warn,
		SlowThreshold:   250 * time.Millisecond,
	}
}

// Connect creates a new GORM DB instance connected to PostgreSQL with configured pool.
func Connect(databaseURL string, opts Options) (*gorm.DB, *sql.DB, error) {
	if opts.MaxOpenConns < 1 {
		opts.MaxOpenConns = 40
	}
	if opts.MaxIdleConns < 1 {
		opts.MaxIdleConns = opts.MaxOpenConns
	}
	if opts.SlowThreshold <= 0 {
		opts.SlowThreshold = 250 * time.Millisecond
	}

	var logWriter io.Writer = os.Stdout
	if opts.LogLevel == gormlogger.Silent {
		logWriter = io.Discard
	}
	newLogger := gormlogger.New(
		log.New(logWriter, "\r\n", log.LstdFlags),
		gormlogger.Config{
			SlowThreshold:             opts.SlowThreshold,
			LogLevel:                  opts.LogLevel,
			IgnoreRecordNotFoundError: true,
			Colorful:                  false,
		},
	)

	gormDB, err := gorm.Open(postgres.Open(databaseURL), &gorm.Config{
		Logger:      newLogger,
		PrepareStmt: true,
	})
	if err != nil {
		return nil, nil, fmt.Errorf("opening gorm database: %w", err)
	}

	sqlDB, err := gormDB.DB()
	if err != nil {
		return nil, nil, fmt.Errorf("getting underlying sql.DB: %w", err)
	}

	sqlDB.SetMaxOpenConns(opts.MaxOpenConns)
	sqlDB.SetMaxIdleConns(opts.MaxIdleConns)
	sqlDB.SetConnMaxLifetime(opts.ConnMaxLifetime)
	sqlDB.SetConnMaxIdleTime(opts.ConnMaxIdleTime)

	// Quick ping with timeout
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	if err := sqlDB.PingContext(ctx); err != nil {
		_ = sqlDB.Close()
		return nil, nil, fmt.Errorf("pinging postgresql: %w", err)
	}

	return gormDB, sqlDB, nil
}
