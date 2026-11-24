package delivery_test

import (
	"context"
	"fmt"
	"os"
	"sync"
	"testing"
	"time"

	"github.com/google/uuid"
	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/modules/delivery"
	"gilabs.id/portal/api/internal/platform/db"
	"gilabs.id/portal/api/internal/platform/migrator"
	"gorm.io/gorm"
)

type mockMailer struct {
	mu     sync.Mutex
	emails []string
}

func (m *mockMailer) SendMail(_ context.Context, to string, _ string, _ string, _ string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.emails = append(m.emails, to)
	return nil
}

func (m *mockMailer) DispatchedTo() []string {
	m.mu.Lock()
	defer m.mu.Unlock()
	res := make([]string, len(m.emails))
	copy(res, m.emails)
	return res
}

func setupTestDB(t *testing.T) *gorm.DB {
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable"
	}

	gormDB, sqlDB, err := db.Connect(dbURL, db.DefaultOptions())
	if err != nil {
		t.Skipf("skipping delivery test, postgres unreachable: %v", err)
		return nil
	}

	// 1. Run core migrations
	if err := core.Migrate(sqlDB); err != nil {
		t.Fatalf("core migration failed: %v", err)
	}

	// 2. Run delivery migrations
	mod := delivery.New()
	if err := migrator.RunModule(sqlDB, mod); err != nil {
		t.Fatalf("delivery migration failed: %v", err)
	}

	return gormDB
}

func createTestOrgAndMembers(t *testing.T, gdb *gorm.DB, orgSlug, ownerEmail, memberEmail string) (string, string, string) {
	orgID := "org_" + uuid.NewString()[:8]
	ownerID := "usr_owner_" + uuid.NewString()[:8]
	memberID := "usr_member_" + uuid.NewString()[:8]
	now := time.Now().UTC()

	// Org
	err := gdb.Exec("INSERT INTO core_orgs (id, name, slug, status, active_slot_limit, created_at, updated_at) VALUES (?, ?, ?, 'active', 2, ?, ?)",
		orgID, "Org "+orgSlug, orgSlug, now, now).Error
	if err != nil {
		t.Fatalf("inserting org: %v", err)
	}

	// Owner User
	err = gdb.Exec("INSERT INTO core_users (id, email, name, password_hash, staff_role, created_at, updated_at) VALUES (?, ?, 'Owner Name', 'hash', '', ?, ?)",
		ownerID, ownerEmail, now, now).Error
	if err != nil {
		t.Fatalf("inserting owner: %v", err)
	}

	// Member User
	err = gdb.Exec("INSERT INTO core_users (id, email, name, password_hash, staff_role, created_at, updated_at) VALUES (?, ?, 'Member Name', 'hash', '', ?, ?)",
		memberID, memberEmail, now, now).Error
	if err != nil {
		t.Fatalf("inserting member: %v", err)
	}

	// Memberships
	err = gdb.Exec("INSERT INTO core_memberships (id, user_id, org_id, role, created_at, updated_at) VALUES (?, ?, ?, 'client_owner', ?, ?)",
		"mem_"+uuid.NewString()[:8], ownerID, orgID, now, now).Error
	if err != nil {
		t.Fatalf("inserting owner membership: %v", err)
	}

	err = gdb.Exec("INSERT INTO core_memberships (id, user_id, org_id, role, created_at, updated_at) VALUES (?, ?, ?, 'client_member', ?, ?)",
		"mem_"+uuid.NewString()[:8], memberID, orgID, now, now).Error
	if err != nil {
		t.Fatalf("inserting member membership: %v", err)
	}

	return orgID, ownerID, memberID
}

