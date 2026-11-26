package migrator_test

import (
	"context"
	"embed"
	"os"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"gilabs.id/portal/api/internal/platform/db"
	"gilabs.id/portal/api/internal/platform/migrator"
	"gilabs.id/portal/api/internal/platform/module"
	"gorm.io/gorm"
)

//go:embed testdata/dummy/*.sql
var dummyMigrationFS embed.FS

//go:embed testdata/broken/*.sql
var brokenMigrationFS embed.FS

type dummyModule struct{}

func (d *dummyModule) ID() string {
	return "dummy"
}

func (d *dummyModule) Migrations() (embed.FS, string) {
	return dummyMigrationFS, "testdata/dummy"
}

func (d *dummyModule) RegisterRoutes(rg *gin.RouterGroup, db *gorm.DB) {}

func (d *dummyModule) Permissions() []module.Permission {
	return nil
}

func (d *dummyModule) Seed(ctx context.Context, db *gorm.DB) error {
	return nil
}

func TestMigrationIdempotencyAndErrorRejection(t *testing.T) {
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable"
	}

	_, sqlDB, err := db.Connect(dbURL, db.DefaultOptions())
	if err != nil {
		t.Skipf("skipping migration test, postgres unreachable: %v", err)
		return
	}
	defer sqlDB.Close()

	mod := &dummyModule{}

	// 1. Run migration first time
	if err := migrator.RunModule(sqlDB, mod); err != nil {
		t.Fatalf("first migration failed: %v", err)
	}

	// 2. Run migration second time (idempotency: no effect, no error)
	if err := migrator.RunModule(sqlDB, mod); err != nil {
		t.Fatalf("second migration failed (must be idempotent): %v", err)
	}

	// 3. Broken migration must be rejected with a clear error
	err = migrator.RunCustomFS(sqlDB, "broken_test", brokenMigrationFS, "testdata/broken")
	if err == nil {
		t.Fatalf("expected broken migration to fail, but it succeeded")
	}

	if !strings.Contains(err.Error(), "syntax error") && !strings.Contains(err.Error(), "INVALID_SQL_SYNTAX") {
		t.Logf("broken migration error message: %v", err)
	}
}

func TestResetAllTablesInSchema(t *testing.T) {
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable"
	}

	_, sqlDB, err := db.Connect(dbURL, db.DefaultOptions())
	if err != nil {
		t.Skipf("skipping reset test, postgres unreachable: %v", err)
		return
	}
	defer sqlDB.Close()

	schema := "migrator_reset_test"
	if _, err := sqlDB.Exec(`DROP SCHEMA IF EXISTS ` + schema + ` CASCADE`); err != nil {
		t.Fatalf("drop schema prep failed: %v", err)
	}
	if _, err := sqlDB.Exec(`CREATE SCHEMA ` + schema); err != nil {
		t.Fatalf("create test schema failed: %v", err)
	}
	defer func() {
		_, _ = sqlDB.Exec(`DROP SCHEMA IF EXISTS ` + schema + ` CASCADE`)
	}()

	if _, err := sqlDB.Exec(`CREATE TABLE ` + schema + `.sample_items (id TEXT PRIMARY KEY)`); err != nil {
		t.Fatalf("create sample table failed: %v", err)
	}

	if err := migrator.ResetAllTablesInSchema(sqlDB, schema); err != nil {
		t.Fatalf("ResetAllTablesInSchema failed: %v", err)
	}

	var count int
	if err := sqlDB.QueryRow(`SELECT COUNT(*) FROM pg_tables WHERE schemaname = $1`, schema).Scan(&count); err != nil {
		t.Fatalf("count remaining tables failed: %v", err)
	}
	if count != 0 {
		t.Fatalf("expected 0 remaining tables in %s after reset, got %d", schema, count)
	}
}
