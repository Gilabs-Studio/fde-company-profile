package core_test

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"sync"
	"testing"
	"time"

	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/platform/db"
	"gilabs.id/portal/api/internal/platform/logger"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

// MockMailer captures sent emails for assertions in unit tests.
type MockMailer struct {
	mu    sync.Mutex
	Mails []CapturedMail
}

type CapturedMail struct {
	To       string
	Subject  string
	BodyText string
	BodyHTML string
}

func (m *MockMailer) SendMail(ctx context.Context, to string, subject string, bodyText string, bodyHTML string) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.Mails = append(m.Mails, CapturedMail{
		To:       to,
		Subject:  subject,
		BodyText: bodyText,
		BodyHTML: bodyHTML,
	})
	return nil
}

func (m *MockMailer) Count() int {
	m.mu.Lock()
	defer m.mu.Unlock()
	return len(m.Mails)
}

func (m *MockMailer) Last() *CapturedMail {
	m.mu.Lock()
	defer m.mu.Unlock()
	if len(m.Mails) == 0 {
		return nil
	}
	return &m.Mails[len(m.Mails)-1]
}

func setupNotifyTestDB(t *testing.T) (*gorm.DB, *core.Repository, *core.Service, *MockMailer, *core.Notifier) {
	t.Helper()
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable"
	}

	gormDB, sqlDB, err := db.Connect(dbURL, db.DefaultOptions())
	if err != nil {
		t.Skipf("skipping notify integration test, postgres unreachable: %v", err)
		return nil, nil, nil, nil, nil
	}

	// Apply core migrations
	if err := core.Migrate(sqlDB); err != nil {
		t.Fatalf("core migration failed: %v", err)
	}

	l := logger.New("test")
	repo := core.NewRepository(gormDB)
	audit := core.NewAuditRecorder(gormDB, l)
	numbering := core.NewNumberingService(gormDB)
	orgs := core.NewOrgsService(gormDB)
	mailer := &MockMailer{}
	notifier := core.NewNotifier(mailer, l)
	rateLimiter := core.NewRateLimiter(5, 15*time.Minute, 15*time.Minute)

	svc := core.NewService(repo, audit, numbering, orgs, notifier, rateLimiter)
	return gormDB, repo, svc, mailer, notifier
}

func TestNotificationPreferences_DefaultsAndUpdates(t *testing.T) {
	ctx := context.Background()
	_, repo, svc, _, _ := setupNotifyTestDB(t)

	userID := uuid.NewString()
	user := &core.User{
		ID:           userID,
		Email:        "client_" + userID[:8] + "@example.com",
		Name:         "Client User",
		PasswordHash: "hash1234567890",
		CreatedAt:    time.Now().UTC(),
		UpdatedAt:    time.Now().UTC(),
	}
	if err := repo.CreateUser(ctx, nil, user); err != nil {
		t.Fatalf("failed to create user: %v", err)
	}

	// 1. Initial preferences must contain full catalog with defaults (all enabled)
	prefs, err := svc.GetNotificationPreferences(ctx, userID)
	if err != nil {
		t.Fatalf("unexpected error getting initial prefs: %v", err)
	}

	if len(prefs) < 6 {
		t.Fatalf("expected at least 6 preference items, got %d", len(prefs))
	}

	for _, p := range prefs {
		if !p.Enabled {
			t.Errorf("expected preference %s to default to true, got false", p.Key)
		}
	}

	// 2. Disable a non-security notification (request_status)
	if err := svc.UpdateNotificationPreference(ctx, userID, core.PrefKeyRequestStatus, false); err != nil {
		t.Fatalf("failed to disable request_status: %v", err)
	}

	// Verify updated
	updatedPrefs, err := svc.GetNotificationPreferences(ctx, userID)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	var foundReqStatus bool
	for _, p := range updatedPrefs {
		if p.Key == core.PrefKeyRequestStatus {
			foundReqStatus = true
			if p.Enabled {
				t.Errorf("expected request_status to be false after update")
			}
		}
	}
	if !foundReqStatus {
		t.Fatalf("request_status key not found in catalog")
	}

	// 3. Attempt to disable a security notification (auth_invite or password_reset) must be REJECTED
	err = svc.UpdateNotificationPreference(ctx, userID, core.PrefKeyPasswordReset, false)
	if err == nil {
		t.Fatalf("expected error when trying to disable password_reset, got nil")
	}
	if err != core.ErrSecurityNotificationCannotBeDisabled {
		t.Errorf("expected ErrSecurityNotificationCannotBeDisabled, got %v", err)
	}

	err = svc.UpdateNotificationPreference(ctx, userID, core.PrefKeyAuthInvite, false)
	if err == nil {
		t.Fatalf("expected error when trying to disable auth_invite, got nil")
	}
}

