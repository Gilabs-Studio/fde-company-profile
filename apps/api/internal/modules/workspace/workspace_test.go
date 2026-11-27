package workspace_test

import (
	"context"
	"fmt"
	"os"
	"testing"
	"time"

	"github.com/google/uuid"
	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/modules/workspace"
	"gilabs.id/portal/api/internal/platform/db"
	"gilabs.id/portal/api/internal/platform/migrator"
	"gorm.io/gorm"
)

func setupTestWorkspace(t *testing.T) (*gorm.DB, workspace.Service) {
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable"
	}

	gormDB, sqlDB, err := db.Connect(dbURL, db.DefaultOptions())
	if err != nil {
		t.Skipf("skipping workspace integration test, postgres unreachable: %v", err)
		return nil, nil
	}

	if err := core.Migrate(sqlDB); err != nil {
		t.Fatalf("core migration failed: %v", err)
	}

	mod := workspace.New()
	if err := migrator.RunModule(sqlDB, mod); err != nil {
		t.Fatalf("workspace migration failed: %v", err)
	}

	repo := workspace.NewRepository(gormDB)
	hub := workspace.NewHub()
	svc := workspace.NewService(repo, hub)
	return gormDB, svc
}

func createWorkspaceTestOrg(t *testing.T, gdb *gorm.DB) string {
	id, _ := uuid.NewV7()
	orgID := id.String()
	org := core.Organization{
		ID:              orgID,
		Name:            fmt.Sprintf("WS Org %s", orgID),
		Slug:            fmt.Sprintf("ws-%s", orgID),
		Status:          core.OrgStatusActive,
		ActiveSlotLimit: 1,
		CreatedAt:       time.Now().UTC(),
		UpdatedAt:       time.Now().UTC(),
	}
	if err := gdb.Create(&org).Error; err != nil {
		t.Fatalf("create org failed: %v", err)
	}
	return orgID
}

