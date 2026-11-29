package core_test

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"
	"testing"
	"time"

	"gilabs.id/portal/api/internal/core"
	"github.com/google/uuid"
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

func TestEmitNotification_ResendBridgeAndChatEdgeTrigger(t *testing.T) {
	gormDB, svc := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	repo := core.NewRepository(gormDB)
	mailer := &MockMailer{}
	notifier := core.NewNotifier(mailer, nil)
	notifier.SetPreferencesChecker(repo)
	core.SetDefaultNotifier(notifier)
	core.ResetEmailCooldownsForTest()
	t.Cleanup(func() {
		core.SetDefaultNotifier(nil)
		core.ResetEmailCooldownsForTest()
	})

	suffix := uuid.NewString()[:8]
	clientEmail := "klien-resend-" + suffix + "@nusantara.co.id"
	clientUser, clientOrg, _, clientToken, err := svc.Register(ctx, "Rina Klien", "CV Nusantara "+suffix, clientEmail, "PasswordKuat123!", "081299998888", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("Register client failed: %v", err)
	}

	engEmail := "eng-resend-" + suffix + "@gilabs.id"
	engUser, err := svc.CreateStaff(ctx, engEmail, "Dimas Engineer", "PasswordKuat123!", core.StaffRoleEngineer)
	if err != nil {
		t.Fatalf("CreateStaff failed: %v", err)
	}

	r := setupFeedbackRouter(svc)

	// 1. Client submits consultation -> Staff receives exclusive email via EmitNotificationToStaff
	core.EmitNotificationToStaff(ctx, gormDB, clientOrg.ID, clientUser.ID, false, core.EmitNotificationInput{
		OrgID:       clientOrg.ID,
		Category:    core.NotifCategoryRequest,
		GroupKey:    "consultation:con-" + suffix,
		Title:       "Konsultasi baru CON-1",
		BodyPreview: "Kami butuh pemetaan alur gudang dan faktur.",
		TargetURL:   "/dashboard",
		ActorName:   clientUser.Name,
	})
	time.Sleep(80 * time.Millisecond)

	var gotEngMail *CapturedMail
	mailer.mu.Lock()
	for i := range mailer.Mails {
		if mailer.Mails[i].To == engEmail {
			m := mailer.Mails[i]
			gotEngMail = &m
		}
	}
	mailer.mu.Unlock()
	if gotEngMail == nil {
		t.Fatalf("expected engineer %s to receive consultation email via Resend bridge", engEmail)
	}
	if !strings.Contains(gotEngMail.Subject, clientOrg.Name) || !strings.Contains(gotEngMail.BodyHTML, "KONSULTASI") {
		t.Errorf("expected org prefix in staff subject and KONSULTASI badge in HTML, got subj=%q", gotEngMail.Subject)
	}

	// 2. Burst of 3 unread chat messages from engineer -> Client must receive ONLY 1 email (edge-triggered!)
	chatGroup := "chat:" + clientOrg.ID + ":req:req-" + suffix
	for _, msg := range []string{"Halo Bu Rina", "Brief sudah kami siapkan", "Silakan dicek ya"} {
		core.EmitNotificationToOrgMembers(ctx, gormDB, clientOrg.ID, engUser.ID, core.EmitNotificationInput{
			OrgID:       clientOrg.ID,
			Category:    core.NotifCategoryChat,
			GroupKey:    chatGroup,
			Title:       "Balasan tim di Sistem Gudang",
			BodyPreview: msg,
			TargetURL:   "/workspace?request=req-" + suffix,
			ActorName:   engUser.Name,
		})
	}
	time.Sleep(80 * time.Millisecond)

	countClientMails := func() int {
		mailer.mu.Lock()
		defer mailer.mu.Unlock()
		c := 0
		for _, m := range mailer.Mails {
			if m.To == clientEmail {
				c++
			}
		}
		return c
	}

	if got := countClientMails(); got != 1 {
		t.Fatalf("expected exactly 1 chat email for 3 consecutive unread chat messages, got %d", got)
	}

	// 3. Client reads the chat thread -> Next chat message after cooldown triggers 1 fresh email (total 2)
	wReadGrp := doJSONReq(r, http.MethodPost, "/api/v1/notifications/read-group", clientToken, map[string]string{
		"group_key": chatGroup,
	})
	if wReadGrp.Code != http.StatusOK {
		t.Fatalf("expected 200 read-group, got %d", wReadGrp.Code)
	}
	core.ResetEmailCooldownsForTest()

	core.EmitNotificationToOrgMembers(ctx, gormDB, clientOrg.ID, engUser.ID, core.EmitNotificationInput{
		OrgID:       clientOrg.ID,
		Category:    core.NotifCategoryChat,
		GroupKey:    chatGroup,
		Title:       "Balasan tim di Sistem Gudang",
		BodyPreview: "Update lanjutan setelah dibaca",
		TargetURL:   "/workspace?request=req-" + suffix,
		ActorName:   engUser.Name,
	})
	time.Sleep(80 * time.Millisecond)

	if got := countClientMails(); got != 2 {
		t.Fatalf("expected 2nd chat email after previous unread group was marked read, got %d", got)
	}

	// 3b. Anti-triplet test: engineer completes feature (request) + uploads feature_proof (SkipEmail=true) + posts proof chat within 2m -> ONLY 1 email!
	_ = doJSONReq(r, http.MethodPost, "/api/v1/notifications/read-group", clientToken, map[string]string{
		"group_key": chatGroup,
	})
	core.EmitNotificationToOrgMembers(ctx, gormDB, clientOrg.ID, engUser.ID, core.EmitNotificationInput{
		OrgID:       clientOrg.ID,
		Category:    core.NotifCategoryAsset,
		GroupKey:    "asset:" + clientOrg.ID,
		Title:       "Asset baru di Sistem Gudang",
		BodyPreview: "proof.png",
		TargetURL:   "/assets",
		ActorName:   engUser.Name,
		SkipEmail:   true,
	})
	core.EmitNotificationToOrgMembers(ctx, gormDB, clientOrg.ID, engUser.ID, core.EmitNotificationInput{
		OrgID:       clientOrg.ID,
		Category:    core.NotifCategoryRequest,
		GroupKey:    "request:req-hero-" + suffix,
		Title:       "Fitur Selesai: Hero",
		BodyPreview: "Wes bar ki",
		TargetURL:   "/workspace?request=req-" + suffix,
		ActorName:   engUser.Name,
	})
	core.EmitNotificationToOrgMembers(ctx, gormDB, clientOrg.ID, engUser.ID, core.EmitNotificationInput{
		OrgID:       clientOrg.ID,
		Category:    core.NotifCategoryChat,
		GroupKey:    chatGroup,
		Title:       "Balasan tim di Sistem Gudang",
		BodyPreview: "Fitur Selesai: Hero - Wes bar ki",
		TargetURL:   "/workspace?request=req-" + suffix,
		ActorName:   engUser.Name,
	})
	time.Sleep(80 * time.Millisecond)
	if got := countClientMails(); got != 3 {
		t.Fatalf("expected anti-triplet coalescing to send only 1 email (total 3), got %d", got)
	}

	// 4. Client opts out of workspace_chat -> Subsequent chat email suppressed, while request_status still delivers
	core.ResetEmailCooldownsForTest()
	if err := svc.UpdateNotificationPreference(ctx, clientUser.ID, core.PrefKeyWorkspaceChat, false); err != nil {
		t.Fatalf("failed disabling workspace_chat preference: %v", err)
	}
	_ = doJSONReq(r, http.MethodPost, "/api/v1/notifications/read-group", clientToken, map[string]string{
		"group_key": chatGroup,
	})
	core.EmitNotificationToOrgMembers(ctx, gormDB, clientOrg.ID, engUser.ID, core.EmitNotificationInput{
		OrgID:       clientOrg.ID,
		Category:    core.NotifCategoryChat,
		GroupKey:    chatGroup,
		Title:       "Balasan tim di Sistem Gudang",
		BodyPreview: "Pesan saat workspace_chat dimatikan",
		TargetURL:   "/workspace?request=req-" + suffix,
		ActorName:   engUser.Name,
	})
	time.Sleep(80 * time.Millisecond)
	if got := countClientMails(); got != 3 {
		t.Fatalf("expected chat email to be suppressed when workspace_chat=false, got %d", got)
	}

	core.EmitNotificationToOrgMembers(ctx, gormDB, clientOrg.ID, engUser.ID, core.EmitNotificationInput{
		OrgID:       clientOrg.ID,
		Category:    core.NotifCategoryRequest,
		GroupKey:    "request:req-" + suffix,
		Title:       "Brief siap ditinjau",
		BodyPreview: "Silakan setujui brief konsultasi.",
		TargetURL:   "/dashboard",
		ActorName:   engUser.Name,
	})
	time.Sleep(80 * time.Millisecond)
	if got := countClientMails(); got != 4 {
		t.Fatalf("expected transactional request_status email to still deliver, got %d", got)
	}
}

