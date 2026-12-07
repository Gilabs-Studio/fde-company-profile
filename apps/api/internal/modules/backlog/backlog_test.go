package backlog_test

import (
	"context"
	"errors"
	"fmt"
	"os"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/modules/backlog"
	"gilabs.id/portal/api/internal/platform/db"
	"gilabs.id/portal/api/internal/platform/migrator"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type testEnv struct {
	db        *gorm.DB
	svc       backlog.Service
	repo      backlog.Repository
	coreOrgs  *core.OrgsService
	numbering *core.NumberingService
}

func setupTestBacklog(t *testing.T) *testEnv {
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable"
	}

	gormDB, sqlDB, err := db.Connect(dbURL, db.DefaultOptions())
	if err != nil {
		t.Skipf("skipping backlog integration test, postgres unreachable: %v", err)
		return nil
	}

	// 1. Run core migrations
	if err := core.Migrate(sqlDB); err != nil {
		t.Fatalf("core migration failed: %v", err)
	}

	// 2. Run backlog migrations
	mod := backlog.New()
	if err := migrator.RunModule(sqlDB, mod); err != nil {
		t.Fatalf("backlog migration failed: %v", err)
	}

	repo := backlog.NewRepository(gormDB)
	numbering := core.NewNumberingService(gormDB)
	coreOrgs := core.NewOrgsService(gormDB)
	svc := backlog.NewService(repo, numbering, coreOrgs, nil)

	return &testEnv{
		db:        gormDB,
		svc:       svc,
		repo:      repo,
		coreOrgs:  coreOrgs,
		numbering: numbering,
	}
}

func createTestOrg(t *testing.T, gdb *gorm.DB, slotLimit int) (string, string) {
	orgUUID, err := uuid.NewV7()
	if err != nil {
		t.Fatalf("uuid failed: %v", err)
	}
	orgID := orgUUID.String()
	userUUID, _ := uuid.NewV7()
	userID := userUUID.String()

	org := core.Organization{
		ID:              orgID,
		Name:            fmt.Sprintf("Org Test %s", orgID),
		Slug:            fmt.Sprintf("org-%s", orgID),
		Status:          core.OrgStatusActive,
		ActiveSlotLimit: slotLimit,
		CreatedAt:       time.Now().UTC(),
		UpdatedAt:       time.Now().UTC(),
	}
	if err := gdb.Create(&org).Error; err != nil {
		t.Fatalf("failed to insert test org: %v", err)
	}

	user := core.User{
		ID:           userID,
		Email:        fmt.Sprintf("user-%s@example.com", userID),
		Name:         "Test User",
		PasswordHash: "hashedpassword",
		CreatedAt:    time.Now().UTC(),
		UpdatedAt:    time.Now().UTC(),
	}
	if err := gdb.Create(&user).Error; err != nil {
		t.Fatalf("failed to insert test user: %v", err)
	}

	return orgID, userID
}

// TC-01: Matriks Transisi Status Lengkap per Peran
func TestStatusTransitionMatrix(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	orgID, userID := createTestOrg(t, env.db, 5)

	// Helper to create fresh inbox request
	createReq := func() *backlog.Request {
		req, err := env.svc.CreateRequest(ctx, orgID, userID, "Client User", backlog.CreateRequestInput{
			Title:              "Test Request Title",
			Description:        "This is a valid description with enough characters.",
			AcceptanceCriteria: "Criteria 1",
			Kind:               backlog.KindFeature,
			Priority:           backlog.PriorityHigh,
		})
		if err != nil {
			t.Fatalf("failed to create request: %v", err)
		}
		return req
	}

	// 1. INBOX transitions
	t.Run("Inbox Transitions", func(t *testing.T) {
		// Inbox -> Planned: client forbidden, staff allowed
		req := createReq()
		_, err := env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusPlanned}, userID, "Client", backlog.ActorTypeClient)
		if err != backlog.ErrTransitionForbidden {
			t.Errorf("expected ErrTransitionForbidden for client inbox->planned, got: %v", err)
		}

		req, err = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusPlanned}, "staff_1", "Staff", backlog.ActorTypeStaff)
		if err != nil {
			t.Fatalf("staff inbox->planned failed: %v", err)
		}
		if req.Status != backlog.StatusPlanned {
			t.Errorf("expected status planned, got %s", req.Status)
		}

		// Inbox -> Cancelled: client allowed
		req2 := createReq()
		req2, err = env.svc.TransitionStatus(ctx, orgID, req2.ID, backlog.TransitionInput{ToStatus: backlog.StatusCancelled}, userID, "Client", backlog.ActorTypeClient)
		if err != nil {
			t.Fatalf("client inbox->cancelled failed: %v", err)
		}
		if req2.Status != backlog.StatusCancelled {
			t.Errorf("expected status cancelled, got %s", req2.Status)
		}

		// Inbox -> Invalid direct to active or done
		req3 := createReq()
		_, err = env.svc.TransitionStatus(ctx, orgID, req3.ID, backlog.TransitionInput{ToStatus: backlog.StatusActive}, "staff_1", "Staff", backlog.ActorTypeStaff)
		if err != backlog.ErrInvalidTransition {
			t.Errorf("expected ErrInvalidTransition for inbox->active, got: %v", err)
		}
		_, err = env.svc.TransitionStatus(ctx, orgID, req3.ID, backlog.TransitionInput{ToStatus: backlog.StatusDone}, "staff_1", "Staff", backlog.ActorTypeStaff)
		if err != backlog.ErrInvalidTransition {
			t.Errorf("expected ErrInvalidTransition for inbox->done, got: %v", err)
		}
	})

	// 2. PLANNED transitions
	t.Run("Planned Transitions", func(t *testing.T) {
		req := createReq()
		req, _ = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusPlanned}, "staff_1", "Staff", backlog.ActorTypeStaff)

		// Planned -> Active: client forbidden, staff allowed
		_, err := env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusActive}, userID, "Client", backlog.ActorTypeClient)
		if err != backlog.ErrTransitionForbidden {
			t.Errorf("expected ErrTransitionForbidden for client planned->active, got: %v", err)
		}

		req, err = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusActive}, "staff_1", "Staff", backlog.ActorTypeStaff)
		if err != nil {
			t.Fatalf("staff planned->active failed: %v", err)
		}
		if req.Status != backlog.StatusActive {
			t.Errorf("expected status active, got %s", req.Status)
		}
	})

	// 3. ACTIVE transitions
	t.Run("Active Transitions", func(t *testing.T) {
		req := createReq()
		req, _ = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusPlanned}, "staff_1", "Staff", backlog.ActorTypeStaff)
		req, _ = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusActive}, "staff_1", "Staff", backlog.ActorTypeStaff)

		// Active -> InReview: client forbidden, staff allowed
		_, err := env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusInReview}, userID, "Client", backlog.ActorTypeClient)
		if err != backlog.ErrTransitionForbidden {
			t.Errorf("expected ErrTransitionForbidden for client active->in_review, got: %v", err)
		}

		req, err = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusInReview}, "staff_1", "Staff", backlog.ActorTypeStaff)
		if err != nil {
			t.Fatalf("staff active->in_review failed: %v", err)
		}
		if req.Status != backlog.StatusInReview {
			t.Errorf("expected status in_review, got %s", req.Status)
		}
	})

	// 4. IN_REVIEW transitions (Accept vs Revision)
	t.Run("InReview Transitions", func(t *testing.T) {
		// Revision requires notes
		req := createReq()
		req, _ = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusPlanned}, "staff_1", "Staff", backlog.ActorTypeStaff)
		req, _ = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusActive}, "staff_1", "Staff", backlog.ActorTypeStaff)
		req, _ = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusInReview}, "staff_1", "Staff", backlog.ActorTypeStaff)

		// Revision with empty notes must fail
		_, err := env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusActive, Notes: "   "}, userID, "Client", backlog.ActorTypeClient)
		if err != backlog.ErrRevisionNotesRequired {
			t.Errorf("expected ErrRevisionNotesRequired for revision without notes, got: %v", err)
		}

		// Revision with valid notes succeeds
		reqRev, err := env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusActive, Notes: "Tolong perbaiki warna tombol."}, userID, "Client", backlog.ActorTypeClient)
		if err != nil {
			t.Fatalf("client in_review->active revision failed: %v", err)
		}
		if reqRev.Status != backlog.StatusActive {
			t.Errorf("expected status active after revision, got %s", reqRev.Status)
		}

		// Acceptance (in_review -> done) by client
		req2 := createReq()
		req2, _ = env.svc.TransitionStatus(ctx, orgID, req2.ID, backlog.TransitionInput{ToStatus: backlog.StatusPlanned}, "staff_1", "Staff", backlog.ActorTypeStaff)
		req2, _ = env.svc.TransitionStatus(ctx, orgID, req2.ID, backlog.TransitionInput{ToStatus: backlog.StatusActive}, "staff_1", "Staff", backlog.ActorTypeStaff)
		req2, _ = env.svc.TransitionStatus(ctx, orgID, req2.ID, backlog.TransitionInput{ToStatus: backlog.StatusInReview}, "staff_1", "Staff", backlog.ActorTypeStaff)

		reqDone, err := env.svc.TransitionStatus(ctx, orgID, req2.ID, backlog.TransitionInput{ToStatus: backlog.StatusDone}, userID, "Client", backlog.ActorTypeClient)
		if err != nil {
			t.Fatalf("client in_review->done failed: %v", err)
		}
		if reqDone.Status != backlog.StatusDone {
			t.Errorf("expected status done, got %s", reqDone.Status)
		}
		if reqDone.DoneAt == nil {
			t.Errorf("expected DoneAt to be set upon completion")
		}
	})

	// 5. PARKED transitions (any -> parked, parked -> planned)
	t.Run("Parked Transitions", func(t *testing.T) {
		req := createReq()
		// Inbox -> Parked (staff only)
		reqParked, err := env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusParked}, "staff_1", "Staff", backlog.ActorTypeStaff)
		if err != nil {
			t.Fatalf("staff inbox->parked failed: %v", err)
		}
		if reqParked.Status != backlog.StatusParked {
			t.Errorf("expected status parked, got %s", reqParked.Status)
		}

		// Parked -> Planned (staff only)
		reqPlanned, err := env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusPlanned}, "staff_1", "Staff", backlog.ActorTypeStaff)
		if err != nil {
			t.Fatalf("staff parked->planned failed: %v", err)
		}
		if reqPlanned.Status != backlog.StatusPlanned {
			t.Errorf("expected status planned, got %s", reqPlanned.Status)
		}
	})
}

