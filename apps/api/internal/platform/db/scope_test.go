package db_test

import (
	"os"
	"testing"

	"gilabs.id/portal/api/internal/platform/db"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

type DummyModel struct {
	ID    string
	OrgID string
	Name  string
}

func TestTenantScope(t *testing.T) {
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable"
	}

	gdb, err := gorm.Open(postgres.Open(dbURL), &gorm.Config{
		DryRun: true,
	})
	if err != nil {
		t.Skipf("skipping db test, postgres not reachable: %v", err)
		return
	}

	stmt := gdb.Model(&DummyModel{}).Scopes(db.TenantScope("org_test_123")).Find(&[]DummyModel{}).Statement

	foundOrg := false
	for _, v := range stmt.Vars {
		if v == "org_test_123" {
			foundOrg = true
			break
		}
	}

	if !foundOrg {
		t.Errorf("expected org_test_123 in query vars for sql: %s", stmt.SQL.String())
	}
}