func TestDeliveryTenantIsolationAndDraftProtection(t *testing.T) {
	gormDB := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	repo := delivery.NewRepository(gormDB)
	svc := delivery.NewService(repo, nil, nil)

	orgA := "org_tenant_iso_a_" + uuid.NewString()[:8]
	orgB := "org_tenant_iso_b_" + uuid.NewString()[:8]

	// 1. Staff creates draft release for Org A
	draftA, err := svc.CreateDraft(ctx, "staff_usr_1", "Staff Engineer", orgA, delivery.CreateReleaseInput{
		Title:       "Rilis Sprint 1 Org A",
		Summary:     "Summary draft rilis Org A",
		PeriodStart: "2026-11-01",
		PeriodEnd:   "2026-11-07",
		Items: []delivery.CreateReleaseItemInput{
			{
				TitleSnapshot: "Fitur Autentikasi Baru",
				Kind:          delivery.KindFeature,
				RequestRef:    "REQ-001",
				Note:          "Catatan teknis fitur",
				SortOrder:     1,
			},
		},
	})
	if err != nil {
		t.Fatalf("failed to create draft for Org A: %v", err)
	}

	// 2. Client Org A cannot see draft release (404)
	_, err = svc.GetRelease(ctx, orgA, draftA.ID, false)
	if err != delivery.ErrNotFound {
		t.Errorf("expected ErrNotFound when client accesses draft release, got: %v", err)
	}

	// Client Org A listing releases should not return the draft
	clientListA, totalA, err := svc.ListReleases(ctx, orgA, false, 0, 10)
	if err != nil {
		t.Fatalf("listing client releases for Org A: %v", err)
	}
	if totalA != 0 || len(clientListA) != 0 {
		t.Errorf("client should see 0 releases while draft, got total: %d, len: %d", totalA, len(clientListA))
	}

	// 3. Staff can view draft release
	staffView, err := svc.GetRelease(ctx, orgA, draftA.ID, true)
	if err != nil {
		t.Fatalf("staff should be able to view draft release: %v", err)
	}
	if staffView.ID != draftA.ID || staffView.Status != delivery.StatusDraft {
		t.Errorf("expected draft release, got: %v", staffView)
	}

	// 4. Org B client or staff accessing Org A's release returns 404 Not Found
	_, err = svc.GetRelease(ctx, orgB, draftA.ID, false)
	if err != delivery.ErrNotFound {
		t.Errorf("expected ErrNotFound when Org B accesses Org A release, got: %v", err)
	}

	_, err = svc.GetRelease(ctx, orgB, draftA.ID, true)
	if err != delivery.ErrNotFound {
		t.Errorf("expected ErrNotFound when Org B accesses Org A release as staff with tenant scope, got: %v", err)
	}
}