// TC-02: Balapan Slot: 20 transisi paralel dengan batas 2 menghasilkan tepat 2 sukses
func TestActiveSlotRaceCondition(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	limit := 2
	totalGoroutines := 20
	orgID, userID := createTestOrg(t, env.db, limit)

	// Create 20 requests in Planned status
	requests := make([]*backlog.Request, totalGoroutines)
	for i := 0; i < totalGoroutines; i++ {
		req, err := env.svc.CreateRequest(ctx, orgID, userID, "User", backlog.CreateRequestInput{
			Title:       fmt.Sprintf("Concurrent Request %d", i+1),
			Description: "Adequate description for concurrent testing in backlog.",
			Kind:        backlog.KindFeature,
			Priority:    backlog.PriorityNormal,
		})
		if err != nil {
			t.Fatalf("failed to create request %d: %v", i, err)
		}
		reqPlanned, err := env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusPlanned}, "staff_1", "Staff", backlog.ActorTypeStaff)
		if err != nil {
			t.Fatalf("failed to transition request %d to planned: %v", i, err)
		}
		requests[i] = reqPlanned
	}

	var successCount int64
	var slotFullCount int64
	var otherErrorCount int64

	startBarrier := make(chan struct{})
	var wg sync.WaitGroup
	wg.Add(totalGoroutines)

	for i := 0; i < totalGoroutines; i++ {
		reqID := requests[i].ID
		go func(id string) {
			defer wg.Done()
			<-startBarrier // synchronize start of all 20 goroutines

			_, err := env.svc.TransitionStatus(ctx, orgID, id, backlog.TransitionInput{
				ToStatus: backlog.StatusActive,
			}, "staff_engineer", "Staff Engineer", backlog.ActorTypeStaff)

			if err == nil {
				atomic.AddInt64(&successCount, 1)
			} else if err == backlog.ErrSlotFull {
				atomic.AddInt64(&slotFullCount, 1)
			} else {
				atomic.AddInt64(&otherErrorCount, 1)
			}
		}(reqID)
	}

	// Release all 20 goroutines simultaneously
	close(startBarrier)
	wg.Wait()

	t.Logf("Race result: %d success, %d slot full, %d other errors", successCount, slotFullCount, otherErrorCount)

	if successCount != int64(limit) {
		t.Errorf("expected EXACTLY %d successes, got %d", limit, successCount)
	}
	expectedFull := int64(totalGoroutines - limit)
	if slotFullCount != expectedFull {
		t.Errorf("expected EXACTLY %d BACKLOG_SLOT_FULL rejections, got %d", expectedFull, slotFullCount)
	}
	if otherErrorCount != 0 {
		t.Errorf("expected 0 other errors, got %d", otherErrorCount)
	}

	// Double check actual active count in database
	activeInDB, err := env.repo.CountActiveRequests(ctx, nil, orgID)
	if err != nil {
		t.Fatalf("failed to count active in db: %v", err)
	}
	if activeInDB != limit {
		t.Errorf("expected active in DB to be %d, got %d", limit, activeInDB)
	}
}

// TC-03: Catatan Internal Tidak Pernah Bocor ke Respons Klien
func TestInternalCommentsIsolation(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	orgID, userID := createTestOrg(t, env.db, 5)

	req, err := env.svc.CreateRequest(ctx, orgID, userID, "Client User", backlog.CreateRequestInput{
		Title:       "Test Comments Isolation",
		Description: "Detailed description for comments test.",
		Kind:        backlog.KindBug,
		Priority:    backlog.PriorityNormal,
	})
	if err != nil {
		t.Fatalf("create request: %v", err)
	}

	// 1. Staff adds public comment
	_, err = env.svc.CreateComment(ctx, orgID, req.ID, "staff_1", "Staff Engineer", backlog.CreateCommentInput{
		Body:       "Komentar publik dari staf",
		IsInternal: false,
	}, true)
	if err != nil {
		t.Fatalf("staff create public comment: %v", err)
	}

	// 2. Staff adds internal note
	_, err = env.svc.CreateComment(ctx, orgID, req.ID, "staff_1", "Staff Engineer", backlog.CreateCommentInput{
		Body:       "Catatan internal rahasia staf (investigasi root cause)",
		IsInternal: true,
	}, true)
	if err != nil {
		t.Fatalf("staff create internal comment: %v", err)
	}

	// 3. Client attempts to add internal comment -> MUST be forced to is_internal: false
	clientComment, err := env.svc.CreateComment(ctx, orgID, req.ID, userID, "Client User", backlog.CreateCommentInput{
		Body:       "Komentar dari klien mencoba internal",
		IsInternal: true, // Should be overridden to false
	}, false)
	if err != nil {
		t.Fatalf("client create comment: %v", err)
	}
	if clientComment.IsInternal {
		t.Errorf("client comment MUST NOT be internal")
	}

	// 4. Client lists comments: isStaff = false -> MUST NOT see internal note
	clientComments, err := env.svc.ListComments(ctx, orgID, req.ID, false)
	if err != nil {
		t.Fatalf("client list comments: %v", err)
	}

	if len(clientComments) != 2 {
		t.Fatalf("expected client to see exactly 2 public comments, got %d", len(clientComments))
	}
	for _, c := range clientComments {
		if c.IsInternal {
			t.Errorf("LEAK: client received an internal comment! id=%s, body=%s", c.ID, c.Body)
		}
	}

	// 5. Staff lists comments: isStaff = true -> MUST see all 3 comments
	staffComments, err := env.svc.ListComments(ctx, orgID, req.ID, true)
	if err != nil {
		t.Fatalf("staff list comments: %v", err)
	}
	if len(staffComments) != 3 {
		t.Fatalf("expected staff to see all 3 comments, got %d", len(staffComments))
	}
}

// TC-04: Request Organisasi Lain Menghasilkan 404 (Not Found, bukan 403)
func TestTenantIsolation404(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	orgA, userA := createTestOrg(t, env.db, 5)
	orgB, _ := createTestOrg(t, env.db, 5)

	reqA, err := env.svc.CreateRequest(ctx, orgA, userA, "User A", backlog.CreateRequestInput{
		Title:       "Secret Request Org A",
		Description: "Confidential task only visible to tenant Org A.",
		Kind:        backlog.KindFeature,
		Priority:    backlog.PriorityHigh,
	})
	if err != nil {
		t.Fatalf("create request Org A: %v", err)
	}

	// Org B attempts GetRequest on Org A's ID
	_, err = env.svc.GetRequest(ctx, orgB, reqA.ID)
	if err != backlog.ErrRequestNotFound {
		t.Errorf("expected ErrRequestNotFound (404) when Org B accesses Org A request, got: %v", err)
	}

	// Org B attempts UpdateRequest on Org A's ID
	newTitle := "Hacked Title"
	_, err = env.svc.UpdateRequest(ctx, orgB, reqA.ID, backlog.UpdateRequestInput{Title: &newTitle}, false)
	if err != backlog.ErrRequestNotFound {
		t.Errorf("expected ErrRequestNotFound (404) when Org B updates Org A request, got: %v", err)
	}

	// Org B attempts TransitionStatus on Org A's ID
	_, err = env.svc.TransitionStatus(ctx, orgB, reqA.ID, backlog.TransitionInput{ToStatus: backlog.StatusCancelled}, "user_b", "User B", backlog.ActorTypeClient)
	if err != backlog.ErrRequestNotFound {
		t.Errorf("expected ErrRequestNotFound (404) when Org B transitions Org A request, got: %v", err)
	}

	// Org B attempts CreateComment on Org A's ID
	_, err = env.svc.CreateComment(ctx, orgB, reqA.ID, "user_b", "User B", backlog.CreateCommentInput{Body: "Spam"}, false)
	if err != backlog.ErrRequestNotFound {
		t.Errorf("expected ErrRequestNotFound (404) when Org B comments on Org A request, got: %v", err)
	}

	// Org B attempts ListComments on Org A's ID
	_, err = env.svc.ListComments(ctx, orgB, reqA.ID, false)
	if err != backlog.ErrRequestNotFound {
		t.Errorf("expected ErrRequestNotFound (404) when Org B lists comments for Org A request, got: %v", err)
	}
}

// TC-05: Client Edit Restriction (Hanya Saat Inbox)
func TestClientEditOnlyDuringInbox(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	orgID, userID := createTestOrg(t, env.db, 5)

	req, err := env.svc.CreateRequest(ctx, orgID, userID, "Client User", backlog.CreateRequestInput{
		Title:       "Original Title",
		Description: "Original description with adequate length.",
		Kind:        backlog.KindFeature,
		Priority:    backlog.PriorityNormal,
	})
	if err != nil {
		t.Fatalf("create request: %v", err)
	}

	// 1. Client edits while in inbox -> Allowed
	updatedTitle := "Updated Title in Inbox"
	req, err = env.svc.UpdateRequest(ctx, orgID, req.ID, backlog.UpdateRequestInput{Title: &updatedTitle}, false)
	if err != nil {
		t.Fatalf("client update in inbox failed: %v", err)
	}
	if req.Title != updatedTitle {
		t.Errorf("expected title '%s', got '%s'", updatedTitle, req.Title)
	}

	// 2. Staff transitions to planned
	req, err = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusPlanned}, "staff_1", "Staff", backlog.ActorTypeStaff)
	if err != nil {
		t.Fatalf("transition to planned failed: %v", err)
	}

	// 3. Client attempts to edit while in planned -> MUST fail with ErrOnlyInboxEditable
	forbiddenTitle := "Attempted Title in Planned"
	_, err = env.svc.UpdateRequest(ctx, orgID, req.ID, backlog.UpdateRequestInput{Title: &forbiddenTitle}, false)
	if err != backlog.ErrOnlyInboxEditable {
		t.Errorf("expected ErrOnlyInboxEditable when editing in planned, got: %v", err)
	}

	// 4. Staff can still edit in planned
	staffTitle := "Staff Updated Title in Planned"
	req, err = env.svc.UpdateRequest(ctx, orgID, req.ID, backlog.UpdateRequestInput{Title: &staffTitle}, true)
	if err != nil {
		t.Fatalf("staff update in planned failed: %v", err)
	}
	if req.Title != staffTitle {
		t.Errorf("expected title '%s', got '%s'", staffTitle, req.Title)
	}
}

// TC-06: Pagination, Filter, dan Pembatasan per_page > 100
func TestPaginationAndFiltering(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	orgID, userID := createTestOrg(t, env.db, 10)

	// Create 15 items with various kinds & priorities
	for i := 1; i <= 15; i++ {
		kind := backlog.KindFeature
		if i%3 == 0 {
			kind = backlog.KindBug
		} else if i%3 == 1 {
			kind = backlog.KindImprovement
		}

		prio := backlog.PriorityNormal
		if i%2 == 0 {
			prio = backlog.PriorityHigh
		}

		_, err := env.svc.CreateRequest(ctx, orgID, userID, "Client", backlog.CreateRequestInput{
			Title:       fmt.Sprintf("Item %02d Title", i),
			Description: fmt.Sprintf("Detailed description for item %d in backlog.", i),
			Kind:        kind,
			Priority:    prio,
		})
		if err != nil {
			t.Fatalf("failed to create item %d: %v", i, err)
		}
	}

	// 1. Pagination: Limit 5, Page 1
	items, total, err := env.svc.ListRequests(ctx, backlog.ListRequestsFilter{
		OrgID:  orgID,
		Offset: 0,
		Limit:  5,
	})
	if err != nil {
		t.Fatalf("list page 1: %v", err)
	}
	if total != 15 {
		t.Errorf("expected total 15, got %d", total)
	}
	if len(items) != 5 {
		t.Errorf("expected 5 items, got %d", len(items))
	}

	// 2. Filter by Kind
	bugs, bugTotal, err := env.svc.ListRequests(ctx, backlog.ListRequestsFilter{
		OrgID: orgID,
		Kind:  backlog.KindBug,
	})
	if err != nil {
		t.Fatalf("list bugs: %v", err)
	}
	if bugTotal != 5 {
		t.Errorf("expected 5 bugs, got %d", bugTotal)
	}
	for _, b := range bugs {
		if b.Kind != backlog.KindBug {
			t.Errorf("expected kind bug, got %s", b.Kind)
		}
	}

	// 3. Search query
	results, searchTotal, err := env.svc.ListRequests(ctx, backlog.ListRequestsFilter{
		OrgID: orgID,
		Query: "Item 03",
	})
	if err != nil {
		t.Fatalf("search: %v", err)
	}
	if searchTotal != 1 || len(results) != 1 {
		t.Errorf("expected 1 match for 'Item 03', got %d", searchTotal)
	}

	// 4. per_page > 100 capped to 100
	cappedItems, _, err := env.svc.ListRequests(ctx, backlog.ListRequestsFilter{
		OrgID: orgID,
		Limit: 500, // Above 100
	})
	if err != nil {
		t.Fatalf("list limit 500: %v", err)
	}
	if len(cappedItems) > 100 {
		t.Errorf("limit above 100 must be capped, got %d", len(cappedItems))
	}
}

