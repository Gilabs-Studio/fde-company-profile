package maintenance_test

import (
	"bytes"
	"context"
	"encoding/json"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"sync"
	"testing"
	"time"

	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/modules/maintenance"
	"gilabs.id/portal/api/internal/platform/db"
	"gilabs.id/portal/api/internal/platform/httpx"
	"gilabs.id/portal/api/internal/platform/migrator"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

func setupMaintenanceTestDB(t *testing.T) *gorm.DB {
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable"
	}
	gormDB, sqlDB, err := db.Connect(dbURL, db.DefaultOptions())
	if err != nil {
		t.Skipf("skipping maintenance test, postgres unreachable: %v", err)
		return nil
	}
	if err := core.Migrate(sqlDB); err != nil {
		t.Fatalf("core migration failed: %v", err)
	}
	if err := migrator.RunModule(sqlDB, maintenance.New()); err != nil {
		t.Fatalf("maintenance migration failed: %v", err)
	}
	return gormDB
}

func seedTestOrgAndUsers(t *testing.T, gdb *gorm.DB, tag string) (orgID, ownerToken, memberToken, staffToken string) {
	now := time.Now().UTC()
	orgID = "org_mt_" + tag + "_" + uuid.NewString()[:6]
	ownerID := "usr_mt_own_" + uuid.NewString()[:6]
	memberID := "usr_mt_mem_" + uuid.NewString()[:6]
	staffID := "usr_mt_eng_" + uuid.NewString()[:6]

	if err := gdb.Exec(
		"INSERT INTO core_orgs (id, name, slug, status, active_slot_limit, created_at, updated_at) VALUES (?, ?, ?, 'active', 2, ?, ?)",
		orgID, "Org "+tag, "org-mt-"+tag+"-"+uuid.NewString()[:6], now, now,
	).Error; err != nil {
		t.Fatalf("insert org: %v", err)
	}
	if err := gdb.Exec(
		"INSERT INTO core_users (id, email, name, password_hash, staff_role, created_at, updated_at) VALUES (?, ?, 'Pemilik Org', 'hash', '', ?, ?)",
		ownerID, "owner_"+uuid.NewString()[:6]+"@example.com", now, now,
	).Error; err != nil {
		t.Fatalf("insert owner: %v", err)
	}
	if err := gdb.Exec(
		"INSERT INTO core_users (id, email, name, password_hash, staff_role, created_at, updated_at) VALUES (?, ?, 'Anggota Org', 'hash', '', ?, ?)",
		memberID, "member_"+uuid.NewString()[:6]+"@example.com", now, now,
	).Error; err != nil {
		t.Fatalf("insert member: %v", err)
	}
	if err := gdb.Exec(
		"INSERT INTO core_users (id, email, name, password_hash, staff_role, created_at, updated_at) VALUES (?, ?, 'Engineer GiLabs', 'hash', 'staff_engineer', ?, ?)",
		staffID, "eng_"+uuid.NewString()[:6]+"@gilabs.id", now, now,
	).Error; err != nil {
		t.Fatalf("insert staff: %v", err)
	}
	if err := gdb.Exec(
		"INSERT INTO core_memberships (id, user_id, org_id, role, created_at, updated_at) VALUES (?, ?, ?, 'client_owner', ?, ?)",
		"mem_"+uuid.NewString()[:8], ownerID, orgID, now, now,
	).Error; err != nil {
		t.Fatalf("insert owner membership: %v", err)
	}
	if err := gdb.Exec(
		"INSERT INTO core_memberships (id, user_id, org_id, role, created_at, updated_at) VALUES (?, ?, ?, 'client_member', ?, ?)",
		"mem_"+uuid.NewString()[:8], memberID, orgID, now, now,
	).Error; err != nil {
		t.Fatalf("insert member membership: %v", err)
	}

	makeSession := func(uid string) string {
		raw := "tok_" + uuid.NewString()
		hash := core.HashToken(raw)
		if err := gdb.Exec(
			"INSERT INTO core_sessions (id, user_id, token_hash, ip_address, user_agent, expires_at, last_seen_at, created_at) VALUES (?, ?, ?, '127.0.0.1', 'go-test', ?, ?, ?)",
			"ses_"+uuid.NewString()[:8], uid, hash, now.Add(24*time.Hour), now, now,
		).Error; err != nil {
			t.Fatalf("insert session: %v", err)
		}
		return raw
	}

	return orgID, makeSession(ownerID), makeSession(memberID), makeSession(staffID)
}