func TestNotifier_HonorsPreferencesAndProtectsSecurity(t *testing.T) {
	ctx := context.Background()
	_, repo, svc, mailer, notifier := setupNotifyTestDB(t)

	userID := uuid.NewString()
	email := "testuser_" + userID[:8] + "@gilabs.id"
	user := &core.User{
		ID:           userID,
		Email:        email,
		Name:         "User Testing",
		PasswordHash: "securehash123",
		CreatedAt:    time.Now().UTC(),
		UpdatedAt:    time.Now().UTC(),
	}
	if err := repo.CreateUser(ctx, nil, user); err != nil {
		t.Fatalf("failed to create user: %v", err)
	}

	// 1. Send request status update when enabled -> MUST be sent
	notifier.SendRequestStatusUpdate(ctx, email, "User Testing", 42, "Integrasi Payment Gateway", "inbox", "planned", "Staf Engineer", "Akan dikerjakan minggu depan")
	time.Sleep(50 * time.Millisecond) // wait for async goroutine

	if mailer.Count() != 1 {
		t.Fatalf("expected 1 mail sent, got %d", mailer.Count())
	}
	lastMail := mailer.Last()
	if !strings.Contains(lastMail.Subject, "#42") {
		t.Errorf("subject mismatch: %s", lastMail.Subject)
	}
	if !strings.Contains(lastMail.BodyText, "Halo User Testing") {
		t.Errorf("greeting mismatch: %s", lastMail.BodyText)
	}
	if !strings.Contains(lastMail.BodyHTML, "<strong>User Testing</strong>") {
		t.Errorf("html greeting mismatch: %s", lastMail.BodyHTML)
	}

	// 2. Disable request_status preference
	if err := svc.UpdateNotificationPreference(ctx, userID, core.PrefKeyRequestStatus, false); err != nil {
		t.Fatalf("failed to disable preference: %v", err)
	}

	// Try sending request status update again -> MUST BE SUPPRESSED
	notifier.SendRequestStatusUpdate(ctx, email, "User Testing", 43, "Bug Fix Mobile", "planned", "active", "Staf Engineer", "Sedang dikerjakan")
	time.Sleep(50 * time.Millisecond)

	if mailer.Count() != 1 {
		t.Errorf("expected mail count to remain 1 because request_status was disabled, got %d", mailer.Count())
	}

	// 3. Security email (password reset) -> MUST STILL BE SENT regardless of preferences
	notifier.SendPasswordReset(ctx, email, "User Testing", "https://app.gilabs.id/auth/reset-password?token=abc")
	time.Sleep(50 * time.Millisecond)

	if mailer.Count() != 2 {
		t.Fatalf("expected mail count to be 2 after sending password reset, got %d", mailer.Count())
	}
	lastMail = mailer.Last()
	if !strings.Contains(lastMail.Subject, "Atur Ulang Kata Sandi") {
		t.Errorf("expected password reset subject, got %s", lastMail.Subject)
	}
}

func TestEmailTemplates_UnifiedToneAndFormatting(t *testing.T) {
	ctx := context.Background()
	_, _, _, mailer, notifier := setupNotifyTestDB(t)

	// Send all 5 email types and verify unified tone
	notifier.SendPasswordReset(ctx, "a@gilabs.id", "User A", "https://app.gilabs.id/reset")
	notifier.SendInvite(ctx, "b@gilabs.id", "PT Maju Terus", core.RoleClientOwner, "https://app.gilabs.id/invite")
	notifier.SendRequestStatusUpdate(ctx, "c@gilabs.id", "User C", 101, "Fitur Ekspor PDF", "active", "in_review", "Staf QA", "Silakan review")
	notifier.SendInvoiceCreated(ctx, "e@gilabs.id", "User E", "INV/2026/11/001", 7500000, "Nov 2026")
	notifier.SendPaymentReviewed(ctx, "f@gilabs.id", "User F", "INV/2026/11/001", true, "")
	notifier.SendPaymentReviewed(ctx, "g@gilabs.id", "User G", "INV/2026/11/002", false, "Bukti transfer buram")

	time.Sleep(100 * time.Millisecond)

	if mailer.Count() != 6 {
		t.Fatalf("expected 6 emails sent, got %d", mailer.Count())
	}

	for i, m := range mailer.Mails {
		// All emails must have unified tone: Halo ..., Salam,\nTim GiLabs
		if !strings.Contains(m.BodyText, "Halo") {
			t.Errorf("email #%d missing 'Halo' greeting in text: %s", i, m.BodyText)
		}
		if !strings.Contains(m.BodyText, "Salam,\nTim GiLabs") {
			t.Errorf("email #%d missing 'Salam,\nTim GiLabs' signoff in text: %s", i, m.BodyText)
		}
		if !strings.Contains(m.BodyHTML, "Salam,<br>Tim GiLabs") {
			t.Errorf("email #%d missing 'Salam,<br>Tim GiLabs' in html: %s", i, m.BodyHTML)
		}
		if !strings.Contains(m.BodyHTML, "<p>") || !strings.Contains(m.BodyHTML, "</p>") {
			t.Errorf("email #%d missing basic paragraph tags in html: %s", i, m.BodyHTML)
		}
	}
}