// TC-07: Capacity Summary Info
func TestCapacityInfo(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	slotLimit := 3
	orgID, userID := createTestOrg(t, env.db, slotLimit)

	// Initially 0 active, 0 total
	capInfo, err := env.svc.GetCapacity(ctx, orgID)
	if err != nil {
		t.Fatalf("get capacity: %v", err)
	}
	if capInfo.ActiveSlotLimit != slotLimit {
		t.Errorf("expected limit %d, got %d", slotLimit, capInfo.ActiveSlotLimit)
	}
	if capInfo.ActiveSlotsUsed != 0 {
		t.Errorf("expected 0 used, got %d", capInfo.ActiveSlotsUsed)
	}

	// Create 1 request and transition to active
	req, err := env.svc.CreateRequest(ctx, orgID, userID, "Client", backlog.CreateRequestInput{
		Title:       "Task to be activated",
		Description: "Detailed task description for capacity check.",
		Kind:        backlog.KindFeature,
		Priority:    backlog.PriorityNormal,
	})
	if err != nil {
		t.Fatalf("create request: %v", err)
	}

	_, _ = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusPlanned}, "staff_1", "Staff", backlog.ActorTypeStaff)
	_, err = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusActive}, "staff_1", "Staff", backlog.ActorTypeStaff)
	if err != nil {
		t.Fatalf("transition to active: %v", err)
	}

	// Now active slots used must be 1
	capInfo, err = env.svc.GetCapacity(ctx, orgID)
	if err != nil {
		t.Fatalf("get capacity after activation: %v", err)
	}
	if capInfo.ActiveSlotsUsed != 1 {
		t.Errorf("expected 1 used, got %d", capInfo.ActiveSlotsUsed)
	}
	if capInfo.StatusCounts[backlog.StatusActive] != 1 {
		t.Errorf("expected status_counts[active] == 1, got %d", capInfo.StatusCounts[backlog.StatusActive])
	}
}

// TC-08: Visual Brief, Konfirmasi Estimasi Developer, & Prioritas Fitur
func TestVisualBriefEstimateAndRoadmap(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	orgID, userID := createTestOrg(t, env.db, 1)

	// Invalid ui_style must be rejected
	_, err := env.svc.CreateRequest(ctx, orgID, userID, "Client", backlog.CreateRequestInput{
		Title:       "Invalid Style Request",
		Description: "Testing validation for unknown UI style.",
		Kind:        backlog.KindFeature,
		UIStyle:     "brutalist",
	})
	if err != backlog.ErrInvalidUIStyle {
		t.Fatalf("expected ErrInvalidUIStyle, got %v", err)
	}

	// Valid request with custom hex color theme
	customHexReq, err := env.svc.CreateRequest(ctx, orgID, userID, "Client", backlog.CreateRequestInput{
		Title:       "Custom Accent App",
		Description: "Testing custom hex color theme persistence in backlog.",
		Kind:        backlog.KindFeature,
		Priority:    backlog.PriorityNormal,
		UIStyle:     backlog.UIStyleModern,
		ColorTheme:  "#0f766e",
	})
	if err != nil || customHexReq.ColorTheme != "#0f766e" {
		t.Fatalf("expected custom hex color theme to pass, err=%v req=%+v", err, customHexReq)
	}

	// Valid request with visual brief
	req, err := env.svc.CreateRequest(ctx, orgID, userID, "Client", backlog.CreateRequestInput{
		Title:       "Sistem ERP Gudang & Akuntansi",
		Description: "Membutuhkan modul stok multi-gudang, pembelian, dan jurnal otomatis.",
		Kind:        backlog.KindFeature,
		Priority:    backlog.PriorityHigh,
		UIStyle:     backlog.UIStyleClean,
		ColorTheme:  backlog.ColorThemeEmerald,
	})
	if err != nil {
		t.Fatalf("create request with visual brief failed: %v", err)
	}
	if req.UIStyle != backlog.UIStyleClean || req.ColorTheme != backlog.ColorThemeEmerald {
		t.Fatalf("expected clean/emerald, got %s/%s", req.UIStyle, req.ColorTheme)
	}

	// Staff confirms estimate with AutoPlan & feature roadmap
	confirmed, err := env.svc.ConfirmEstimate(ctx, orgID, req.ID, "staff_1", "Lead Engineer", backlog.ConfirmEstimateInput{
		EstimatedDuration: "Estimasi 3 bulan (bertahap di 1 slot Starter)",
		DeveloperNote:     "Karena paket Starter memiliki 1 slot aktif, modul ERP dipecah menjadi 3 prioritas bertahap.",
		AutoPlan:          true,
		RoadmapItems: []backlog.RoadmapItem{
			{Title: "Master Produk & Multi-Gudang", Done: false},
			{Title: "Pembelian & Stok Masuk", Done: false},
			{Title: "Jurnal Otomatis & Laporan", Done: false},
		},
	})
	if err != nil {
		t.Fatalf("confirm estimate failed: %v", err)
	}
	if confirmed.Status != backlog.StatusPlanned {
		t.Errorf("expected auto-plan status planned, got %s", confirmed.Status)
	}
	if confirmed.ConfirmedAt == nil || confirmed.ConfirmedByName != "Lead Engineer" {
		t.Errorf("expected confirmation metadata to be populated")
	}
	if len(confirmed.RoadmapItems) != 3 {
		t.Fatalf("expected 3 roadmap items, got %d", len(confirmed.RoadmapItems))
	}

	// Client reorders roadmap while in planned (attempting to fake Done=true must be ignored)
	reordered, err := env.svc.UpdateRoadmap(ctx, orgID, req.ID, []backlog.RoadmapItem{
		{ID: confirmed.RoadmapItems[2].ID, Title: "Hijacked", Done: true},
		{ID: confirmed.RoadmapItems[0].ID},
		{ID: confirmed.RoadmapItems[1].ID},
	}, false)
	if err != nil {
		t.Fatalf("client roadmap reorder failed: %v", err)
	}
	if reordered.RoadmapItems[0].ID != confirmed.RoadmapItems[2].ID {
		t.Errorf("expected client reorder to move item 2 first")
	}
	if reordered.RoadmapItems[0].Done {
		t.Errorf("client reorder must not toggle Done status")
	}
	if reordered.RoadmapItems[0].Title != "Jurnal Otomatis & Laporan" {
		t.Errorf("client reorder must preserve original title, got %s", reordered.RoadmapItems[0].Title)
	}

	// Staff marks item done
	reordered.RoadmapItems[0].Done = true
	staffUpdated, err := env.svc.UpdateRoadmap(ctx, orgID, req.ID, reordered.RoadmapItems, true)
	if err != nil {
		t.Fatalf("staff roadmap update failed: %v", err)
	}
	if !staffUpdated.RoadmapItems[0].Done {
		t.Errorf("expected staff to mark roadmap item done")
	}

	// Move to active -> client can STILL reorder roadmap on recurring projects (only cancelled is locked)
	_, err = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusActive}, "staff_1", "Lead Engineer", backlog.ActorTypeStaff)
	if err != nil {
		t.Fatalf("transition to active failed: %v", err)
	}
	reorderedActive, err := env.svc.UpdateRoadmap(ctx, orgID, req.ID, []backlog.RoadmapItem{
		staffUpdated.RoadmapItems[1],
		staffUpdated.RoadmapItems[0],
		staffUpdated.RoadmapItems[2],
	}, false)
	if err != nil || reorderedActive.RoadmapItems[0].ID != staffUpdated.RoadmapItems[1].ID {
		t.Fatalf("expected evergreen client roadmap reorder to succeed during active status, got err=%v", err)
	}

	// Verify ReorderRequests prioritizes second request before first request
	// Active request stays pinned ahead of non-active request when client reorders
	reorderedList, err := env.svc.ReorderRequests(ctx, orgID, []string{customHexReq.ID, req.ID}, false)
	if err != nil {
		t.Fatalf("ReorderRequests failed: %v", err)
	}
	if len(reorderedList) < 2 || reorderedList[0].ID != req.ID || reorderedList[1].ID != customHexReq.ID {
		t.Fatalf("expected active request pinned first [%s, %s], got %+v", req.ID, customHexReq.ID, reorderedList)
	}

	// Client adds a sub-request inside existing project
	withSubReq, err := env.svc.AddRoadmapItem(ctx, orgID, customHexReq.ID, backlog.AddRoadmapItemInput{
		Title:       "Integrasi Checkout Multi-Kurir",
		Kind:        backlog.KindIntegration,
		Description: "Hitung ongkir realtime JNE/SiCepat/Anteraja",
	}, false)
	if err != nil {
		t.Fatalf("AddRoadmapItem failed: %v", err)
	}
	if len(withSubReq.RoadmapItems) != 1 || withSubReq.RoadmapItems[0].Title != "Integrasi Checkout Multi-Kurir" || withSubReq.RoadmapItems[0].Kind != backlog.KindIntegration {
		t.Fatalf("expected 1 integration roadmap item, got %+v", withSubReq.RoadmapItems)
	}
}