func TestComplexityAssessmentScoring(t *testing.T) {
	basic := maintenance.ComputeComplexityRecommendation(maintenance.ComplexityAssessment{
		ModuleLevel:      "1_2",
		IntegrationLevel: "none",
		SensitiveData:    false,
		UserScale:        "small",
		UptimeNeed:       "standard",
	})
	if basic.RecommendedTier != maintenance.TierBasic || basic.Score != 0 {
		t.Fatalf("expected basic tier score 0, got %s (%d)", basic.RecommendedTier, basic.Score)
	}

	standard := maintenance.ComputeComplexityRecommendation(maintenance.ComplexityAssessment{
		ModuleLevel:      "3_5",
		IntegrationLevel: "1_2",
		SensitiveData:    false,
		UserScale:        "small",
		UptimeNeed:       "standard",
	})
	if standard.RecommendedTier != maintenance.TierStandard || standard.Score != 3 {
		t.Fatalf("expected standard tier score 3, got %s (%d)", standard.RecommendedTier, standard.Score)
	}

	business := maintenance.ComputeComplexityRecommendation(maintenance.ComplexityAssessment{
		ModuleLevel:      "3_5",
		IntegrationLevel: "3_plus",
		SensitiveData:    true,
		UserScale:        "medium",
		UptimeNeed:       "standard",
	})
	if business.RecommendedTier != maintenance.TierBusiness || business.Score != 8 {
		t.Fatalf("expected business tier score 8, got %s (%d)", business.RecommendedTier, business.Score)
	}

	critical := maintenance.ComputeComplexityRecommendation(maintenance.ComplexityAssessment{
		ModuleLevel:      "6_plus",
		IntegrationLevel: "3_plus",
		SensitiveData:    true,
		UserScale:        "large",
		UptimeNeed:       "high",
	})
	if critical.RecommendedTier != maintenance.TierCritical || critical.Score != 13 {
		t.Fatalf("expected critical tier score 13, got %s (%d)", critical.RecommendedTier, critical.Score)
	}
}

