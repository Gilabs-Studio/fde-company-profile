package billing_test

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gilabs.id/portal/api/internal/modules/billing"
	"gilabs.id/portal/api/internal/platform/httpx"
)

func TestXenditCredentialEncryption(t *testing.T) {
	const rawSecret = "xnd_development_secret_123456"

	// 32-byte exact key
	exactKey := "01234567890123456789012345678901"
	enc, err := billing.EncryptCredential(exactKey, rawSecret)
	if err != nil {
		t.Fatalf("EncryptCredential failed: %v", err)
	}
	if enc == rawSecret {
		t.Fatalf("ciphertext must not equal plaintext")
	}
	dec, err := billing.DecryptCredential(exactKey, enc)
	if err != nil {
		t.Fatalf("DecryptCredential failed: %v", err)
	}
	if dec != rawSecret {
		t.Errorf("expected %q, got %q", rawSecret, dec)
	}

	// Passphrase key (not 32 bytes) normalized via SHA-256
	passKey := "CHANGE_ME_32_BYTE_ENCRYPTION_KEY_LONGER"
	enc2, err := billing.EncryptCredential(passKey, rawSecret)
	if err != nil {
		t.Fatalf("EncryptCredential passphrase failed: %v", err)
	}
	dec2, err := billing.DecryptCredential(passKey, enc2)
	if err != nil {
		t.Fatalf("DecryptCredential passphrase failed: %v", err)
	}
	if dec2 != rawSecret {
		t.Errorf("expected %q, got %q", rawSecret, dec2)
	}

	if _, err := billing.DecryptCredential("wrong-key", enc); err == nil {
		t.Errorf("expected error decrypting with wrong key")
	}
}

func TestXenditClient_CreateInvoiceAndVerifyWebhook(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/v2/invoices" || r.Method != http.MethodPost {
			w.WriteHeader(http.StatusNotFound)
			return
		}
		user, _, ok := r.BasicAuth()
		if !ok || user != "xnd_secret_test" {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`{"id":"xnd_inv_001","invoice_url":"https://checkout.xendit.co/web/xnd_inv_001","status":"PENDING"}`))
	}))
	defer srv.Close()

	client := billing.NewXenditClient("xnd_secret_test", "webhook_tok_123", srv.URL, "http://localhost:3000", "")
	if !client.IsConfigured() {
		t.Fatalf("expected client to be configured")
	}
	if !client.VerifyWebhook("webhook_tok_123") {
		t.Errorf("expected valid webhook token verification")
	}
	if client.VerifyWebhook("invalid_tok") {
		t.Errorf("expected invalid webhook token rejection")
	}

	res, err := client.CreateInvoice(context.Background(), billing.XenditCreateInvoiceParams{
		ExternalID:  "INV-2026-0001",
		Amount:      4500000,
		Description: "Starter Plan",
		PayerEmail:  "owner@example.com",
		InvoiceID:   "inv_1",
		OrgID:       "org_1",
	})
	if err != nil {
		t.Fatalf("CreateInvoice failed: %v", err)
	}
	if res.ID != "xnd_inv_001" || res.InvoiceURL != "https://checkout.xendit.co/web/xnd_inv_001" {
		t.Errorf("unexpected Xendit response: %+v", res)
	}
}

func TestXenditWebhookHandler_TokenRejection(t *testing.T) {
	gormDB, sqlDB := setupTestDB(t)
	defer sqlDB.Close()

	svc, _, _, _, _ := setupTestServices(t, gormDB)
	svc.SetXenditClient(billing.NewXenditClient("xnd_secret", "valid_cb_token", "https://api.xendit.co", "http://localhost:3000", ""))
	h := billing.NewHandler(svc)

	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(httpx.RequireRequestedWith())
	r.POST("/api/v1/billing/webhooks/xendit", h.XenditWebhook)

	body, _ := json.Marshal(map[string]any{
		"id":          "evt_bad_1",
		"external_id": "INV-NONEXISTENT",
		"status":      "PAID",
		"amount":      4500000,
	})

	// Invalid callback token -> 403
	reqBad, _ := http.NewRequest(http.MethodPost, "/api/v1/billing/webhooks/xendit", bytes.NewReader(body))
	reqBad.Header.Set("x-callback-token", "wrong_token")
	wBad := httptest.NewRecorder()
	r.ServeHTTP(wBad, reqBad)
	if wBad.Code != http.StatusForbidden {
		t.Errorf("expected 403 on invalid callback token, got %d", wBad.Code)
	}

	// Valid callback token -> 200 without X-Requested-With header
	reqOk, _ := http.NewRequest(http.MethodPost, "/api/v1/billing/webhooks/xendit", bytes.NewReader(body))
	reqOk.Header.Set("x-callback-token", "valid_cb_token")
	wOk := httptest.NewRecorder()
	r.ServeHTTP(wOk, reqOk)
	if wOk.Code != http.StatusOK {
		t.Errorf("expected 200 on valid callback token, got %d (%s)", wOk.Code, wOk.Body.String())
	}
}