func TestScheduleDatesPriorityFlagAndPagination(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	orgID, userID := createTestOrg(t, env.db, 1)

	var created []*backlog.Request
	for i := 0; i < 3; i++ {
		r, err := env.svc.CreateRequest(ctx, orgID, userID, "Client", backlog.CreateRequestInput{
			Title:       fmt.Sprintf("Project Schedule %d", i+1),
			Description: "Detailed description for schedule date and pagination test.",
			Kind:        backlog.KindFeature,
			Priority:    backlog.PriorityNormal,
		})
		if err != nil {
			t.Fatalf("create request %d: %v", i, err)
		}
		created = append(created, r)
	}

	// Invalid range (end before start) must return ErrInvalidScheduleDates
	_, err := env.svc.ConfirmEstimate(ctx, orgID, created[0].ID, "staff_1", "FDE", backlog.ConfirmEstimateInput{
		TargetStartDate: "2026-12-10",
		TargetEndDate:   "2026-12-01",
		AutoPlan:        true,
	})
	if err != backlog.ErrInvalidScheduleDates {
		t.Fatalf("expected ErrInvalidScheduleDates, got %v", err)
	}

	// Confirm with dates only -> auto summary & proportional milestone dates
	confirmed, err := env.svc.ConfirmEstimate(ctx, orgID, created[0].ID, "staff_1", "FDE", backlog.ConfirmEstimateInput{
		TargetStartDate: "2026-12-01",
		TargetEndDate:   "2026-12-06",
		AutoPlan:        true,
		RoadmapItems: []backlog.RoadmapItem{
			{Title: "Desain Wireframe"},
			{Title: "Implementasi API"},
			{Title: "Uji Integrasi"},
		},
	})
	if err != nil {
		t.Fatalf("confirm estimate with dates: %v", err)
	}
	if confirmed.TargetStartDate != "2026-12-01" || confirmed.TargetEndDate != "2026-12-06" {
		t.Fatalf("unexpected target dates: %s..%s", confirmed.TargetStartDate, confirmed.TargetEndDate)
	}
	if confirmed.EstimatedDuration == "" {
		t.Fatalf("expected auto-populated estimated_duration")
	}
	for idx, m := range confirmed.RoadmapItems {
		if m.StartDate == "" || m.EndDate == "" {
			t.Fatalf("milestone %d missing distributed dates: %+v", idx, m)
		}
	}

	// Move project 0 to active and reorder project 2 before project 1 as client
	_, err = env.svc.TransitionStatus(ctx, orgID, created[0].ID, backlog.TransitionInput{ToStatus: backlog.StatusActive}, "staff_1", "FDE", backlog.ActorTypeStaff)
	if err != nil {
		t.Fatalf("activate project 0: %v", err)
	}
	reordered, err := env.svc.ReorderRequests(ctx, orgID, []string{created[2].ID, created[0].ID, created[1].ID}, false)
	if err != nil {
		t.Fatalf("client reorder failed: %v", err)
	}
	if reordered[0].ID != created[0].ID {
		t.Fatalf("expected active request pinned at index 0, got %s", reordered[0].ID)
	}
	if reordered[1].ID != created[2].ID || !reordered[1].ClientReordered {
		t.Fatalf("expected queued request %s moved to index 1 with client_reordered=true, got %+v", created[2].ID, reordered[1])
	}

	// Staff sets schedule date on reordered item -> clears client_reordered
	newStart := "2026-12-07"
	newEnd := "2026-12-12"
	updated, err := env.svc.UpdateRequest(ctx, orgID, created[2].ID, backlog.UpdateRequestInput{
		TargetStartDate: &newStart,
		TargetEndDate:   &newEnd,
	}, true)
	if err != nil {
		t.Fatalf("staff update schedule failed: %v", err)
	}
	if updated.ClientReordered {
		t.Fatalf("expected staff schedule adjustment to clear client_reordered")
	}

	// Server-side pagination check with exclude_cancelled & org_name populated
	page1, total, err := env.svc.ListRequests(ctx, backlog.ListRequestsFilter{
		OrgID:            orgID,
		ExcludeCancelled: true,
		Sort:             "schedule_asc",
		Offset:           0,
		Limit:            2,
	})
	if err != nil || total != 3 || len(page1) != 2 {
		t.Fatalf("expected total=3, len=2, got total=%d len=%d err=%v", total, len(page1), err)
	}
	if page1[0].OrgName == "" {
		t.Fatalf("expected org_name populated on listed requests")
	}
}

func TestPerFeatureTimelineAndCustomStudioPalette(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	orgID, userID := createTestOrg(t, env.db, 2)

	// Create request with empty project-level Kind (derived from features), glassmorphic/custom style, 3 colors & initial features
	created, err := env.svc.CreateRequest(ctx, orgID, userID, "Client", backlog.CreateRequestInput{
		Title:          "Aplikasi Web / SaaS",
		Description:    "Portal analitik klien dengan billing dan kontrol modul per fitur.",
		Priority:       backlog.PriorityHigh,
		UIStyle:        backlog.UIStyleCustom,
		UIStyleNote:    "Neubrutalism bersih dengan sudut tegas",
		ColorTheme:     "#0f172a",
		SecondaryColor: "#1e293b",
		AccentColor:    "#38bdf8",
		RoadmapItems: []backlog.RoadmapItem{
			{Title: "Autentikasi SSO", Kind: backlog.KindIntegration, Description: "Login Google Workspace", Done: true},
			{Title: "Dashboard KPI", Kind: backlog.KindFeature, Description: "Grafik pertumbuhan bulanan"},
		},
	})
	if err != nil {
		t.Fatalf("CreateRequest with 3-color studio failed: %v", err)
	}
	if created.Kind != backlog.KindIntegration {
		t.Fatalf("expected derived kind integration, got %s", created.Kind)
	}
	if created.UIStyle != backlog.UIStyleCustom || created.SecondaryColor != "#1e293b" || created.AccentColor != "#38bdf8" {
		t.Fatalf("expected custom style & 3 colors, got %+v", created)
	}
	if len(created.RoadmapItems) != 2 || created.RoadmapItems[0].Done {
		t.Fatalf("expected 2 uncompleted initial features, got %+v", created.RoadmapItems)
	}

	// Staff updates independent timelines per feature -> invalid range must fail
	badItems := append([]backlog.RoadmapItem{}, created.RoadmapItems...)
	badItems[0].StartDate = "2026-12-10"
	badItems[0].EndDate = "2026-12-05"
	if _, err := env.svc.UpdateRoadmap(ctx, orgID, created.ID, badItems, true); err != backlog.ErrInvalidScheduleDates {
		t.Fatalf("expected ErrInvalidScheduleDates for inverted feature dates, got %v", err)
	}

	// Valid independent per-feature timelines -> rolls up to parent target_start_date & target_end_date
	validItems := append([]backlog.RoadmapItem{}, created.RoadmapItems...)
	validItems[0].StartDate = "2026-12-01"
	validItems[0].EndDate = "2026-12-04"
	validItems[1].StartDate = "2026-12-05"
	validItems[1].EndDate = "2026-12-12"
	rolled, err := env.svc.UpdateRoadmap(ctx, orgID, created.ID, validItems, true)
	if err != nil {
		t.Fatalf("UpdateRoadmap with independent feature dates failed: %v", err)
	}
	if rolled.TargetStartDate != "2026-12-01" || rolled.TargetEndDate != "2026-12-12" {
		t.Fatalf("expected rolled-up parent window 2026-12-01..2026-12-12, got %s..%s", rolled.TargetStartDate, rolled.TargetEndDate)
	}
	if rolled.RoadmapItems[0].EndDate != "2026-12-04" || rolled.RoadmapItems[1].StartDate != "2026-12-05" {
		t.Fatalf("expected per-feature timelines preserved, got %+v", rolled.RoadmapItems)
	}
}

func TestRolePermissionsAndApprovalFlow(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	hasPerm := func(perms []string, target string) bool {
		for _, p := range perms {
			if p == target {
				return true
			}
		}
		return false
	}

	staffPerms := core.PermissionsForRole(core.StaffRoleEngineer, "")
	if !hasPerm(staffPerms, core.PermBacklogApprove) || !hasPerm(staffPerms, core.PermBacklogSchedule) {
		t.Fatalf("expected staff engineer to hold approve & schedule permissions, got %v", staffPerms)
	}
	if hasPerm(staffPerms, core.PermBacklogCreate) || hasPerm(staffPerms, core.PermBacklogPrioritize) {
		t.Fatalf("expected staff engineer NOT to hold create/prioritize permissions, got %v", staffPerms)
	}

	clientPerms := core.PermissionsForRole("", core.RoleClientOwner)
	if !hasPerm(clientPerms, core.PermBacklogCreate) || !hasPerm(clientPerms, core.PermBacklogPrioritize) || !hasPerm(clientPerms, core.PermBacklogReview) {
		t.Fatalf("expected client owner to hold create/prioritize/review permissions, got %v", clientPerms)
	}

	ctx := context.Background()
	orgID, userID := createTestOrg(t, env.db, 2)

	req, err := env.svc.CreateRequest(ctx, orgID, userID, "Client", backlog.CreateRequestInput{
		Title:       "Marketplace / E-Commerce",
		Description: "Project klien dengan dua fitur awal untuk verifikasi permission.",
		Priority:    backlog.PriorityNormal,
		RoadmapItems: []backlog.RoadmapItem{
			{Title: "Katalog Produk", Kind: backlog.KindFeature, Description: "Daftar SKU dan filter"},
			{Title: "Integrasi Pembayaran", Kind: backlog.KindIntegration, Description: "Virtual account"},
		},
	})
	if err != nil {
		t.Fatalf("create request: %v", err)
	}

	// Staff CAN add agreed features (with optional schedule dates), while still forbidden from reordering/deleting client scope
	withStaffFeature, err := env.svc.AddRoadmapItem(ctx, orgID, req.ID, backlog.AddRoadmapItemInput{
		Title:       "Laporan Harian",
		Kind:        backlog.KindFeature,
		Description: "Rekap penjualan harian hasil diskusi klien.",
		StartDate:   "2026-12-01",
		EndDate:     "2026-12-04",
	}, true)
	if err != nil {
		t.Fatalf("expected staff AddRoadmapItem to succeed, got %v", err)
	}
	if len(withStaffFeature.RoadmapItems) != 3 || withStaffFeature.RoadmapItems[2].Title != "Laporan Harian" || withStaffFeature.TargetStartDate != "2026-12-01" || withStaffFeature.TargetEndDate != "2026-12-04" {
		t.Fatalf("unexpected staff-added roadmap item/rollup: %+v", withStaffFeature)
	}

	// Staff must NOT reorder requests, or delete/reorder features
	if _, err := env.svc.ReorderRequests(ctx, orgID, []string{req.ID}, true); err != backlog.ErrStaffScopeMutationForbidden {
		t.Fatalf("expected ErrStaffScopeMutationForbidden for staff ReorderRequests, got %v", err)
	}
	if _, err := env.svc.UpdateRoadmap(ctx, orgID, req.ID, []backlog.RoadmapItem{withStaffFeature.RoadmapItems[1], withStaffFeature.RoadmapItems[0], withStaffFeature.RoadmapItems[2]}, true); err != backlog.ErrStaffScopeMutationForbidden {
		t.Fatalf("expected ErrStaffScopeMutationForbidden when staff reorders roadmap items, got %v", err)
	}
	if _, err := env.svc.UpdateRoadmap(ctx, orgID, req.ID, []backlog.RoadmapItem{withStaffFeature.RoadmapItems[0]}, true); err != backlog.ErrStaffScopeMutationForbidden {
		t.Fatalf("expected ErrStaffScopeMutationForbidden when staff removes a roadmap item, got %v", err)
	}

	// Staff approves request via inbox -> planned: populates ConfirmedAt cleanly
	approved, err := env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusPlanned}, "staff_1", "FDE Lead", backlog.ActorTypeStaff)
	if err != nil {
		t.Fatalf("staff approval transition failed: %v", err)
	}
	if approved.ConfirmedAt == nil || approved.ConfirmedByName != "FDE Lead" {
		t.Fatalf("expected staff approval to set ConfirmedAt & ConfirmedByName, got confirmedAt=%v by=%s", approved.ConfirmedAt, approved.ConfirmedByName)
	}
}