func TestResendMailer_SendMailAndEnvSelection(t *testing.T) {
	var capturedAuth string
	var capturedBody map[string]any

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/emails" || r.Method != http.MethodPost {
			w.WriteHeader(http.StatusNotFound)
			return
		}
		capturedAuth = r.Header.Get("Authorization")
		raw, _ := io.ReadAll(r.Body)
		_ = json.Unmarshal(raw, &capturedBody)
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`{"id":"email_123"}`))
	}))
	defer srv.Close()

	mailer := core.NewResendMailerWithBaseURL("re_dummy_key", "GiLabs <noreply@gilabs.id>", srv.URL, nil)
	err := mailer.SendMail(context.Background(), "client@example.com", "Reset Sandi", "Halo", "<p>Halo</p>")
	if err != nil {
		t.Fatalf("expected no error sending via ResendMailer, got: %v", err)
	}
	if capturedAuth != "Bearer re_dummy_key" {
		t.Errorf("expected Bearer auth header, got %q", capturedAuth)
	}
	if capturedBody["from"] != "GiLabs <noreply@gilabs.id>" {
		t.Errorf("unexpected from: %v", capturedBody["from"])
	}
	if capturedBody["subject"] != "Reset Sandi" {
		t.Errorf("unexpected subject: %v", capturedBody["subject"])
	}

	errSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusBadRequest)
		_, _ = w.Write([]byte(`{"message":"invalid api key"}`))
	}))
	defer errSrv.Close()

	errMailer := core.NewResendMailerWithBaseURL("bad", "GiLabs <noreply@gilabs.id>", errSrv.URL, nil)
	if err := errMailer.SendMail(context.Background(), "client@example.com", "Subj", "Txt", "<p>Txt</p>"); err == nil {
		t.Fatalf("expected error on 400 response from Resend API")
	}

	t.Setenv("RESEND_API_KEY", "")
	if _, ok := core.NewMailerFromEnv(nil).(*core.LogMailer); !ok {
		t.Errorf("expected LogMailer fallback when RESEND_API_KEY is empty")
	}

	t.Setenv("RESEND_API_KEY", "re_live_example_123")
	if _, ok := core.NewMailerFromEnv(nil).(*core.ResendMailer); !ok {
		t.Errorf("expected ResendMailer when RESEND_API_KEY is set")
	}

	// Default live ResendMailer skips reserved @example.com seed addresses without hitting network
	liveMailer := core.NewResendMailer("re_dummy_no_network", "GiLabs Portal <noreply@gilabs.id>", nil)
	if err := liveMailer.SendMail(context.Background(), "admin@example.com", "Test Seed", "Halo", "<p>Halo</p>"); err != nil {
		t.Errorf("expected reserved @example.com address to be safely skipped on live baseURL, got: %v", err)
	}
}