func TestDeliveryPublishAndLockFields(t *testing.T) {
	gormDB := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	repo := delivery.NewRepository(gormDB)

	mailer := &mockMailer{}
	notifier := core.NewNotifier(mailer, nil)
	audit := core.NewAuditRecorder(gormDB, nil)
	svc := delivery.NewService(repo, audit, notifier)

	ownerEmail := fmt.Sprintf("owner_%s@tenant.id", uuid.NewString()[:8])
	memberEmail := fmt.Sprintf("member_%s@tenant.id", uuid.NewString()[:8])
	orgID, _, _ := createTestOrgAndMembers(t, gormDB, "lock-test-"+uuid.NewString()[:6], ownerEmail, memberEmail)

	// 1. Create draft release
	draft, err := svc.CreateDraft(ctx, "staff_usr_1", "Staff Engineer", orgID, delivery.CreateReleaseInput{
		Title:       "Rilis Minggu 48",
		Summary:     "Ringkasan rilis minggu 48 sebelum terbit",
		PeriodStart: "2026-11-10",
		PeriodEnd:   "2026-11-17",
		Items: []delivery.CreateReleaseItemInput{
			{
				TitleSnapshot: "Peningkatan Performa Query",
				Kind:          delivery.KindImprovement,
				RequestRef:    "REQ-101",
				Note:          "Optimasi index database",
				SortOrder:     1,
			},
		},
	})
	if err != nil {
		t.Fatalf("failed creating draft: %v", err)
	}

	// 2. Publish release
	published, err := svc.PublishRelease(ctx, "staff_usr_1", orgID, draft.ID, "127.0.0.1", "test-agent")
	if err != nil {
		t.Fatalf("failed publishing release: %v", err)
	}
	if published.Status != delivery.StatusPublished || published.PublishedAt == nil {
		t.Errorf("expected published status and non-nil published_at, got: %v", published)
	}

	// Verify email delivered only to owner, not member
	// Give async notification goroutine brief moment
	time.Sleep(100 * time.Millisecond)
	dispatched := mailer.DispatchedTo()
	foundOwner := false
	foundMember := false
	for _, email := range dispatched {
		if email == ownerEmail {
			foundOwner = true
		}
		if email == memberEmail {
			foundMember = true
		}
	}
	if !foundOwner {
		t.Errorf("expected notification email to owner %s, got: %v", ownerEmail, dispatched)
	}
	if foundMember {
		t.Errorf("notification email should NOT be sent to member %s, got: %v", memberEmail, dispatched)
	}

	// 3. Client now sees the published release
	clientRel, err := svc.GetRelease(ctx, orgID, draft.ID, false)
	if err != nil {
		t.Fatalf("client should see published release: %v", err)
	}
	if clientRel.Title != "Rilis Minggu 48" {
		t.Errorf("expected title 'Rilis Minggu 48', got: %s", clientRel.Title)
	}

	// 4. Try updating locked field: Title -> MUST be rejected with ErrLockedFieldModified
	newTitle := "Judul Rilis Ilegal Baru"
	_, err = svc.UpdateRelease(ctx, "staff_usr_1", orgID, draft.ID, delivery.UpdateReleaseInput{
		Title: &newTitle,
	}, "127.0.0.1", "test-agent")
	if err != delivery.ErrLockedFieldModified {
		t.Errorf("expected ErrLockedFieldModified when altering title of published release, got: %v", err)
	}

	// 5. Try updating locked field: Period -> MUST be rejected
	newPeriod := "2026-12-01"
	_, err = svc.UpdateRelease(ctx, "staff_usr_1", orgID, draft.ID, delivery.UpdateReleaseInput{
		PeriodStart: &newPeriod,
	}, "127.0.0.1", "test-agent")
	if err != delivery.ErrLockedFieldModified {
		t.Errorf("expected ErrLockedFieldModified when altering period of published release, got: %v", err)
	}

	// 6. Try altering items structure (add an item) -> MUST be rejected
	_, err = svc.UpdateRelease(ctx, "staff_usr_1", orgID, draft.ID, delivery.UpdateReleaseInput{
		Items: []delivery.UpdateReleaseItemInput{
			{ID: published.Items[0].ID, TitleSnapshot: "Peningkatan Performa Query", Kind: delivery.KindImprovement},
			{ID: "new_item_id", TitleSnapshot: "Item Tambahan Ilegal", Kind: delivery.KindFeature},
		},
	}, "127.0.0.1", "test-agent")
	if err != delivery.ErrLockedFieldModified {
		t.Errorf("expected ErrLockedFieldModified when adding items to published release, got: %v", err)
	}

	// 7. Allowed edit: updating summary and item note -> MUST succeed and update updated_at
	time.Sleep(50 * time.Millisecond) // Ensure updated_at > published_at
	newSummary := "Ringkasan telah diperbarui secara resmi oleh staf rekayasa."
	newNote := "Catatan item telah diperbarui dengan instruksi migrasi."

	updatedRel, err := svc.UpdateRelease(ctx, "staff_usr_1", orgID, draft.ID, delivery.UpdateReleaseInput{
		Summary: &newSummary,
		Items: []delivery.UpdateReleaseItemInput{
			{
				ID:   published.Items[0].ID,
				Note: newNote,
			},
		},
	}, "127.0.0.1", "test-agent")
	if err != nil {
		t.Fatalf("expected allowed edit on summary/note to succeed, got: %v", err)
	}

	if updatedRel.Summary != newSummary {
		t.Errorf("expected updated summary '%s', got '%s'", newSummary, updatedRel.Summary)
	}
	if len(updatedRel.Items) == 0 || updatedRel.Items[0].Note != newNote {
		t.Errorf("expected updated note '%s', got '%v'", newNote, updatedRel.Items)
	}
	if !updatedRel.UpdatedAt.After(*updatedRel.PublishedAt) {
		t.Errorf("expected UpdatedAt (%v) to be strictly after PublishedAt (%v)", updatedRel.UpdatedAt, updatedRel.PublishedAt)
	}

	// 8. Verify audit log entry for the update
	var auditCount int64
	err = gormDB.Table("core_audit_logs").
		Where("target_type = 'release' AND target_id = ? AND action = 'DELIVERY_RELEASE_UPDATE'", draft.ID).
		Count(&auditCount).Error
	if err != nil {
		t.Fatalf("querying audit log: %v", err)
	}
	if auditCount == 0 {
		t.Errorf("expected at least 1 DELIVERY_RELEASE_UPDATE audit log entry, found: %d", auditCount)
	}
}