func TestEvergreenRecurringRoadmapAndReadState(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	orgID, userID := createTestOrg(t, env.db, 2)

	req, err := env.svc.CreateRequest(ctx, orgID, userID, "Client", backlog.CreateRequestInput{
		Title:       "Portal Recurring",
		Description: "Project recurring berkelanjutan dengan riwayat fitur dibaca klien.",
		Priority:    backlog.PriorityNormal,
		RoadmapItems: []backlog.RoadmapItem{
			{Title: "Fitur Awal 1", Kind: backlog.KindFeature},
			{Title: "Fitur Awal 2", Kind: backlog.KindImprovement},
		},
	})
	if err != nil {
		t.Fatalf("create request: %v", err)
	}

	// Move to active -> in_review -> done
	_, _ = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusPlanned}, "staff_1", "FDE", backlog.ActorTypeStaff)
	_, _ = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusActive}, "staff_1", "FDE", backlog.ActorTypeStaff)
	_, _ = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusInReview}, "staff_1", "FDE", backlog.ActorTypeStaff)
	doneReq, err := env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusDone}, userID, "Client", backlog.ActorTypeClient)
	if err != nil || doneReq.Status != backlog.StatusDone {
		t.Fatalf("transition to done failed: %v", err)
	}

	// Client adds a new feature when done -> project stays alive (reactivates to active since StartedAt != nil)
	reactivated, err := env.svc.AddRoadmapItem(ctx, orgID, req.ID, backlog.AddRoadmapItemInput{
		Title: "Fitur Recurring Tahap 2",
		Kind:  backlog.KindFeature,
	}, false)
	if err != nil {
		t.Fatalf("client AddRoadmapItem on done project failed: %v", err)
	}
	if reactivated.Status != backlog.StatusActive || reactivated.DoneAt != nil || len(reactivated.RoadmapItems) != 3 {
		t.Fatalf("expected project to reactivate cleanly with 3 items, got status=%s doneAt=%v len=%d", reactivated.Status, reactivated.DoneAt, len(reactivated.RoadmapItems))
	}

	// Staff completes item 0 -> ClientReadAt must be empty initially
	reactivated.RoadmapItems[0].Done = true
	completedOne, err := env.svc.UpdateRoadmap(ctx, orgID, req.ID, reactivated.RoadmapItems, true)
	if err != nil {
		t.Fatalf("staff UpdateRoadmap mark done failed: %v", err)
	}
	if !completedOne.RoadmapItems[0].Done || completedOne.RoadmapItems[0].ClientReadAt != "" {
		t.Fatalf("expected newly completed item to have empty ClientReadAt, got %+v", completedOne.RoadmapItems[0])
	}

	// Client marks item 0 as read
	marked, err := env.svc.MarkRoadmapItemsRead(ctx, orgID, req.ID, []string{completedOne.RoadmapItems[0].ID})
	if err != nil {
		t.Fatalf("MarkRoadmapItemsRead failed: %v", err)
	}
	readAt := marked.RoadmapItems[0].ClientReadAt
	if readAt == "" {
		t.Fatalf("expected ClientReadAt populated after MarkRoadmapItemsRead")
	}

	// Subsequent staff UpdateRoadmap completes item 1 -> item 0 keeps ClientReadAt, item 1 stays unread
	marked.RoadmapItems[1].Done = true
	completedTwo, err := env.svc.UpdateRoadmap(ctx, orgID, req.ID, marked.RoadmapItems, true)
	if err != nil {
		t.Fatalf("staff UpdateRoadmap complete item 1 failed: %v", err)
	}
	if completedTwo.RoadmapItems[0].ClientReadAt != readAt {
		t.Fatalf("expected existing ClientReadAt preserved (%s), got %s", readAt, completedTwo.RoadmapItems[0].ClientReadAt)
	}
	if !completedTwo.RoadmapItems[1].Done || completedTwo.RoadmapItems[1].ClientReadAt != "" {
		t.Fatalf("expected newly completed item 1 to stay unread, got %+v", completedTwo.RoadmapItems[1])
	}

	// Cancelled project still forbids client AddRoadmapItem and UpdateRoadmap
	_, _ = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusParked}, "staff_1", "FDE", backlog.ActorTypeStaff)
	_, _ = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusPlanned}, "staff_1", "FDE", backlog.ActorTypeStaff)
	_, err = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusCancelled}, userID, "Client", backlog.ActorTypeClient)
	if err != nil {
		t.Fatalf("transition to cancelled failed: %v", err)
	}
	if _, err := env.svc.AddRoadmapItem(ctx, orgID, req.ID, backlog.AddRoadmapItemInput{Title: "Ditolak"}, false); err != backlog.ErrOnlyInboxEditable {
		t.Fatalf("expected ErrOnlyInboxEditable on cancelled AddRoadmapItem, got %v", err)
	}
	if _, err := env.svc.UpdateRoadmap(ctx, orgID, req.ID, completedTwo.RoadmapItems, false); err != backlog.ErrOnlyInboxEditable {
		t.Fatalf("expected ErrOnlyInboxEditable on cancelled UpdateRoadmap, got %v", err)
	}
}

// BE-01: Konsultasi per project aktif, hangus saat dijadwalkan/brief, dan konversi ke project planned
func TestConsultationFlowAndQuotaPerActiveSlot(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	orgID, userID := createTestOrg(t, env.db, 1)
	otherOrgID, _ := createTestOrg(t, env.db, 1)

	// 1. Create & cancel while still requested
	c1, err := env.svc.CreateConsultation(ctx, orgID, userID, "Owner", backlog.CreateConsultationInput{
		BusinessProblem: "Stok antar cabang sering selisih dan pencatatan masih manual di spreadsheet.",
		DesiredOutcome:  "Laporan stok real-time per cabang dan notifikasi stok menipis.",
		PreferredMode:   backlog.ConsultationModeWritten,
	})
	if err != nil {
		t.Fatalf("create consultation 1: %v", err)
	}
	if c1.Status != backlog.ConsultationStatusRequested {
		t.Fatalf("expected requested, got status=%s", c1.Status)
	}

	// Cross-tenant lookup must return ErrConsultationNotFound
	if _, err := env.svc.GetConsultation(ctx, otherOrgID, c1.ID); err != backlog.ErrConsultationNotFound {
		t.Fatalf("expected ErrConsultationNotFound across tenant, got %v", err)
	}

	// Cancel before scheduled
	if _, err := env.svc.CancelConsultation(ctx, orgID, c1.ID); err != nil {
		t.Fatalf("cancel requested consultation: %v", err)
	}

	// 2. Create c2 & c3 without any consultation quota limit, then staff schedules & sends brief
	c2, err := env.svc.CreateConsultation(ctx, orgID, userID, "Owner", backlog.CreateConsultationInput{
		BusinessProblem:   "Kasir cabang sering lambat saat jam ramai dan struk perlu sinkron dengan pembukuan.",
		DesiredOutcome:    "POS cepat dengan sinkronisasi jurnal otomatis harian.",
		TargetDeadline:    "Akhir kuartal ini",
		PreferredMode:     backlog.ConsultationModeCall,
		PreferredTimeNote: "Selasa siang 13:00-15:00",
	})
	if err != nil {
		t.Fatalf("create consultation 2: %v", err)
	}
	if _, err := env.svc.CreateConsultation(ctx, orgID, userID, "Owner", backlog.CreateConsultationInput{
		BusinessProblem: "Pengajuan konsultasi kedua tetap diperbolehkan tanpa batas kuota.",
		DesiredOutcome:  "Konsultasi kedua berhasil dibuat.",
	}); err != nil {
		t.Fatalf("expected 2nd active consultation to succeed without quota limit, got %v", err)
	}

	sched, err := env.svc.ScheduleConsultation(ctx, c2.ID, "staff_1", "Engineer Lead", backlog.ScheduleConsultationInput{
		ScheduledNote: "Diskusi via Google Meet Selasa 14:00 WIB",
	})
	if err != nil || sched.Status != backlog.ConsultationStatusScheduled {
		t.Fatalf("schedule consultation failed: %+v err=%v", sched, err)
	}

	briefReady, err := env.svc.SubmitConsultationBrief(ctx, c2.ID, "staff_1", "Engineer Lead", backlog.SubmitBriefInput{
		BriefTitle:          "Sistem POS & Sinkron Pembukuan",
		BriefSummary:        "Aplikasi kasir multi-cabang dengan mode offline ringan dan ekspor jurnal harian otomatis.",
		OpenDecisions:       "Pilih format printer thermal 58mm atau 80mm.",
		AcceptanceCriteria:  "Transaksi selesai < 2 detik dan rekap harian cocok dengan kas.",
		PreliminaryEstimate: "3-4 minggu (bertahap)",
		ProposedRoadmap: []backlog.RoadmapItem{
			{Title: "Modul Kasir Cepat", Kind: backlog.KindFeature},
			{Title: "Rekap Jurnal Harian", Kind: backlog.KindIntegration},
		},
	})
	if err != nil || briefReady.Status != backlog.ConsultationStatusBriefReady {
		t.Fatalf("submit brief failed: %+v err=%v", briefReady, err)
	}

	// Client approves brief -> automatically creates planned project with origin=consultation & original problem
	approved, err := env.svc.ApproveConsultationBrief(ctx, orgID, c2.ID, userID, "Owner")
	if err != nil {
		t.Fatalf("approve brief failed: %v", err)
	}
	if approved.Consultation.Status != backlog.ConsultationStatusConverted {
		t.Fatalf("expected consultation converted, got %s", approved.Consultation.Status)
	}
	if approved.Request.Origin != backlog.OriginConsultation || approved.Request.Status != backlog.StatusPlanned {
		t.Fatalf("expected planned project with origin=consultation, got origin=%s status=%s", approved.Request.Origin, approved.Request.Status)
	}
	if approved.Request.OriginalProblemText == "" || len(approved.Request.RoadmapItems) != 2 {
		t.Fatalf("expected original_problem_text & 2 decomposed items, got %+v", approved.Request)
	}
}

// BE-02: Edit langsung di inbox vs wajib Change Request setelah keluar inbox
func TestEditInInboxAndMandatoryChangeRequestFlow(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	orgID, userID := createTestOrg(t, env.db, 2)

	req, err := env.svc.CreateRequest(ctx, orgID, userID, "Client", backlog.CreateRequestInput{
		Title:       "Portal Klinik",
		Description: "Pemesanan jadwal dokter dan rekam medis ringkas.",
		RoadmapItems: []backlog.RoadmapItem{
			{Title: "Booking Dokter", Kind: backlog.KindFeature},
			{Title: "Notifikasi WA", Kind: backlog.KindIntegration},
		},
	})
	if err != nil {
		t.Fatalf("create request: %v", err)
	}

	// 1. In inbox: direct feature edit & delete succeed
	newFeatTitle := "Booking Jadwal Poli"
	updated, err := env.svc.UpdateRoadmapItem(ctx, orgID, req.ID, req.RoadmapItems[0].ID, backlog.UpdateRoadmapItemInput{
		Title: &newFeatTitle,
	}, false)
	if err != nil || updated.RoadmapItems[0].Title != newFeatTitle {
		t.Fatalf("expected direct inbox feature edit to succeed, got err=%v", err)
	}
	afterDel, err := env.svc.DeleteRoadmapItem(ctx, orgID, req.ID, updated.RoadmapItems[1].ID)
	if err != nil || len(afterDel.RoadmapItems) != 1 {
		t.Fatalf("expected direct inbox feature delete to succeed, got len=%d err=%v", len(afterDel.RoadmapItems), err)
	}

	// Move to planned
	_, err = env.svc.TransitionStatus(ctx, orgID, req.ID, backlog.TransitionInput{ToStatus: backlog.StatusPlanned}, "staff_1", "FDE", backlog.ActorTypeStaff)
	if err != nil {
		t.Fatalf("transition to planned: %v", err)
	}

	// 2. Out of inbox: direct feature edit/delete MUST be blocked
	attemptTitle := "Bypass Edit"
	if _, err := env.svc.UpdateRoadmapItem(ctx, orgID, req.ID, afterDel.RoadmapItems[0].ID, backlog.UpdateRoadmapItemInput{Title: &attemptTitle}, false); err != backlog.ErrChangeRequestRequired {
		t.Fatalf("expected ErrChangeRequestRequired for direct feature edit in planned, got %v", err)
	}
	if _, err := env.svc.DeleteRoadmapItem(ctx, orgID, req.ID, afterDel.RoadmapItems[0].ID); err != backlog.ErrChangeRequestRequired {
		t.Fatalf("expected ErrChangeRequestRequired for direct feature delete in planned, got %v", err)
	}

	// 3. Submit Change Request for feature edit
	cr, err := env.svc.CreateChangeRequest(ctx, orgID, req.ID, userID, "Client", backlog.CreateChangeRequestInput{
		TargetType:          backlog.ChangeTargetFeature,
		TargetItemID:        afterDel.RoadmapItems[0].ID,
		Action:              backlog.ChangeActionEdit,
		ProposedTitle:       "Booking Poli & Lab",
		ProposedDescription: "Tambahkan pilihan poli laboratorium.",
		Reason:              "Klinik baru membuka layanan cek darah minggu depan.",
	})
	if err != nil {
		t.Fatalf("create change request: %v", err)
	}

	// Duplicate pending CR on same target must fail
	if _, err := env.svc.CreateChangeRequest(ctx, orgID, req.ID, userID, "Client", backlog.CreateChangeRequestInput{
		TargetType:    backlog.ChangeTargetFeature,
		TargetItemID:  afterDel.RoadmapItems[0].ID,
		Action:        backlog.ChangeActionEdit,
		ProposedTitle: "Duplikat",
		Reason:        "Alasan duplikat untuk mengetes anti-spam.",
	}); err != backlog.ErrDuplicatePendingChange {
		t.Fatalf("expected ErrDuplicatePendingChange, got %v", err)
	}

	// Staff approves change request -> applies update to roadmap item
	reviewed, err := env.svc.ReviewChangeRequest(ctx, cr.ID, "staff_1", "FDE Lead", backlog.ReviewChangeRequestInput{
		Decision:   backlog.ChangeStatusApproved,
		ReviewNote: "Disetujui, lingkup masih masuk jadwal minggu ini.",
	})
	if err != nil || reviewed.Status != backlog.ChangeStatusApproved {
		t.Fatalf("review change request failed: %+v err=%v", reviewed, err)
	}
	reloaded, _ := env.svc.GetRequest(ctx, orgID, req.ID)
	if reloaded.RoadmapItems[0].Title != "Booking Poli & Lab" {
		t.Fatalf("expected approved change request to mutate feature title, got %s", reloaded.RoadmapItems[0].Title)
	}
}

