package core_test

import (
	"context"
	"errors"
	"fmt"
	"sync"
	"testing"
	"time"

	"gilabs.id/portal/api/internal/core"
	"github.com/google/uuid"
)

func TestConcurrentLastOwnerDemotion_PreventedByForUpdate(t *testing.T) {
	gormDB, svc := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	inviter, err := svc.CreateStaff(ctx, fmt.Sprintf("conc_inv_%s@example.com", uuid.NewString()[:8]), "Inviter Staff", "ValidPass12345", core.StaffRoleAdmin)
	if err != nil {
		t.Fatalf("create staff: %v", err)
	}

	org, err := svc.CreateOrg(ctx, inviter.ID, "Concurrent Owners Org", fmt.Sprintf("conc-owners-%s", uuid.NewString()[:6]), 2, "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("create org: %v", err)
	}

	repo := core.NewRepository(gormDB)
	uA := core.User{ID: uuid.NewString(), Email: fmt.Sprintf("owner_a_%s@example.com", uuid.NewString()[:8]), Name: "Owner A", PasswordHash: "dummy"}
	uB := core.User{ID: uuid.NewString(), Email: fmt.Sprintf("owner_b_%s@example.com", uuid.NewString()[:8]), Name: "Owner B", PasswordHash: "dummy"}
	if err := repo.CreateUser(ctx, nil, &uA); err != nil {
		t.Fatalf("create user A: %v", err)
	}
	if err := repo.CreateUser(ctx, nil, &uB); err != nil {
		t.Fatalf("create user B: %v", err)
	}

	mA := core.Membership{ID: uuid.NewString(), UserID: uA.ID, OrgID: org.ID, Role: core.RoleClientOwner}
	mB := core.Membership{ID: uuid.NewString(), UserID: uB.ID, OrgID: org.ID, Role: core.RoleClientOwner}
	if err := repo.CreateMembership(ctx, nil, &mA); err != nil {
		t.Fatalf("create membership A: %v", err)
	}
	if err := repo.CreateMembership(ctx, nil, &mB); err != nil {
		t.Fatalf("create membership B: %v", err)
	}

	start := make(chan struct{})
	var wg sync.WaitGroup
	errs := make([]error, 2)

	wg.Add(2)
	go func() {
		defer wg.Done()
		<-start
		errs[0] = svc.UpdateMemberRole(ctx, org.ID, uA.ID, mB.ID, core.RoleClientMember, "127.0.0.1", "go-test")
	}()
	go func() {
		defer wg.Done()
		<-start
		errs[1] = svc.UpdateMemberRole(ctx, org.ID, uB.ID, mA.ID, core.RoleClientMember, "127.0.0.1", "go-test")
	}()
	close(start)
	wg.Wait()

	var okCount, lastOwnerCount int
	for _, e := range errs {
		if e == nil {
			okCount++
		} else if errors.Is(e, core.ErrLastOwnerCannotBeDemoted) {
			lastOwnerCount++
		} else {
			t.Fatalf("unexpected demotion error: %v", e)
		}
	}
	if okCount != 1 || lastOwnerCount != 1 {
		t.Fatalf("write-skew check failed: expected 1 success and 1 ErrLastOwnerCannotBeDemoted, got ok=%d lastOwner=%d (errs=%v)", okCount, lastOwnerCount, errs)
	}

	var ownerCount int64
	if err := gormDB.Model(&core.Membership{}).Where("org_id = ? AND role = ?", org.ID, core.RoleClientOwner).Count(&ownerCount).Error; err != nil {
		t.Fatalf("count org owners failed: %v", err)
	}
	if ownerCount != 1 {
		t.Fatalf("expected exactly 1 remaining client_owner, got %d", ownerCount)
	}
}

func TestArgon2SemaphoreBackpressure_ReturnsErrServerBusy(t *testing.T) {
	t.Cleanup(func() {
		core.ConfigurePasswordHasher(core.PasswordHasherConfig{
			MemoryKB:       64 * 1024,
			Iterations:     1,
			Parallelism:    2,
			MaxConcurrency: 2,
			WaitTimeout:    5 * time.Second,
		})
	})

	core.ConfigurePasswordHasher(core.PasswordHasherConfig{
		MemoryKB:       64 * 1024,
		Iterations:     2,
		Parallelism:    1,
		MaxConcurrency: 1,
		WaitTimeout:    5 * time.Millisecond,
	})

	const workers = 6
	start := make(chan struct{})
	var wg sync.WaitGroup
	errs := make([]error, workers)

	for i := 0; i < workers; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			<-start
			_, errs[idx] = core.HashPasswordContext(context.Background(), "StrongPass123!")
		}(i)
	}
	close(start)
	wg.Wait()

	var okCount, busyCount int
	for _, e := range errs {
		if e == nil {
			okCount++
		} else if errors.Is(e, core.ErrServerBusy) {
			busyCount++
		} else {
			t.Fatalf("unexpected hashing error: %v", e)
		}
	}
	if okCount < 1 || busyCount < 1 {
		t.Fatalf("expected bounded semaphore to allow >=1 and reject >=1 with ErrServerBusy, got ok=%d busy=%d errs=%v", okCount, busyCount, errs)
	}
}
