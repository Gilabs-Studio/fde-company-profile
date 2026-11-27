package core_test

import (
	"context"
	"encoding/json"
	"net/http"
	"testing"

	"github.com/google/uuid"
	"gilabs.id/portal/api/internal/core"
)

func TestInAppNotificationsGroupingSummaryAndIsolation(t *testing.T) {
	gormDB, svc := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	suffix := uuid.NewString()[:8]

	// 1. Register two separate client orgs/users + one staff engineer
	emailA := "notif-a-" + suffix + "@example.com"
	userA, orgA, _, tokenA, err := svc.Register(ctx, "Klien A", "PT Alpha "+suffix, emailA, "PasswordKuat123!", "081234567891", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("Register client A failed: %v", err)
	}

	emailB := "notif-b-" + suffix + "@example.com"
	userB, _, _, tokenB, err := svc.Register(ctx, "Klien B", "PT Beta "+suffix, emailB, "PasswordKuat123!", "081234567892", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("Register client B failed: %v", err)
	}

	engEmail := "notif-eng-" + suffix + "@gilabs.id"
	engUser, err := svc.CreateStaff(ctx, engEmail, "Engineer Uji", "PasswordKuat123!", core.StaffRoleEngineer)
	if err != nil {
		t.Fatalf("CreateStaff engineer failed: %v", err)
	}
	_, _, _, engToken, err := svc.LoginWithContact(ctx, engEmail, "PasswordKuat123!", "", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("Login engineer failed: %v", err)
	}

	r := setupFeedbackRouter(svc)

	// 2. Emit 3 consecutive grouped chat messages from staff engineer to Org A members
	groupKey := "chat:" + orgA.ID + ":req:req-123"
	for i, msg := range []string{"Pesan pertama", "Pesan kedua", "Pesan ketiga terbaru"} {
		core.EmitNotificationToOrgMembers(ctx, gormDB, orgA.ID, engUser.ID, core.EmitNotificationInput{
			OrgID:       orgA.ID,
			Category:    core.NotifCategoryChat,
			GroupKey:    groupKey,
			Title:       "Chat baru di Landing Page",
			BodyPreview: msg,
			TargetURL:   "/workspace?request=req-123",
			ActorName:   "Engineer Uji",
		})
		_ = i
	}

	// Verify User A has 1 grouped unread notification with unread_count = 3
	wListA := doJSONReq(r, http.MethodGet, "/api/v1/notifications?status=unread", tokenA, nil)
	if wListA.Code != http.StatusOK {
		t.Fatalf("expected 200 listing notifications for A, got %d: %s", wListA.Code, wListA.Body.String())
	}
	var listRespA struct {
		Success bool                     `json:"success"`
		Data    []core.InAppNotification `json:"data"`
	}
	if err := json.Unmarshal(wListA.Body.Bytes(), &listRespA); err != nil {
		t.Fatalf("unmarshal list A: %v", err)
	}
	if len(listRespA.Data) != 1 {
		t.Fatalf("expected 1 grouped notification for A, got %d", len(listRespA.Data))
	}
	notifA := listRespA.Data[0]
	if notifA.UnreadCount != 3 || notifA.BodyPreview != "Pesan ketiga terbaru" {
		t.Fatalf("expected unread_count=3 and latest preview, got count=%d preview=%q", notifA.UnreadCount, notifA.BodyPreview)
	}
	if notifA.OrgNameSnapshot != orgA.Name {
		t.Fatalf("expected org_name_snapshot=%q, got %q", orgA.Name, notifA.OrgNameSnapshot)
	}

	// Verify Summary for User A
	wSumA := doJSONReq(r, http.MethodGet, "/api/v1/notifications/summary", tokenA, nil)
	if wSumA.Code != http.StatusOK {
		t.Fatalf("expected 200 summary A, got %d", wSumA.Code)
	}
	var sumRespA struct {
		Data core.NotificationSummary `json:"data"`
	}
	if err := json.Unmarshal(wSumA.Body.Bytes(), &sumRespA); err != nil {
		t.Fatalf("unmarshal summary A: %v", err)
	}
	if sumRespA.Data.UnreadCount != 1 || sumRespA.Data.UnreadMessagesCount != 3 || sumRespA.Data.UnreadByGroup[groupKey] != 3 {
		t.Fatalf("unexpected summary A: %+v", sumRespA.Data)
	}

	// 3. Isolation check: User B cannot mark User A's notification read (must return 404, not 403/200)
	wCrossRead := doJSONReq(r, http.MethodPost, "/api/v1/notifications/"+notifA.ID+"/read", tokenB, nil)
	if wCrossRead.Code != http.StatusNotFound {
		t.Fatalf("expected 404 when User B marks User A notification read, got %d: %s", wCrossRead.Code, wCrossRead.Body.String())
	}
	_ = userB

	// 4. Mark User A's notification read, then emit a 4th message -> creates a fresh row with unread_count = 1
	wReadA := doJSONReq(r, http.MethodPost, "/api/v1/notifications/"+notifA.ID+"/read", tokenA, nil)
	if wReadA.Code != http.StatusOK {
		t.Fatalf("expected 200 marking A read, got %d: %s", wReadA.Code, wReadA.Body.String())
	}

	core.EmitNotificationToOrgMembers(ctx, gormDB, orgA.ID, engUser.ID, core.EmitNotificationInput{
		OrgID:       orgA.ID,
		Category:    core.NotifCategoryChat,
		GroupKey:    groupKey,
		Title:       "Chat baru di Landing Page",
		BodyPreview: "Pesan keempat setelah dibaca",
		TargetURL:   "/workspace?request=req-123",
		ActorName:   "Engineer Uji",
	})

	wListA2 := doJSONReq(r, http.MethodGet, "/api/v1/notifications?status=unread", tokenA, nil)
	var listRespA2 struct {
		Data []core.InAppNotification `json:"data"`
	}
	_ = json.Unmarshal(wListA2.Body.Bytes(), &listRespA2)
	if len(listRespA2.Data) != 1 || listRespA2.Data[0].UnreadCount != 1 {
		t.Fatalf("expected 1 new unread row with unread_count=1 after previous read, got %+v", listRespA2.Data)
	}

	// 5. Mark group read clears unread group
	wGroupRead := doJSONReq(r, http.MethodPost, "/api/v1/notifications/read-group", tokenA, map[string]string{
		"group_key": groupKey,
	})
	if wGroupRead.Code != http.StatusOK {
		t.Fatalf("expected 200 read-group, got %d: %s", wGroupRead.Code, wGroupRead.Body.String())
	}
	wSumA2 := doJSONReq(r, http.MethodGet, "/api/v1/notifications/summary", tokenA, nil)
	var sumRespA2 struct {
		Data core.NotificationSummary `json:"data"`
	}
	_ = json.Unmarshal(wSumA2.Body.Bytes(), &sumRespA2)
	if sumRespA2.Data.UnreadCount != 0 {
		t.Fatalf("expected 0 unread after read-group, got %d", sumRespA2.Data.UnreadCount)
	}

	// 6. Client emits notification to staff, excluding sender (userA), received by engUser
	core.EmitNotificationToStaff(ctx, gormDB, orgA.ID, userA.ID, false, core.EmitNotificationInput{
		OrgID:       orgA.ID,
		Category:    core.NotifCategoryRequest,
		GroupKey:    "request:req-456",
		Title:       "Project baru diajukan",
		BodyPreview: "Butuh integrasi payment gateway",
		TargetURL:   "/workspace?request=req-456&org=" + orgA.ID,
		ActorName:   "Klien A",
	})

	wEngList := doJSONReq(r, http.MethodGet, "/api/v1/notifications?status=unread&org_id="+orgA.ID, engToken, nil)
	if wEngList.Code != http.StatusOK {
		t.Fatalf("expected 200 staff list, got %d: %s", wEngList.Code, wEngList.Body.String())
	}
	var engListResp struct {
		Data []core.InAppNotification `json:"data"`
	}
	_ = json.Unmarshal(wEngList.Body.Bytes(), &engListResp)
	if len(engListResp.Data) == 0 {
		t.Fatalf("expected engineer to receive notification for orgA")
	}

	// 7. Mark all read scoped by org_id
	wReadAll := doJSONReq(r, http.MethodPost, "/api/v1/notifications/read-all", engToken, map[string]string{
		"org_id": orgA.ID,
	})
	if wReadAll.Code != http.StatusOK {
		t.Fatalf("expected 200 read-all, got %d: %s", wReadAll.Code, wReadAll.Body.String())
	}
}