// BE-03: Fitur selesai immutable permanen & AddRoadmapItem tidak boleh bypass active_slot_limit
func TestCompletedFeatureImmutableAndDoneReopenSlotGuard(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	orgID, userID := createTestOrg(t, env.db, 1) // Strictly 1 active slot

	reqA, _ := env.svc.CreateRequest(ctx, orgID, userID, "Client", backlog.CreateRequestInput{
		Title:       "Project A",
		Description: "Project pertama yang akan diselesaikan.",
		RoadmapItems: []backlog.RoadmapItem{
			{Title: "Fitur Selesai A", Kind: backlog.KindFeature},
		},
	})
	reqB, _ := env.svc.CreateRequest(ctx, orgID, userID, "Client", backlog.CreateRequestInput{
		Title:       "Project B",
		Description: "Project kedua yang mengambil slot aktif.",
	})

	// Complete Project A (including its feature)
	_, _ = env.svc.TransitionStatus(ctx, orgID, reqA.ID, backlog.TransitionInput{ToStatus: backlog.StatusPlanned}, "staff_1", "FDE", backlog.ActorTypeStaff)
	_, _ = env.svc.TransitionStatus(ctx, orgID, reqA.ID, backlog.TransitionInput{ToStatus: backlog.StatusActive}, "staff_1", "FDE", backlog.ActorTypeStaff)
	reqA, _ = env.svc.UpdateRoadmapItem(ctx, orgID, reqA.ID, reqA.RoadmapItems[0].ID, backlog.UpdateRoadmapItemInput{
		Status: ptrStr(backlog.ItemStatusDone),
	}, true)
	_, _ = env.svc.TransitionStatus(ctx, orgID, reqA.ID, backlog.TransitionInput{ToStatus: backlog.StatusInReview}, "staff_1", "FDE", backlog.ActorTypeStaff)
	_, _ = env.svc.TransitionStatus(ctx, orgID, reqA.ID, backlog.TransitionInput{ToStatus: backlog.StatusDone}, userID, "Client", backlog.ActorTypeClient)

	// Activate Project B -> 1/1 active slot used
	_, _ = env.svc.TransitionStatus(ctx, orgID, reqB.ID, backlog.TransitionInput{ToStatus: backlog.StatusPlanned}, "staff_1", "FDE", backlog.ActorTypeStaff)
	_, err := env.svc.TransitionStatus(ctx, orgID, reqB.ID, backlog.TransitionInput{ToStatus: backlog.StatusActive}, "staff_1", "FDE", backlog.ActorTypeStaff)
	if err != nil {
		t.Fatalf("activate Project B failed: %v", err)
	}

	// Client tries to add feature to done Project A while slot is full -> MUST NOT become active (must go to planned)
	reopenedA, err := env.svc.AddRoadmapItem(ctx, orgID, reqA.ID, backlog.AddRoadmapItemInput{
		Title: "Fitur Tambahan Setelah Selesai",
		Kind:  backlog.KindFeature,
	}, false)
	if err != nil {
		t.Fatalf("AddRoadmapItem on done project failed: %v", err)
	}
	if reopenedA.Status != backlog.StatusPlanned {
		t.Fatalf("expected AddRoadmapItem on done project with full slot to stay in planned, got %s", reopenedA.Status)
	}
	activeCount, _ := env.repo.CountActiveRequests(ctx, nil, orgID)
	if activeCount != 1 {
		t.Fatalf("SLOT BYPASS DETECTED: expected activeCount=1, got %d", activeCount)
	}

	// Client tries Change Request to edit or remove the already-completed feature -> MUST be rejected as immutable
	if _, err := env.svc.CreateChangeRequest(ctx, orgID, reqA.ID, userID, "Client", backlog.CreateChangeRequestInput{
		TargetType:    backlog.ChangeTargetFeature,
		TargetItemID:  reqA.RoadmapItems[0].ID,
		Action:        backlog.ChangeActionEdit,
		ProposedTitle: "Daur Ulang Fitur Lama",
		Reason:        "Mencoba mengubah fitur yang sudah selesai.",
	}); err != backlog.ErrCompletedItemImmutable {
		t.Fatalf("expected ErrCompletedItemImmutable on editing done feature via CR, got %v", err)
	}
	if _, err := env.svc.CreateChangeRequest(ctx, orgID, reqA.ID, userID, "Client", backlog.CreateChangeRequestInput{
		TargetType:   backlog.ChangeTargetFeature,
		TargetItemID: reqA.RoadmapItems[0].ID,
		Action:       backlog.ChangeActionRemove,
		Reason:       "Mencoba menghapus fitur yang sudah selesai.",
	}); err != backlog.ErrCompletedItemImmutable {
		t.Fatalf("expected ErrCompletedItemImmutable on removing done feature via CR, got %v", err)
	}
}

func ptrStr(s string) *string {
	return &s
}

