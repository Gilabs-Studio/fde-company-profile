package example_test

import (
	"context"
	"os"
	"testing"

	"gilabs.id/portal/api/internal/modules/example"
	"gilabs.id/portal/api/internal/platform/db"
	"gilabs.id/portal/api/internal/platform/migrator"
	"gorm.io/gorm"
)

func setupTestDB(t *testing.T) *gorm.DB {
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable"
	}

	gormDB, sqlDB, err := db.Connect(dbURL, db.DefaultOptions())
	if err != nil {
		t.Skipf("skipping example integration test, postgres unreachable: %v", err)
		return nil
	}

	// Run migration for example module
	mod := example.New()
	if err := migrator.RunModule(sqlDB, mod); err != nil {
		t.Fatalf("migration failed: %v", err)
	}

	return gormDB
}

func TestExampleModuleTenantIsolation(t *testing.T) {
	gormDB := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	repo := example.NewRepository(gormDB)
	svc := example.NewService(repo)

	orgA := "org_tenant_A"
	orgB := "org_tenant_B"

	// 1. Create item in org A
	itemA, err := svc.CreateItem(ctx, orgA, example.CreateItemInput{
		Name:        "Item Org A",
		Description: "Belonging strictly to Org A",
	})
	if err != nil {
		t.Fatalf("failed to create item in Org A: %v", err)
	}

	// 2. Org B attempts to retrieve itemA -> MUST return ErrNotFound (404, not 403)
	_, err = svc.GetItem(ctx, orgB, itemA.ID)
	if err != example.ErrNotFound {
		t.Errorf("expected ErrNotFound when Org B accesses Org A item, got: %v", err)
	}

	// 3. Org B attempts to update itemA -> MUST return ErrNotFound
	_, err = svc.UpdateItem(ctx, orgB, itemA.ID, example.UpdateItemInput{
		Name: "Hacked Item",
	})
	if err != example.ErrNotFound {
		t.Errorf("expected ErrNotFound when Org B tries to update Org A item, got: %v", err)
	}

	// 4. Org B attempts to delete itemA -> MUST return ErrNotFound
	err = svc.DeleteItem(ctx, orgB, itemA.ID)
	if err != example.ErrNotFound {
		t.Errorf("expected ErrNotFound when Org B tries to delete Org A item, got: %v", err)
	}

	// 5. Org A retrieves itemA -> MUST succeed
	foundItem, err := svc.GetItem(ctx, orgA, itemA.ID)
	if err != nil {
		t.Fatalf("Org A should retrieve its own item: %v", err)
	}
	if foundItem.Name != "Item Org A" {
		t.Errorf("expected name 'Item Org A', got: %s", foundItem.Name)
	}

	// Clean up
	_ = svc.DeleteItem(ctx, orgA, itemA.ID)
}