func TestNotificationIsolationBetweenAdminAndEngineer(t *testing.T) {
	gormDB, svc := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	mailer := &MockMailer{}
	notifier := core.NewNotifier(mailer, nil)
	core.SetDefaultNotifier(notifier)
	core.ResetEmailCooldownsForTest()
	t.Cleanup(func() {
		core.SetDefaultNotifier(nil)
		core.ResetEmailCooldownsForTest()
	})

	suffix := uuid.NewString()[:8]
	adminEmail := "iso-admin-" + suffix + "@gilabs.id"
	adminUser, err := svc.CreateStaff(ctx, adminEmail, "Admin Sistem", "PasswordKuat123!", core.StaffRoleAdmin)
	if err != nil {
		t.Fatalf("CreateStaff admin failed: %v", err)
	}
	_, _, _, adminToken, err := svc.LoginWithContact(ctx, adminEmail, "PasswordKuat123!", "", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("Login admin failed: %v", err)
	}

	engEmail := "iso-eng-" + suffix + "@gilabs.id"
	_, err = svc.CreateStaff(ctx, engEmail, "Developer Tim", "PasswordKuat123!", core.StaffRoleEngineer)
	if err != nil {
		t.Fatalf("CreateStaff engineer failed: %v", err)
	}
	_, _, _, engToken, err := svc.LoginWithContact(ctx, engEmail, "PasswordKuat123!", "", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("Login engineer failed: %v", err)
	}

	_, clientOrg, _, _, err := svc.Register(ctx, "Pemilik Toko", "PT Toko "+suffix, "iso-client-"+suffix+"@example.com", "PasswordKuat123!", "081234567893", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("Register client failed: %v", err)
	}

	r := setupFeedbackRouter(svc)

	// 1. Project/developer notifications (chat, request, asset, maintenance) MUST go only to engineer
	for _, tc := range []struct {
		cat   string
		title string
	}{
		{core.NotifCategoryChat, "Chat baru di Aplikasi Kasir"},
		{core.NotifCategoryRequest, "Project baru diajukan"},
		{core.NotifCategoryAsset, "Referensi UI diunggah"},
		{core.NotifCategoryMaintenance, "Pengajuan Deploy Masuk"},
	} {
		core.EmitNotificationToStaff(ctx, gormDB, clientOrg.ID, "", false, core.EmitNotificationInput{
			OrgID:       clientOrg.ID,
			Category:    tc.cat,
			GroupKey:    tc.cat + ":" + suffix,
			Title:       tc.title,
			BodyPreview: "Detail teknis developer",
			TargetURL:   "/apps",
			ActorName:   "Klien",
		})
	}

	// 2. System/admin notifications (feedback, billing) MUST go only to admin
	core.EmitNotificationToStaff(ctx, gormDB, clientOrg.ID, "", true, core.EmitNotificationInput{
		OrgID:       clientOrg.ID,
		Category:    core.NotifCategoryFeedback,
		GroupKey:    "feedback:" + suffix,
		Title:       "Keluhan baru dari pengguna",
		BodyPreview: "Halaman tagihan lambat dibuka",
		TargetURL:   "/admin/feedback",
		ActorName:   "Pemilik Toko",
	})
	core.EmitNotificationToStaff(ctx, gormDB, clientOrg.ID, "", false, core.EmitNotificationInput{
		OrgID:       clientOrg.ID,
		Category:    core.NotifCategoryBilling,
		GroupKey:    "billing:" + suffix,
		Title:       "Bukti pembayaran baru diunggah",
		BodyPreview: "INV-001 menunggu konfirmasi",
		TargetURL:   "/clients/" + clientOrg.ID,
		ActorName:   "Pemilik Toko",
	})

	time.Sleep(80 * time.Millisecond)

	// Check Admin inbox: MUST NOT contain chat/request/asset/maintenance; MUST contain feedback & billing
	wAdmin := doJSONReq(r, http.MethodGet, "/api/v1/notifications?status=all&org_id="+clientOrg.ID, adminToken, nil)
	if wAdmin.Code != http.StatusOK {
		t.Fatalf("expected 200 admin list, got %d", wAdmin.Code)
	}
	var adminResp struct {
		Data []core.InAppNotification `json:"data"`
	}
	_ = json.Unmarshal(wAdmin.Body.Bytes(), &adminResp)
	if len(adminResp.Data) != 2 {
		t.Fatalf("expected 2 notifications (feedback, billing) for admin, got %d: %+v", len(adminResp.Data), adminResp.Data)
	}
	for _, n := range adminResp.Data {
		if n.Category != core.NotifCategoryFeedback && n.Category != core.NotifCategoryBilling {
			t.Fatalf("unexpected category %q leaked to admin", n.Category)
		}
	}

	// Check Engineer inbox: MUST contain 4 project notifications and NO feedback/billing
	wEng := doJSONReq(r, http.MethodGet, "/api/v1/notifications?status=all&org_id="+clientOrg.ID, engToken, nil)
	if wEng.Code != http.StatusOK {
		t.Fatalf("expected 200 engineer list, got %d", wEng.Code)
	}
	var engResp struct {
		Data []core.InAppNotification `json:"data"`
	}
	_ = json.Unmarshal(wEng.Body.Bytes(), &engResp)
	if len(engResp.Data) != 4 {
		t.Fatalf("expected 4 engineering notifications for engineer, got %d: %+v", len(engResp.Data), engResp.Data)
	}
	for _, n := range engResp.Data {
		if n.Category == core.NotifCategoryFeedback || n.Category == core.NotifCategoryBilling {
			t.Fatalf("unexpected admin category %q leaked to engineer", n.Category)
		}
	}

	// 3. Legacy DB row for admin with category=chat MUST be filtered out by list & summary endpoints
	legacyRepo := core.NewRepository(gormDB)
	_, err = legacyRepo.UpsertInAppNotification(ctx, &core.InAppNotification{
		RecipientUserID: adminUser.ID,
		OrgID:           clientOrg.ID,
		Category:        core.NotifCategoryChat,
		GroupKey:        "legacy-chat-" + suffix,
		Title:           "Chat lama bocor",
		BodyPreview:     "Pesan lama sebelum isolasi",
		TargetURL:       "/workspace",
	})
	if err != nil {
		t.Fatalf("insert legacy notif failed: %v", err)
	}

	wAdminAfterLegacy := doJSONReq(r, http.MethodGet, "/api/v1/notifications?status=all&org_id="+clientOrg.ID, adminToken, nil)
	var adminAfterResp struct {
		Data []core.InAppNotification `json:"data"`
	}
	_ = json.Unmarshal(wAdminAfterLegacy.Body.Bytes(), &adminAfterResp)
	if len(adminAfterResp.Data) != 2 {
		t.Fatalf("expected legacy chat notification to be filtered out for admin, got %d", len(adminAfterResp.Data))
	}

	wAdminSummary := doJSONReq(r, http.MethodGet, "/api/v1/notifications/summary", adminToken, nil)
	var sumResp struct {
		Data core.NotificationSummary `json:"data"`
	}
	_ = json.Unmarshal(wAdminSummary.Body.Bytes(), &sumResp)
	if sumResp.Data.ByCategory[core.NotifCategoryChat] > 0 || sumResp.Data.ByCategory[core.NotifCategoryMaintenance] > 0 {
		t.Fatalf("expected admin summary to exclude engineering categories, got %+v", sumResp.Data.ByCategory)
	}

	// 4. Verify EventHub routes staff events by role
	hub := core.NewEventHub()
	adminSub := hub.SubscribeStaffRole(core.StaffRoleAdmin)
	engSub := hub.SubscribeStaffRole(core.StaffRoleEngineer)
	defer hub.UnsubscribeStaffRole(core.StaffRoleAdmin, adminSub)
	defer hub.UnsubscribeStaffRole(core.StaffRoleEngineer, engSub)

	hub.PublishStaff("maintenance.updated", clientOrg.ID, map[string]string{"id": "1"})
	hub.PublishStaff("feedback.created", clientOrg.ID, map[string]string{"id": "2"})

	select {
	case ev := <-adminSub:
		if ev.Type != "feedback.created" {
			t.Fatalf("expected adminSub to receive feedback.created only, got %q", ev.Type)
		}
	case <-time.After(200 * time.Millisecond):
		t.Fatal("timed out waiting for adminSub event")
	}
	select {
	case extra := <-adminSub:
		t.Fatalf("expected no extra engineering event on adminSub, got %q", extra.Type)
	default:
	}

	select {
	case ev := <-engSub:
		if ev.Type != "maintenance.updated" {
			t.Fatalf("expected engSub to receive maintenance.updated only, got %q", ev.Type)
		}
	case <-time.After(200 * time.Millisecond):
		t.Fatal("timed out waiting for engSub event")
	}
	select {
	case extra := <-engSub:
		t.Fatalf("expected no extra admin event on engSub, got %q", extra.Type)
	default:
	}
}