func TestWrittenDiscoveryDraftSubmitClarifyAndConvert(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	orgID, userID := createTestOrg(t, env.db, 1)
	otherOrgID, _ := createTestOrg(t, env.db, 1)

	// 1. Create draft & autosave -> must NOT consume quota
	draft, err := env.svc.CreateConsultationDraft(ctx, orgID, userID, "Budi", backlog.SaveConsultationDraftInput{
		FormSchemaVersion: "v1",
		CurrentStep:       "A",
		DiscoveryAnswers: map[string]any{
			"business_name": "PT Sumber Makmur",
			"industry":      "F&B",
		},
	})
	if err != nil {
		t.Fatalf("create draft failed: %v", err)
	}
	if draft.Status != backlog.ConsultationStatusDraft {
		t.Fatalf("expected draft status, got %s", draft.Status)
	}

	// Cross-tenant draft lookup & update must return ErrConsultationNotFound
	if _, err := env.svc.GetConsultation(ctx, otherOrgID, draft.ID); err != backlog.ErrConsultationNotFound {
		t.Fatalf("expected ErrConsultationNotFound across tenant, got %v", err)
	}
	if _, err := env.svc.UpdateConsultationDraft(ctx, otherOrgID, draft.ID, backlog.SaveConsultationDraftInput{
		CurrentStep: "B",
	}); err != backlog.ErrConsultationNotFound {
		t.Fatalf("expected ErrConsultationNotFound on cross-tenant draft update, got %v", err)
	}

	// Autosave update merges answers & preserves existing keys
	updatedDraft, err := env.svc.UpdateConsultationDraft(ctx, orgID, draft.ID, backlog.SaveConsultationDraftInput{
		CurrentStep: "C",
		DiscoveryAnswers: map[string]any{
			"what_you_sell":     "Kopi dan pastry untuk pelanggan kafe",
			"employee_count":    "21 sampai 50",
			"contact_name_role": "Budi - Pemilik",
		},
	})
	if err != nil {
		t.Fatalf("update draft failed: %v", err)
	}
	if updatedDraft.DiscoveryAnswers["business_name"] != "PT Sumber Makmur" || updatedDraft.CurrentStep != "C" {
		t.Fatalf("expected merged answers & step C, got %+v step=%s", updatedDraft.DiscoveryAnswers, updatedDraft.CurrentStep)
	}

	// 2. Submit incomplete draft -> rejected
	if _, err := env.svc.SubmitConsultation(ctx, orgID, draft.ID, userID, "Budi", backlog.SaveConsultationDraftInput{}); err != backlog.ErrConsultationInvalidState {
		t.Fatalf("expected ErrConsultationInvalidState on incomplete submit, got %v", err)
	}

	// 3. Submit complete 10-field discovery form -> status=submitted, quota reserved
	uploadedAssetID := uuid.NewString()
	now := time.Now().UTC()
	if err := env.db.Create(&core.Asset{
		ID:           uploadedAssetID,
		OrgID:        orgID,
		RequestRef:   draft.ID,
		Category:     core.AssetCategoryClientReference,
		OriginalName: "sop-gudang.pdf",
		StorageKey:   "assets/test/sop-gudang.pdf",
		MimeType:     "application/pdf",
		SizeBytes:    20480,
		UploadedByID: userID,
		Status:       core.AssetStatusActive,
		ExpiresAt:    now.Add(30 * 24 * time.Hour),
		DBPurgeAt:    now.Add(180 * 24 * time.Hour),
		CreatedAt:    now,
	}).Error; err != nil {
		t.Fatalf("seed core_assets row failed: %v", err)
	}

	submitted, err := env.svc.SubmitConsultation(ctx, orgID, draft.ID, userID, "Budi", backlog.SaveConsultationDraftInput{
		CurrentStep: "L",
		DiscoveryAnswers: map[string]any{
			"main_problem":        "Stok bahan baku di 4 outlet sering selisih karena dicatat manual.",
			"expected_outcomes":   []string{"Kontrol stok lebih baik", "Hemat waktu"},
			"selected_processes":  []string{"Stok dan gudang", "Penjualan dan pemesanan"},
			"sop_documents": []map[string]any{
				{
					"asset_id":      uploadedAssetID,
					"original_name": "sop-gudang.pdf",
					"mime_type":     "application/pdf",
					"size_bytes":    20480,
				},
			},
			"process_details": map[string]any{
				"Stok dan gudang": map[string]any{
					"sample_files": []map[string]any{
						{
							"asset_id":      "asset-proc-img-1",
							"original_name": "kartu-stok.webp",
							"mime_type":     "image/webp",
							"size_bytes":    12345,
						},
					},
				},
			},
			"consent_brief_usage": true,
			"consent_no_secrets":  true,
		},
	})
	if err != nil {
		t.Fatalf("submit consultation failed: %v", err)
	}
	if submitted.Status != backlog.ConsultationStatusSubmitted || submitted.SubmittedAt == nil {
		t.Fatalf("expected submitted status with SubmittedAt, got status=%s submittedAt=%v", submitted.Status, submitted.SubmittedAt)
	}

	// 4. Clarification rounds: Round 1 & Round 2 allowed, Round 3 rejected
	r1, err := env.svc.RequestConsultationClarification(ctx, submitted.ID, "staff_1", "Dimas", backlog.RequestClarificationInput{
		Questions: []backlog.ClarificationQuestionInput{
			{StepKey: "D", Question: "Apakah 4 outlet memakai gudang pusat yang sama?", Reason: "Menentukan struktur transfer stok antar outlet."},
		},
	})
	if err != nil || r1.Status != backlog.ConsultationStatusNeedsClarification || len(r1.ClarificationRounds) != 1 {
		t.Fatalf("round 1 clarification failed: %+v err=%v", r1, err)
	}

	q1ID := r1.ClarificationRounds[0].Questions[0].ID
	ans1, err := env.svc.AnswerConsultationClarification(ctx, orgID, submitted.ID, userID, "Budi", backlog.AnswerClarificationInput{
		Answers: map[string]string{q1ID: "Ya, semua outlet mengambil bahan dari 1 gudang pusat."},
	})
	if err != nil || ans1.Status != backlog.ConsultationStatusSubmitted {
		t.Fatalf("answer round 1 failed: %+v err=%v", ans1, err)
	}

	r2, err := env.svc.RequestConsultationClarification(ctx, submitted.ID, "staff_1", "Dimas", backlog.RequestClarificationInput{
		Questions: []backlog.ClarificationQuestionInput{
			{StepKey: "E", Question: "Apakah kasir sudah memakai POS tertentu?", Reason: "Memastikan format ekspor penjualan harian."},
		},
	})
	if err != nil || len(r2.ClarificationRounds) != 2 {
		t.Fatalf("round 2 clarification failed: %+v err=%v", r2, err)
	}
	q2ID := r2.ClarificationRounds[1].Questions[0].ID
	if _, err := env.svc.AnswerConsultationClarification(ctx, orgID, submitted.ID, userID, "Budi", backlog.AnswerClarificationInput{
		Answers: map[string]string{q2ID: "Pakai POS standar yang bisa ekspor CSV."},
	}); err != nil {
		t.Fatalf("answer round 2 failed: %v", err)
	}

	if _, err := env.svc.RequestConsultationClarification(ctx, submitted.ID, "staff_1", "Dimas", backlog.RequestClarificationInput{
		Questions: []backlog.ClarificationQuestionInput{
			{StepKey: "G", Question: "Pertanyaan ke-3 melebihi batas", Reason: "Harus ditolak."},
		},
	}); err != backlog.ErrConsultationMaxClarifications {
		t.Fatalf("expected ErrConsultationMaxClarifications on round 3, got %v", err)
	}

	// 5. Submit simplified brief (without scheduled_note or acceptance_criteria) & approve -> converted project
	briefReady, err := env.svc.SubmitConsultationBrief(ctx, submitted.ID, "staff_1", "Dimas", backlog.SubmitBriefInput{
		BriefTitle:          "Sistem Stok & Gudang Pusat F&B",
		BriefSummary:        "Aplikasi stok gudang pusat dan distribusi ke 4 outlet dengan ekspor POS harian.",
		OpenDecisions:       "Hipotesis awal menggunakan impor CSV harian dari POS.",
		PreliminaryEstimate: "3 minggu",
		ProposedRoadmap: []backlog.RoadmapItem{
			{Title: "Master Bahan & Gudang Pusat", Kind: backlog.KindFeature},
			{Title: "Distribusi Outlet & Selisih Stok", Kind: backlog.KindFeature},
		},
	})
	if err != nil || briefReady.Status != backlog.ConsultationStatusBriefReady {
		t.Fatalf("submit simplified brief failed: %+v err=%v", briefReady, err)
	}

	approved, err := env.svc.ApproveConsultationBrief(ctx, orgID, submitted.ID, userID, "Budi")
	if err != nil {
		t.Fatalf("approve simplified brief failed: %v", err)
	}
	if approved.Consultation.Status != backlog.ConsultationStatusConverted || approved.Request.Status != backlog.StatusPlanned || approved.Request.Origin != backlog.OriginConsultation {
		t.Fatalf("unexpected conversion result: consult=%s reqStatus=%s origin=%s", approved.Consultation.Status, approved.Request.Status, approved.Request.Origin)
	}
	if !strings.Contains(approved.Request.OriginalProblemText, "PT Sumber Makmur") || !strings.Contains(approved.Request.OriginalProblemText, "Stok dan gudang") {
		t.Fatalf("expected OriginalProblemText to preserve discovery metadata, got: %s", approved.Request.OriginalProblemText)
	}
	if !strings.Contains(approved.Request.OriginalProblemText, "sop-gudang.pdf") || !strings.Contains(approved.Request.OriginalProblemText, "kartu-stok.webp") {
		t.Fatalf("expected OriginalProblemText to preserve permanent attachment text log, got: %s", approved.Request.OriginalProblemText)
	}
	if len(approved.Request.ReferenceMedia) != 2 {
		t.Fatalf("expected 2 reference_media items transferred to request, got %+v", approved.Request.ReferenceMedia)
	}
	if approved.Request.ReferenceMedia[0].OriginalName != "sop-gudang.pdf" || approved.Request.ReferenceMedia[0].GroupLabel != "Dokumen SOP & laporan" {
		t.Fatalf("unexpected first reference_media item: %+v", approved.Request.ReferenceMedia[0])
	}
	var relinkedAsset core.Asset
	if err := env.db.Where("id = ?", uploadedAssetID).First(&relinkedAsset).Error; err != nil {
		t.Fatalf("query relinked asset failed: %v", err)
	}
	if relinkedAsset.RequestRef != approved.Request.ID || relinkedAsset.RequestTitleSnapshot != approved.Request.Title {
		t.Fatalf("expected core_assets relinked to request %s (%s), got ref=%s title=%s", approved.Request.ID, approved.Request.Title, relinkedAsset.RequestRef, relinkedAsset.RequestTitleSnapshot)
	}
}

func TestMultiDeveloperPassiveFeatureAttribution(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	orgID, clientID := createTestOrg(t, env.db, 1)

	devAID := uuid.NewString()
	devBID := uuid.NewString()
	now := time.Now().UTC()
	for _, dev := range []core.User{
		{ID: devAID, Email: "dev-a-" + devAID[:8] + "@gilabs.id", Name: "Dev A", PasswordHash: "hash", StaffRole: core.StaffRoleEngineer, CreatedAt: now, UpdatedAt: now},
		{ID: devBID, Email: "dev-b-" + devBID[:8] + "@gilabs.id", Name: "Dev B", PasswordHash: "hash", StaffRole: core.StaffRoleEngineer, CreatedAt: now, UpdatedAt: now},
	} {
		if err := env.db.Create(&dev).Error; err != nil {
			t.Fatalf("failed to seed developer %s: %v", dev.Name, err)
		}
	}

	req, err := env.svc.CreateRequest(ctx, orgID, clientID, "Klien MultiDev", backlog.CreateRequestInput{
		Title:       "Platform Billing & Reporting",
		Description: "Membuat modul invoice dan ekspor laporan bulanan.",
		Kind:        backlog.KindFeature,
		RoadmapItems: []backlog.RoadmapItem{
			{Title: "Fitur 1: Generate Invoice PDF", Description: "Render PDF tagihan otomatis", Kind: backlog.KindFeature},
			{Title: "Fitur 2: Ekspor Laporan CSV", Description: "Streaming CSV laporan", Kind: backlog.KindFeature},
		},
	})
	if err != nil {
		t.Fatalf("CreateRequest failed: %v", err)
	}

	ctxDevA := core.WithStaffActor(ctx, core.StaffActor{ID: devAID, Name: "Dev A", Email: "dev-a@gilabs.id", Role: core.StaffRoleEngineer})
	ctxDevB := core.WithStaffActor(ctx, core.StaffActor{ID: devBID, Name: "Dev B", Email: "dev-b@gilabs.id", Role: core.StaffRoleEngineer})

	// 1. Dev A confirms estimate and plans the request
	confirmed, err := env.svc.ConfirmEstimate(ctxDevA, orgID, req.ID, devAID, "Dev A", backlog.ConfirmEstimateInput{
		EstimatedDuration: "5 hari",
		DeveloperNote:     "Pembagian dikerjakan paralel oleh Dev A dan Dev B.",
		RoadmapItems:      req.RoadmapItems,
		AutoPlan:          true,
	})
	if err != nil {
		t.Fatalf("ConfirmEstimate failed: %v", err)
	}

	// 2. Dev B ships Feature 1 via UpdateRoadmap
	itemsForB := append([]backlog.RoadmapItem(nil), confirmed.RoadmapItems...)
	itemsForB[0].Done = true
	itemsForB[0].CompletionNote = "Generator PDF selesai dan lolos uji cetak."
	afterDevB, err := env.svc.UpdateRoadmap(ctxDevB, orgID, req.ID, itemsForB, true)
	if err != nil {
		t.Fatalf("UpdateRoadmap by Dev B failed: %v", err)
	}
	if afterDevB.RoadmapItems[0].CompletedByID != devBID || afterDevB.RoadmapItems[0].CompletedByName != "Dev B" {
		t.Fatalf("expected feature 1 attributed to Dev B, got id=%q name=%q", afterDevB.RoadmapItems[0].CompletedByID, afterDevB.RoadmapItems[0].CompletedByName)
	}

	// 3. Dev A ships Feature 2 via UpdateRoadmapItem
	doneStatus := backlog.ItemStatusDone
	afterDevA, err := env.svc.UpdateRoadmapItem(ctxDevA, orgID, req.ID, afterDevB.RoadmapItems[1].ID, backlog.UpdateRoadmapItemInput{
		Status: &doneStatus,
	}, true)
	if err != nil {
		t.Fatalf("UpdateRoadmapItem by Dev A failed: %v", err)
	}
	if afterDevA.RoadmapItems[0].CompletedByName != "Dev B" || afterDevA.RoadmapItems[1].CompletedByName != "Dev A" {
		t.Fatalf("expected mixed feature attribution [Dev B, Dev A], got [%s, %s]", afterDevA.RoadmapItems[0].CompletedByName, afterDevA.RoadmapItems[1].CompletedByName)
	}

	// 4. Verify passive ledger core_staff_activity_logs recorded exact sequence
	var logs []core.StaffActivityLog
	if err := env.db.Where("project_ref = ?", req.ID).Order("created_at ASC, id ASC").Find(&logs).Error; err != nil {
		t.Fatalf("query activity logs failed: %v", err)
	}
	if len(logs) != 3 {
		t.Fatalf("expected 3 activity log entries (estimate + 2 shipped features), got %d: %+v", len(logs), logs)
	}
	if logs[0].Action != core.ActionRequestEstimateConfirmed || logs[0].ActorID != devAID {
		t.Fatalf("expected log[0] REQUEST_ESTIMATE_CONFIRMED by Dev A, got %+v", logs[0])
	}
	if logs[1].Action != core.ActionFeatureShipped || logs[1].ActorID != devBID || logs[1].ItemTitle != "Fitur 1: Generate Invoice PDF" {
		t.Fatalf("expected log[1] FEATURE_SHIPPED Feature 1 by Dev B, got %+v", logs[1])
	}
	if logs[2].Action != core.ActionFeatureShipped || logs[2].ActorID != devAID || logs[2].ItemTitle != "Fitur 2: Ekspor Laporan CSV" {
		t.Fatalf("expected log[2] FEATURE_SHIPPED Feature 2 by Dev A, got %+v", logs[2])
	}
}