func TestSubscribeAndCheckout_WithAndWithoutXendit(t *testing.T) {
	gormDB, sqlDB := setupTestDB(t)
	defer sqlDB.Close()

	svc, _, _, coreOrgs, _ := setupTestServices(t, gormDB)
	ctx := context.Background()

	uid := uuid.NewString()[:8]
	orgID := "org_sub_" + uid
	err := gormDB.Exec(`
		INSERT INTO core_orgs (id, name, slug, status, active_slot_limit)
		VALUES (?, 'Sub Test Org', ?, 'active', 1)
	`, orgID, "sub-test-org-"+uid).Error
	if err != nil {
		t.Fatalf("failed to create test org: %v", err)
	}

	// 1. Without Xendit secret key -> still creates pending subscription & sent invoice cleanly
	svc.SetXenditClient(billing.NewXenditClient("", "", "https://api.xendit.co", "http://localhost:3000", ""))
	res1, err := svc.SubscribeAndCheckout(ctx, orgID, "growth", "owner@example.com", "usr_1", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("SubscribeAndCheckout without Xendit failed: %v", err)
	}
	if res1.XenditConfigured || res1.PaymentURL != "" {
		t.Errorf("expected XenditConfigured=false and empty payment URL")
	}
	if res1.Invoice == nil || res1.Invoice.Total != billing.HypotheticalPriceGrowth {
		t.Errorf("expected growth invoice total %d, got %+v", billing.HypotheticalPriceGrowth, res1.Invoice)
	}

	// 2. With mock Xendit server -> creates hosted payment URL & webhook unlocks slots
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`{"id":"xnd_checkout_` + uid + `","invoice_url":"https://checkout.xendit.co/web/xnd_checkout_` + uid + `","status":"PENDING"}`))
	}))
	defer srv.Close()

	svc.SetXenditClient(billing.NewXenditClient("xnd_key", "cb_tok", srv.URL, "http://localhost:3000", ""))
	res2, err := svc.SubscribeAndCheckout(ctx, orgID, "growth", "owner@example.com", "usr_1", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("SubscribeAndCheckout with Xendit failed: %v", err)
	}
	if !res2.XenditConfigured || res2.PaymentURL != "https://checkout.xendit.co/web/xnd_checkout_"+uid {
		t.Errorf("expected Xendit payment URL, got %+v", res2)
	}

	status, err := svc.HandleXenditWebhook(ctx, "evt_sub_paid_"+uid, res2.Invoice.Number, "xnd_checkout_"+uid, "PAID", res2.Invoice.Total, []byte(`{"status":"PAID"}`))
	if err != nil || status != "paid" {
		t.Fatalf("HandleXenditWebhook failed: status=%s err=%v", status, err)
	}

	limit, err := coreOrgs.GetActiveSlotLimit(ctx, orgID)
	if err != nil || limit != 2 {
		t.Errorf("expected active slot limit unlocked to 2 after Growth payment, got %d (err: %v)", limit, err)
	}
}

func TestGetClientSubscription_AutoSyncsPaidXenditInvoice(t *testing.T) {
	gormDB, sqlDB := setupTestDB(t)
	defer sqlDB.Close()

	svc, _, _, coreOrgs, _ := setupTestServices(t, gormDB)
	ctx := context.Background()

	uid := uuid.NewString()[:8]
	orgID := "org_sync_" + uid
	err := gormDB.Exec(`
		INSERT INTO core_orgs (id, name, slug, status, active_slot_limit)
		VALUES (?, 'AutoSync Org', ?, 'active', 1)
	`, orgID, "autosync-org-"+uid).Error
	if err != nil {
		t.Fatalf("failed to create test org: %v", err)
	}

	xndID := "xnd_sync_" + uid
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		if r.Method == http.MethodPost && r.URL.Path == "/v2/invoices" {
			_, _ = w.Write([]byte(`{"id":"` + xndID + `","invoice_url":"https://checkout.xendit.co/web/` + xndID + `","status":"PENDING"}`))
			return
		}
		if r.Method == http.MethodGet && r.URL.Path == "/v2/invoices/"+xndID {
			_, _ = w.Write([]byte(`{"id":"` + xndID + `","invoice_url":"https://checkout.xendit.co/web/` + xndID + `","status":"PAID","amount":8000000}`))
			return
		}
		w.WriteHeader(http.StatusNotFound)
	}))
	defer srv.Close()

	svc.SetXenditClient(billing.NewXenditClient("xnd_key", "cb_tok", srv.URL, "http://localhost:3000", ""))
	res, err := svc.SubscribeAndCheckout(ctx, orgID, "growth", "owner@example.com", "usr_1", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("SubscribeAndCheckout failed: %v", err)
	}
	if res.Subscription.Status != billing.SubscriptionStatusPending {
		t.Fatalf("expected initial pending status, got %s", res.Subscription.Status)
	}

	sub, err := svc.GetClientSubscription(ctx, orgID)
	if err != nil {
		t.Fatalf("GetClientSubscription failed: %v", err)
	}
	if sub.Status != billing.SubscriptionStatusActive {
		t.Errorf("expected subscription auto-activated to active, got %s", sub.Status)
	}

	limit, err := coreOrgs.GetActiveSlotLimit(ctx, orgID)
	if err != nil || limit != 2 {
		t.Errorf("expected active slot limit 2 after auto-sync, got %d (err: %v)", limit, err)
	}
}