func TestExclusiveEmailTemplate_CraftSecurityAndFormatting(t *testing.T) {
	if got := core.FormatRupiahID(7500000); got != "Rp7.500.000" {
		t.Errorf("expected Rp7.500.000, got %s", got)
	}
	if got := core.FormatRupiahID(0); got != "Rp0" {
		t.Errorf("expected Rp0, got %s", got)
	}
	if got := core.FormatRupiahID(125000000); got != "Rp125.000.000" {
		t.Errorf("expected Rp125.000.000, got %s", got)
	}

	t.Setenv("APP_BASE_URL", "https://app.gilabs.id")
	if got := core.ResolvePortalURL("javascript:alert(1)"); got != "https://app.gilabs.id/dashboard" {
		t.Errorf("expected unsafe URL scheme to fallback to /dashboard, got %s", got)
	}
	if got := core.ResolvePortalURL("/workspace?request=123"); got != "https://app.gilabs.id/workspace?request=123" {
		t.Errorf("unexpected resolved portal URL: %s", got)
	}

	txt, htmlOut := core.RenderExclusiveEmail(core.ExclusiveEmailSpec{
		Preheader:      "Ringkasan inbox aman <script>bad()</script>",
		CategoryBadge:  "TAGIHAN",
		Eyebrow:        "PT Nusantara · GiLabs Portal",
		Headline:       "Tagihan INV-01 <img src=x onerror=alert(1)>",
		RecipientName:  "Budi <script>xss</script>",
		RecipientEmail: "budi@nusantara.co.id",
		IntroParagraphs: []string{
			"Tagihan sebesar " + core.FormatRupiahID(7500000) + " siap ditinjau.",
		},
		MetaRows: []core.EmailMetaRow{
			{Label: "Total Tagihan", Value: core.FormatRupiahID(7500000), Mono: true},
		},
		CalloutLabel: "Catatan",
		CalloutBody:  "Baris 1\nBaris 2 <b>escaped</b>",
		CTALabel:     "Lihat Tagihan",
		CTAURL:       "/billing",
	})

	if !strings.Contains(htmlOut, "<!DOCTYPE html>") || !strings.Contains(htmlOut, `<html lang="id"`) {
		t.Errorf("expected HTML5 doctype and lang=id attribute")
	}
	if !strings.Contains(htmlOut, `<meta name="color-scheme" content="light dark">`) {
		t.Errorf("expected light dark color-scheme meta tag")
	}
	if !strings.Contains(htmlOut, `role="presentation"`) {
		t.Errorf("expected presentation tables for email client layout")
	}
	if strings.Contains(htmlOut, "<script>xss</script>") || strings.Contains(htmlOut, "<img src=x onerror=alert(1)>") {
		t.Fatalf("expected all user strings to be HTML-escaped, found raw unescaped tag in output")
	}
	if !strings.Contains(htmlOut, "Rp7.500.000") || !strings.Contains(txt, "Rp7.500.000") {
		t.Errorf("expected formatted Rupiah in both HTML and plain text")
	}
	if !strings.Contains(htmlOut, "https://app.gilabs.id/billing") {
		t.Errorf("expected resolved CTA link to /billing")
	}
}

func TestConsultationEmails_ConciseWithoutMeetLinks(t *testing.T) {
	ctx := context.Background()
	_, repo, svc, mailer, notifier := setupNotifyTestDB(t)
	if svc == nil {
		return
	}

	userID := uuid.NewString()
	email := "owner_" + userID[:8] + "@usaha.co.id"
	if err := repo.CreateUser(ctx, nil, &core.User{
		ID:           userID,
		Email:        email,
		Name:         "Budi Pemilik",
		PasswordHash: "hash12345",
		CreatedAt:    time.Now().UTC(),
		UpdatedAt:    time.Now().UTC(),
	}); err != nil {
		t.Fatalf("CreateUser failed: %v", err)
	}

	notifier.SendConsultationSubmitted(ctx, email, "Budi Pemilik", "PT Makmur", "CON-7", "PT Sumber Makmur", "con-id-7")
	time.Sleep(60 * time.Millisecond)

	if mailer.Count() != 1 {
		t.Fatalf("expected 1 consultation submitted email, got %d", mailer.Count())
	}
	m := mailer.Last()
	if !strings.Contains(m.Subject, "CON-7") || !strings.Contains(m.BodyHTML, "FORMULIR") || !strings.Contains(m.BodyHTML, "/consultations/con-id-7") {
		t.Errorf("unexpected consultation submitted email: subj=%q html=%q", m.Subject, m.BodyHTML)
	}
	if strings.Contains(strings.ToLower(m.BodyHTML), "google meet") || strings.Contains(strings.ToLower(m.BodyHTML), "zoom") {
		t.Errorf("expected no meeting link copy in consultation email")
	}

	recipient := core.User{ID: userID, Email: email, Name: "Budi Pemilik"}
	notifier.SendPortalNotificationEmail(ctx, recipient, &core.InAppNotification{
		ID:              "n-clarify",
		RecipientUserID: userID,
		OrgNameSnapshot: "PT Makmur",
		Category:        core.NotifCategoryRequest,
		Title:           "Klarifikasi diperlukan CON-7",
		BodyPreview:     "1 pertanyaan tambahan (Apakah memakai gudang pusat?)",
		TargetURL:       "/consultations/con-id-7",
		ActorName:       "Dimas",
		UpdatedAt:       time.Now().UTC(),
	})
	time.Sleep(60 * time.Millisecond)

	mClarify := mailer.Last()
	if !strings.Contains(mClarify.BodyHTML, "KLARIFIKASI") || !strings.Contains(mClarify.BodyHTML, "Jawab Klarifikasi") {
		t.Errorf("expected clarification hero & CTA, got: %s", mClarify.BodyHTML)
	}
}