func TestGoogleDriveReferenceMediaValidationAndPersistence(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	orgID, clientID := createTestOrg(t, env.db, 1)

	driveURL := "https://drive.google.com/drive/folders/abc123XYZ?usp=sharing"
	created, err := env.svc.CreateRequest(ctx, orgID, clientID, "Klien Uji", backlog.CreateRequestInput{
		Title:       "Portal dengan Referensi Drive",
		Description: "Aplikasi internal dengan referensi desain dari Google Drive.",
		Kind:        backlog.KindFeature,
		ReferenceMedia: []backlog.ReferenceMediaItem{
			{
				ExternalURL:  driveURL,
				OriginalName: "Referensi Desain Drive",
			},
		},
	})
	if err != nil {
		t.Fatalf("CreateRequest with Google Drive URL failed: %v", err)
	}
	if len(created.ReferenceMedia) != 1 {
		t.Fatalf("expected 1 reference_media item, got %d", len(created.ReferenceMedia))
	}
	if created.ReferenceMedia[0].ExternalURL != driveURL || created.ReferenceMedia[0].Status != core.AssetStatusActive {
		t.Fatalf("unexpected created reference_media[0]: %+v", created.ReferenceMedia[0])
	}

	fetched, err := env.svc.GetRequest(ctx, orgID, created.ID)
	if err != nil {
		t.Fatalf("GetRequest failed: %v", err)
	}
	if len(fetched.ReferenceMedia) != 1 || fetched.ReferenceMedia[0].ExternalURL != driveURL || fetched.ReferenceMedia[0].Status != core.AssetStatusActive {
		t.Fatalf("expected GetRequest to preserve external_url with active status, got %+v", fetched.ReferenceMedia)
	}

	for _, badURL := range []string{
		"javascript:alert(1)",
		"http://drive.google.com/file/d/123",
		"https://evil.example.com/file",
	} {
		_, err := env.svc.CreateRequest(ctx, orgID, clientID, "Klien Uji", backlog.CreateRequestInput{
			Title:       "URL Tidak Valid",
			Description: "Mencoba tautan non-Google Drive yang harus ditolak.",
			Kind:        backlog.KindFeature,
			ReferenceMedia: []backlog.ReferenceMediaItem{
				{ExternalURL: badURL},
			},
		})
		if !errors.Is(err, backlog.ErrInvalidReferenceURL) {
			t.Fatalf("expected ErrInvalidReferenceURL for %q, got %v", badURL, err)
		}
	}
}

func TestAutoCompleteAndReopenProjectFromRoadmap(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}

	ctx := context.Background()
	orgID, clientID := createTestOrg(t, env.db, 1) // 1 active slot limit

	reqA, err := env.svc.CreateRequest(ctx, orgID, clientID, "Klien", backlog.CreateRequestInput{
		Title:       "Project Auto Complete A",
		Description: "Project uji auto-complete saat semua fitur selesai.",
		RoadmapItems: []backlog.RoadmapItem{
			{Title: "Fitur 1", Kind: backlog.KindFeature},
			{Title: "Fitur 2", Kind: backlog.KindFeature},
		},
	})
	if err != nil {
		t.Fatalf("create reqA: %v", err)
	}
	reqB, err := env.svc.CreateRequest(ctx, orgID, clientID, "Klien", backlog.CreateRequestInput{
		Title:       "Project Pengambil Slot B",
		Description: "Project kedua yang mengambil slot aktif.",
		RoadmapItems: []backlog.RoadmapItem{
			{Title: "Fitur B1", Kind: backlog.KindFeature},
		},
	})
	if err != nil {
		t.Fatalf("create reqB: %v", err)
	}

	_, _ = env.svc.TransitionStatus(ctx, orgID, reqA.ID, backlog.TransitionInput{ToStatus: backlog.StatusPlanned}, "staff_1", "FDE", backlog.ActorTypeStaff)
	_, _ = env.svc.TransitionStatus(ctx, orgID, reqA.ID, backlog.TransitionInput{ToStatus: backlog.StatusActive}, "staff_1", "FDE", backlog.ActorTypeStaff)

	// (a) Completing all items via UpdateRoadmap sets StatusDone + DoneAt + history
	itemsDone := append([]backlog.RoadmapItem{}, reqA.RoadmapItems...)
	itemsDone[0].Done = true
	itemsDone[1].Done = true
	completedA, err := env.svc.UpdateRoadmap(ctx, orgID, reqA.ID, itemsDone, true)
	if err != nil {
		t.Fatalf("UpdateRoadmap complete all failed: %v", err)
	}
	if completedA.Status != backlog.StatusDone || completedA.DoneAt == nil {
		t.Fatalf("expected StatusDone and DoneAt populated, got status=%s doneAt=%v", completedA.Status, completedA.DoneAt)
	}

	// Occupy the single active slot with reqB
	_, _ = env.svc.TransitionStatus(ctx, orgID, reqB.ID, backlog.TransitionInput{ToStatus: backlog.StatusPlanned}, "staff_1", "FDE", backlog.ActorTypeStaff)
	if _, err := env.svc.TransitionStatus(ctx, orgID, reqB.ID, backlog.TransitionInput{ToStatus: backlog.StatusActive}, "staff_1", "FDE", backlog.ActorTypeStaff); err != nil {
		t.Fatalf("activate reqB failed: %v", err)
	}

	// (b) Unchecking an item on done reqA while slot is full MUST reopen to StatusPlanned (not StatusActive)
	reopenItems := append([]backlog.RoadmapItem{}, completedA.RoadmapItems...)
	reopenItems[1].Done = false
	reopenedA, err := env.svc.UpdateRoadmap(ctx, orgID, reqA.ID, reopenItems, true)
	if err != nil {
		t.Fatalf("UpdateRoadmap reopen failed: %v", err)
	}
	if reopenedA.Status != backlog.StatusPlanned || reopenedA.DoneAt != nil {
		t.Fatalf("expected reopened project to stay StatusPlanned when slot full, got status=%s doneAt=%v", reopenedA.Status, reopenedA.DoneAt)
	}
	activeCount, _ := env.repo.CountActiveRequests(ctx, nil, orgID)
	if activeCount != 1 {
		t.Fatalf("expected activeCount=1 (no slot bypass), got %d", activeCount)
	}

	// (c) Completing the last item via UpdateRoadmapItem also auto-completes reqB
	completedB, err := env.svc.UpdateRoadmapItem(ctx, orgID, reqB.ID, reqB.RoadmapItems[0].ID, backlog.UpdateRoadmapItemInput{
		Status: ptrStr(backlog.ItemStatusDone),
	}, true)
	if err != nil {
		t.Fatalf("UpdateRoadmapItem complete failed: %v", err)
	}
	if completedB.Status != backlog.StatusDone || completedB.DoneAt == nil {
		t.Fatalf("expected reqB to auto-complete via UpdateRoadmapItem, got status=%s doneAt=%v", completedB.Status, completedB.DoneAt)
	}
}

func TestConsultationClarificationBroadcastsSSEPayload(t *testing.T) {
	env := setupTestBacklog(t)
	if env == nil {
		return
	}
	ctx := context.Background()
	orgID, userID := createTestOrg(t, env.db, 1)

	submitted, err := env.svc.CreateConsultation(ctx, orgID, userID, "Sari", backlog.CreateConsultationInput{
		BusinessProblem: "Pelacakan armada logistik masih dilakukan secara manual setiap hari.",
		DesiredOutcome:  "Dashboard posisi armada realtime untuk operasional.",
		PreferredMode:   backlog.ConsultationModeWritten,
	})
	if err != nil {
		t.Fatalf("create consultation failed: %v", err)
	}

	hub := core.DefaultEventHub()
	orgCh := hub.SubscribeOrg(orgID)
	defer hub.UnsubscribeOrg(orgID, orgCh)
	engCh := hub.SubscribeStaffRole(core.StaffRoleEngineer)
	defer hub.UnsubscribeStaffRole(core.StaffRoleEngineer, engCh)

	drainEvents := func(ch <-chan core.RealtimeEvent) {
		for {
			select {
			case <-ch:
			default:
				return
			}
		}
	}
	waitConsultationEvent := func(ch <-chan core.RealtimeEvent, label string) map[string]any {
		deadline := time.After(2 * time.Second)
		for {
			select {
			case evt := <-ch:
				if evt.Type != "consultation.updated" {
					continue
				}
				payload, ok := evt.Payload.(map[string]any)
				if !ok {
					t.Fatalf("%s: expected map payload, got %T", label, evt.Payload)
				}
				if payload["consultation_id"] == submitted.ID {
					return payload
				}
			case <-deadline:
				t.Fatalf("%s: timed out waiting for consultation.updated", label)
				return nil
			}
		}
	}

	drainEvents(orgCh)
	drainEvents(engCh)

	// 1. Staff asks clarification -> client & engineer channels receive full clarification_rounds
	asked, err := env.svc.RequestConsultationClarification(ctx, submitted.ID, "staff_1", "Dimas", backlog.RequestClarificationInput{
		Questions: []backlog.ClarificationQuestionInput{
			{StepKey: "D", Question: "Apakah GPS armada sudah ada API?", Reason: "Menentukan metode integrasi GPS."},
		},
	})
	if err != nil {
		t.Fatalf("RequestConsultationClarification failed: %v", err)
	}

	orgPayload := waitConsultationEvent(orgCh, "org ask")
	engPayload := waitConsultationEvent(engCh, "eng ask")
	for _, p := range []map[string]any{orgPayload, engPayload} {
		if p["status"] != backlog.ConsultationStatusNeedsClarification {
			t.Fatalf("expected status needs_clarification, got %v", p["status"])
		}
		if _, hasDiscovery := p["discovery_answers"]; hasDiscovery {
			t.Fatalf("SSE payload must omit heavy discovery_answers")
		}
		rounds, ok := p["clarification_rounds"].([]backlog.ClarificationRound)
		if !ok || len(rounds) != 1 || len(rounds[0].Questions) != 1 {
			t.Fatalf("expected 1 clarification round with 1 question, got %#v", p["clarification_rounds"])
		}
		if rounds[0].Questions[0].Question != "Apakah GPS armada sudah ada API?" {
			t.Fatalf("unexpected question text: %q", rounds[0].Questions[0].Question)
		}
	}

	drainEvents(orgCh)
	drainEvents(engCh)

	// 2. Client answers clarification -> engineer & client receive answered round instantaneously
	qID := asked.ClarificationRounds[0].Questions[0].ID
	if _, err := env.svc.AnswerConsultationClarification(ctx, orgID, submitted.ID, userID, "Sari", backlog.AnswerClarificationInput{
		Answers: map[string]string{qID: "Sudah pakai vendor Traccar yang punya REST API."},
	}); err != nil {
		t.Fatalf("AnswerConsultationClarification failed: %v", err)
	}

	orgAnsPayload := waitConsultationEvent(orgCh, "org answer")
	engAnsPayload := waitConsultationEvent(engCh, "eng answer")
	for _, p := range []map[string]any{orgAnsPayload, engAnsPayload} {
		if p["status"] != backlog.ConsultationStatusSubmitted {
			t.Fatalf("expected status submitted after answer, got %v", p["status"])
		}
		rounds, ok := p["clarification_rounds"].([]backlog.ClarificationRound)
		if !ok || len(rounds) != 1 || rounds[0].Questions[0].Answer != "Sudah pakai vendor Traccar yang punya REST API." {
			t.Fatalf("expected answered clarification round in SSE payload, got %#v", p["clarification_rounds"])
		}
	}
}