func TestWorkspaceMessagesAndTenantIsolation(t *testing.T) {
	gdb, svc := setupTestWorkspace(t)
	if svc == nil {
		return
	}

	ctx := context.Background()
	orgA := createWorkspaceTestOrg(t, gdb)
	orgB := createWorkspaceTestOrg(t, gdb)

	chA := svc.Hub().Subscribe(orgA)
	defer svc.Hub().Unsubscribe(orgA, chA)

	// Send message to orgA general channel
	msg1, err := svc.SendMessage(ctx, orgA, "user_a", "Client A", workspace.SenderRoleClient, workspace.CreateMessageInput{
		Channel: workspace.ChannelGeneral,
		Body:    "Halo tim, kami ingin diskusi modul ERP.",
	})
	if err != nil {
		t.Fatalf("send general message failed: %v", err)
	}

	// Verify SSE Hub delivered to orgA subscriber
	select {
	case received := <-chA:
		if received.ID != msg1.ID {
			t.Errorf("expected hub message %s, got %s", msg1.ID, received.ID)
		}
	case <-time.After(1 * time.Second):
		t.Errorf("timed out waiting for hub broadcast")
	}

	// Send message to orgA request thread
	_, err = svc.SendMessage(ctx, orgA, "staff_1", "Developer", workspace.SenderRoleStaff, workspace.CreateMessageInput{
		Channel:              "req:req_123",
		RequestRef:           "req_123",
		RequestTitleSnapshot: "Sistem ERP",
		Body:                 "Estimasi sekitar 3 bulan untuk 1 slot Starter.",
	})
	if err != nil {
		t.Fatalf("send request thread message failed: %v", err)
	}

	// Verify orgA messages filtered by channel
	genMsgs, err := svc.ListMessages(ctx, orgA, workspace.ChannelGeneral, 50)
	if err != nil {
		t.Fatalf("list general messages failed: %v", err)
	}
	if len(genMsgs) != 1 || genMsgs[0].Body != msg1.Body {
		t.Errorf("expected 1 general message for orgA, got %d", len(genMsgs))
	}

	// Verify orgA threads summary
	threads, err := svc.ListThreads(ctx, orgA)
	if err != nil {
		t.Fatalf("list threads failed: %v", err)
	}
	if len(threads) != 2 {
		t.Errorf("expected 2 threads for orgA, got %d", len(threads))
	}

	// Verify orgB cannot see orgA messages or threads
	orgBMessages, err := svc.ListMessages(ctx, orgB, workspace.ChannelGeneral, 50)
	if err != nil {
		t.Fatalf("list orgB messages failed: %v", err)
	}
	if len(orgBMessages) != 0 {
		t.Errorf("tenant isolation leak: orgB saw %d messages", len(orgBMessages))
	}

	// Verify delta sync after_id returns only newer messages in chronological order
	msg2, err := svc.SendMessage(ctx, orgA, "staff_1", "Developer", workspace.SenderRoleStaff, workspace.CreateMessageInput{
		Channel: workspace.ChannelGeneral,
		Body:    "Pesan delta kedua.",
	})
	if err != nil {
		t.Fatalf("send second general message failed: %v", err)
	}
	deltaMsgs, err := svc.ListMessagesAfter(ctx, orgA, workspace.ChannelGeneral, 50, msg1.ID)
	if err != nil {
		t.Fatalf("list messages after failed: %v", err)
	}
	if len(deltaMsgs) != 1 || deltaMsgs[0].ID != msg2.ID {
		t.Errorf("expected only msg2 (%s) from delta sync, got %+v", msg2.ID, deltaMsgs)
	}

	orgBThreads, err := svc.ListThreads(ctx, orgB)
	if err != nil {
		t.Fatalf("list orgB threads failed: %v", err)
	}
	if len(orgBThreads) != 0 {
		t.Errorf("tenant isolation leak: orgB saw %d threads", len(orgBThreads))
	}

	// Verify cursor pagination (before_id + has_more) and chronological ordering
	pageChan := "req:paginated"
	var seeded []workspace.Message
	for i := 1; i <= 5; i++ {
		m, sendErr := svc.SendMessage(ctx, orgA, "user_a", "Client A", workspace.SenderRoleClient, workspace.CreateMessageInput{
			Channel: pageChan,
			Body:    fmt.Sprintf("Pesan urutan %d", i),
		})
		if sendErr != nil {
			t.Fatalf("send paginated msg %d failed: %v", i, sendErr)
		}
		seeded = append(seeded, *m)
		time.Sleep(2 * time.Millisecond)
	}

	latestPage, hasMore1, err := svc.ListMessagesPage(ctx, orgA, pageChan, 2, "")
	if err != nil || !hasMore1 || len(latestPage) != 2 {
		t.Fatalf("expected 2 newest messages with hasMore=true, got len=%d hasMore=%v err=%v", len(latestPage), hasMore1, err)
	}
	if latestPage[0].ID != seeded[3].ID || latestPage[1].ID != seeded[4].ID {
		t.Fatalf("expected chronological [4, 5], got [%s, %s]", latestPage[0].Body, latestPage[1].Body)
	}

	olderPage, hasMore2, err := svc.ListMessagesPage(ctx, orgA, pageChan, 2, latestPage[0].ID)
	if err != nil || !hasMore2 || len(olderPage) != 2 {
		t.Fatalf("expected 2 middle messages with hasMore=true, got len=%d hasMore=%v err=%v", len(olderPage), hasMore2, err)
	}
	if olderPage[0].ID != seeded[1].ID || olderPage[1].ID != seeded[2].ID {
		t.Fatalf("expected chronological [2, 3], got [%s, %s]", olderPage[0].Body, olderPage[1].Body)
	}

	oldestPage, hasMore3, err := svc.ListMessagesPage(ctx, orgA, pageChan, 2, olderPage[0].ID)
	if err != nil || hasMore3 || len(oldestPage) != 1 || oldestPage[0].ID != seeded[0].ID {
		t.Fatalf("expected 1 oldest message with hasMore=false, got len=%d hasMore=%v err=%v", len(oldestPage), hasMore3, err)
	}

	// Verify 90-day age retention cleanup via PruneChannelMessages
	oldID, _ := uuid.NewV7()
	oldMsg := workspace.Message{
		ID:         oldID.String(),
		OrgID:      orgA,
		Channel:    pageChan,
		SenderID:   "user_a",
		SenderName: "Client A",
		SenderRole: workspace.SenderRoleClient,
		Body:       "Pesan kadaluwarsa 95 hari lalu",
		CreatedAt:  time.Now().UTC().AddDate(0, 0, -(workspace.ChatRetentionDays + 5)),
	}
	oldMsg.SyncAttachmentsJSON()
	if err := gdb.Create(&oldMsg).Error; err != nil {
		t.Fatalf("seed expired message failed: %v", err)
	}
	repo := workspace.NewRepository(gdb)
	if err := repo.PruneChannelMessages(ctx, orgA, pageChan); err != nil {
		t.Fatalf("PruneChannelMessages failed: %v", err)
	}
	var oldCount int64
	gdb.Model(&workspace.Message{}).Where("id = ?", oldMsg.ID).Count(&oldCount)
	if oldCount != 0 {
		t.Fatalf("expected expired message to be pruned after 90-day cap")
	}
}