func TestMaintenanceFullLifecycleAndTenantIsolation(t *testing.T) {
	gdb := setupMaintenanceTestDB(t)
	if gdb == nil {
		return
	}

	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(httpx.Recoverer(slog.Default()))
	v1 := r.Group("/api/v1")
	maintenance.New().RegisterRoutes(v1, gdb)

	// Stub billing bridge to verify invoice gate and non-empty invoice linkage
	var mu sync.Mutex
	invoiceStatuses := map[string]string{}
	core.RegisterMaintenanceBillingHooks(
		func(ctx context.Context, orgID, payerEmail, actorUserID, ip, ua string, items []core.MaintenanceInvoiceItem) (*core.MaintenanceInvoiceResult, error) {
			mu.Lock()
			defer mu.Unlock()
			invID := "inv_mt_" + uuid.NewString()[:8]
			var total int64
			for _, it := range items {
				total += int64(it.Qty) * it.UnitPrice
			}
			invoiceStatuses[invID] = "sent"
			return &core.MaintenanceInvoiceResult{
				InvoiceID:     invID,
				InvoiceNumber: "INV-2026-9901",
				TotalIDR:      total,
				Status:        "sent",
			}, nil
		},
		func(ctx context.Context, orgID, invoiceID string) (string, error) {
			mu.Lock()
			defer mu.Unlock()
			return invoiceStatuses[invoiceID], nil
		},
	)
	t.Cleanup(func() {
		core.RegisterMaintenanceBillingHooks(nil, nil)
	})

	orgA, ownerAToken, memberAToken, staffToken := seedTestOrgAndUsers(t, gdb, "a")
	_, ownerBToken, _, _ := seedTestOrgAndUsers(t, gdb, "b")

	doReq := func(method, path, token string, body any) *httptest.ResponseRecorder {
		var buf bytes.Buffer
		if body != nil {
			_ = json.NewEncoder(&buf).Encode(body)
		}
		req := httptest.NewRequest(method, path, &buf)
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("X-Requested-With", "app")
		if token != "" {
			req.Header.Set("Authorization", "Bearer "+token)
		}
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		return w
	}

	// 1. Engineer creates VPS node
	w := doReq("POST", "/api/v1/staff/maintenance/servers", staffToken, map[string]any{
		"name":             "prod-jkt-01",
		"provider":         "Biznet Gio",
		"region":           "Jakarta",
		"ip_address":       "103.10.20.30",
		"vcpu":             4,
		"ram_gb":           8,
		"disk_gb":          120,
		"os_info":          "Ubuntu 24.04",
		"monthly_cost_idr": 450000,
	})
	if w.Code != http.StatusCreated {
		t.Fatalf("create VPS failed (%d): %s", w.Code, w.Body.String())
	}
	var srvResp struct {
		Data maintenance.ServerSummaryView `json:"data"`
	}
	_ = json.Unmarshal(w.Body.Bytes(), &srvResp)
	serverID := srvResp.Data.ID

	// 2. Client A requests deploy & maintenance
	w = doReq("POST", "/api/v1/maintenance/deploy-requests", ownerAToken, map[string]any{
		"request_ref":            "req_done_1",
		"request_title_snapshot": "Sistem Kasir Web",
		"app_name":               "Kasir Retail A",
		"hosting_type":           "gilabs",
		"domain":                 "kasir.toko-a.id",
		"emergency_contact":      "08123456789",
	})
	if w.Code != http.StatusCreated {
		t.Fatalf("create deploy request failed (%d): %s", w.Code, w.Body.String())
	}
	var depResp struct {
		Data maintenance.ClientDeployRequestView `json:"data"`
	}
	_ = json.Unmarshal(w.Body.Bytes(), &depResp)
	deployID := depResp.Data.ID

	// Duplicate open deploy request for same request_ref should be rejected
	wDup := doReq("POST", "/api/v1/maintenance/deploy-requests", ownerAToken, map[string]any{
		"request_ref": "req_done_1",
		"app_name":    "Kasir Retail A Duplikat",
	})
	if wDup.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 on duplicate deploy request, got %d", wDup.Code)
	}

	// 3. Staff quotes deploy request with readiness incomplete first
	w = doReq("POST", "/api/v1/staff/maintenance/deploy-requests/"+deployID+"/quote", staffToken, map[string]any{
		"assessment": map[string]any{
			"module_level":      "3_5",
			"integration_level": "1_2",
			"sensitive_data":    true,
			"user_scale":        "medium",
			"uptime_need":       "extended",
		},
		"ready_backup":       true,
		"ready_monitoring":   true,
		"ready_security":     false,
		"ready_docs":         true,
		"quoted_tier":        "business",
		"setup_fee_idr":      3000000,
		"monthly_price_idr":  8500000,
		"third_party_est_idr": 450000,
		"included_hours":     12,
		"staff_quote_note":   "Termasuk setup backup harian.",
	})
	if w.Code != http.StatusOK {
		t.Fatalf("staff quote failed (%d): %s", w.Code, w.Body.String())
	}

	// 4. Client Member cannot approve quote (403); Client Owner approves (200) and gets invoice
	wMem := doReq("POST", "/api/v1/maintenance/deploy-requests/"+deployID+"/approve", memberAToken, nil)
	if wMem.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for client_member approve, got %d", wMem.Code)
	}

	w = doReq("POST", "/api/v1/maintenance/deploy-requests/"+deployID+"/approve", ownerAToken, nil)
	if w.Code != http.StatusOK {
		t.Fatalf("client owner approve failed (%d): %s", w.Code, w.Body.String())
	}
	var appQuoteResp struct {
		Data maintenance.ApproveDeployResponse `json:"data"`
	}
	_ = json.Unmarshal(w.Body.Bytes(), &appQuoteResp)
	if appQuoteResp.Data.InvoiceID == "" || appQuoteResp.Data.InvoiceNumber != "INV-2026-9901" {
		t.Fatalf("expected invoice issued on approve, got %+v", appQuoteResp.Data)
	}

	// 5. Activation blocked while readiness is incomplete (ready_security == false)
	w = doReq("POST", "/api/v1/staff/maintenance/deploy-requests/"+deployID+"/activate", staffToken, map[string]any{
		"server_id": serverID,
	})
	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 when readiness incomplete, got %d", w.Code)
	}

	// Complete readiness, still blocked while invoice is unpaid
	w = doReq("PATCH", "/api/v1/staff/maintenance/deploy-requests/"+deployID+"/readiness", staffToken, map[string]any{
		"ready_security": true,
	})
	if w.Code != http.StatusOK {
		t.Fatalf("readiness update failed (%d): %s", w.Code, w.Body.String())
	}

	w = doReq("POST", "/api/v1/staff/maintenance/deploy-requests/"+deployID+"/activate", staffToken, map[string]any{
		"server_id": serverID,
	})
	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 when invoice unpaid, got %d: %s", w.Code, w.Body.String())
	}

	// Mark invoice paid and activate successfully
	mu.Lock()
	invoiceStatuses[appQuoteResp.Data.InvoiceID] = "paid"
	mu.Unlock()

	w = doReq("POST", "/api/v1/staff/maintenance/deploy-requests/"+deployID+"/activate", staffToken, map[string]any{
		"server_id":       serverID,
		"stack":           "Next.js + Go",
		"current_version": "v1.2.0",
	})
	if w.Code != http.StatusOK {
		t.Fatalf("activate failed (%d): %s", w.Code, w.Body.String())
	}
	var actResp struct {
		Data maintenance.StaffAppView `json:"data"`
	}
	_ = json.Unmarshal(w.Body.Bytes(), &actResp)
	appID := actResp.Data.ID
	if actResp.Data.OrgID != orgA || actResp.Data.ServerID != serverID {
		t.Fatalf("unexpected activated app: %+v", actResp.Data)
	}

	// 6. VPS delete must fail while app is hosted on it
	wDel := doReq("DELETE", "/api/v1/staff/maintenance/servers/"+serverID, staffToken, nil)
	if wDel.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 deleting server with active app, got %d", wDel.Code)
	}

	// 7. Staff logs security update; client sees increment and zero internal server_id leakage
	w = doReq("POST", "/api/v1/staff/maintenance/apps/"+appID+"/updates", staffToken, map[string]any{
		"kind":          "security",
		"version_label": "v1.2.1",
		"summary":       "Pembaruan keamanan TLS dan pustaka runtime.",
	})
	if w.Code != http.StatusCreated {
		t.Fatalf("log update failed (%d): %s", w.Code, w.Body.String())
	}

	w = doReq("GET", "/api/v1/maintenance/apps", ownerAToken, nil)
	if w.Code != http.StatusOK {
		t.Fatalf("client list apps failed (%d): %s", w.Code, w.Body.String())
	}
	if bytes.Contains(w.Body.Bytes(), []byte(`"server_id"`)) || bytes.Contains(w.Body.Bytes(), []byte(`"repo_url"`)) {
		t.Fatalf("client response leaked internal server_id or repo_url: %s", w.Body.String())
	}
	var clientListResp struct {
		Data []maintenance.ClientAppView `json:"data"`
	}
	_ = json.Unmarshal(w.Body.Bytes(), &clientListResp)
	if len(clientListResp.Data) == 0 || clientListResp.Data[0].SecurityUpdatesMonth != 1 {
		t.Fatalf("expected security_updates_month == 1, got %+v", clientListResp.Data)
	}

	// 8. Tenant isolation: Org B gets 404 on Org A's app & deploy request
	wIsoApp := doReq("GET", "/api/v1/maintenance/apps/"+appID, ownerBToken, nil)
	if wIsoApp.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for cross-tenant app GET, got %d", wIsoApp.Code)
	}
	wIsoDep := doReq("POST", "/api/v1/maintenance/deploy-requests/"+deployID+"/cancel", ownerBToken, nil)
	if wIsoDep.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for cross-tenant deploy cancel, got %d", wIsoDep.Code)
	}

	// 9. Feature update log, client maintenance ticket + media attachment, staff resolve -> timeline, and paginated updates
	wFeat := doReq("POST", "/api/v1/staff/maintenance/apps/"+appID+"/updates", staffToken, map[string]any{
		"kind":          "feature",
		"version_label": "v1.3.0",
		"summary":       "Penambahan modul ekspor laporan bulanan.",
	})
	if wFeat.Code != http.StatusCreated {
		t.Fatalf("log feature update failed (%d): %s", wFeat.Code, wFeat.Body.String())
	}

	wTkt := doReq("POST", "/api/v1/maintenance/apps/"+appID+"/tickets", ownerAToken, map[string]any{
		"kind":        "bug",
		"title":       "Tombol cetak struk tidak merespons",
		"description": "Saat klik cetak di Safari iOS, dialog print tidak muncul.",
		"attachments": []map[string]any{
			{"asset_id": "ast-1", "name": "screenshot.webp", "mime_type": "image/webp", "size_bytes": 12040},
		},
	})
	if wTkt.Code != http.StatusCreated {
		t.Fatalf("create client ticket failed (%d): %s", wTkt.Code, wTkt.Body.String())
	}
	var tktResp struct {
		Data maintenance.AppTicketView `json:"data"`
	}
	_ = json.Unmarshal(wTkt.Body.Bytes(), &tktResp)
	if tktResp.Data.ID == "" || len(tktResp.Data.Attachments) != 1 {
		t.Fatalf("unexpected ticket response: %+v", tktResp.Data)
	}

	// Cross-tenant ticket creation & updates list must return 404
	if wIsoTkt := doReq("GET", "/api/v1/maintenance/apps/"+appID+"/updates?page=1&per_page=2", ownerBToken, nil); wIsoTkt.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for cross-tenant updates pagination, got %d", wIsoTkt.Code)
	}

	// Staff resolves ticket -> automatically logs update to app timeline
	wRes := doReq("POST", "/api/v1/staff/maintenance/tickets/"+tktResp.Data.ID+"/resolve", staffToken, map[string]any{
		"kind":          "bugfix",
		"version_label": "v1.3.1",
		"summary":       "Perbaikan kompatibilitas cetak struk pada Safari iOS.",
	})
	if wRes.Code != http.StatusOK {
		t.Fatalf("resolve ticket failed (%d): %s", wRes.Code, wRes.Body.String())
	}

	// Paginated timeline endpoint returns server-side page 1 of 2 items with meta.total >= 4
	wPage := doReq("GET", "/api/v1/maintenance/apps/"+appID+"/updates?page=1&per_page=2", ownerAToken, nil)
	if wPage.Code != http.StatusOK {
		t.Fatalf("paginated updates failed (%d): %s", wPage.Code, wPage.Body.String())
	}
	var pageResp struct {
		Data []maintenance.UpdateLog `json:"data"`
		Meta struct {
			Page    int   `json:"page"`
			PerPage int   `json:"per_page"`
			Total   int64 `json:"total"`
		} `json:"meta"`
	}
	_ = json.Unmarshal(wPage.Body.Bytes(), &pageResp)
	if len(pageResp.Data) != 2 || pageResp.Meta.Total < 4 {
		t.Fatalf("expected 2 items on page 1 and total >= 4, got len=%d total=%d", len(pageResp.Data), pageResp.Meta.Total)
	}
	if pageResp.Data[0].Kind != "bugfix" || pageResp.Data[0].VersionLabel != "v1.3.1" {
		t.Fatalf("expected latest timeline entry to be resolved ticket bugfix v1.3.1, got %+v", pageResp.Data[0])
	}
}
