package core_test

import (
	"bytes"
	"context"
	"encoding/csv"
	"encoding/json"
	"net/http"
	"strings"
	"testing"
	"time"
	"unicode/utf8"

	"github.com/google/uuid"
	"gilabs.id/portal/api/internal/core"
)

func TestSanitizeCSVCellAndResolveDateRange(t *testing.T) {
	if got := core.SanitizeCSVCell("=SUM(A1:B2)"); got != "'=SUM(A1:B2)" {
		t.Fatalf("expected '=' prefix neutralized, got %q", got)
	}
	if got := core.SanitizeCSVCell("+cmd|'/C calc'!A0"); got != "'+cmd|'/C calc'!A0" {
		t.Fatalf("expected '+' prefix neutralized, got %q", got)
	}
	if got := core.SanitizeCSVCell("-1+1"); got != "'-1+1" {
		t.Fatalf("expected '-' prefix neutralized, got %q", got)
	}
	if got := core.SanitizeCSVCell("@SUM(1,2)"); got != "'@SUM(1,2)" {
		t.Fatalf("expected '@' prefix neutralized, got %q", got)
	}
	if got := core.SanitizeCSVCell("\tTAB"); got != "'\tTAB" {
		t.Fatalf("expected tab prefix neutralized, got %q", got)
	}
	if got := core.SanitizeCSVCell("Baris 1\r\nBaris 2"); got != "Baris 1\nBaris 2" {
		t.Fatalf("expected CRLF normalized, got %q", got)
	}

	// Fixed moment: 2026-05-15 01:00 UTC -> 2026-05-15 08:00 WIB
	nowUTC := time.Date(2026, 5, 15, 1, 0, 0, 0, time.UTC)

	fromM, toM, infoM := core.ResolveActivityDateRange("this_month", "", "", nowUTC)
	if infoM.FromDate != "2026-05-01" || infoM.ToDate != "2026-05-31" {
		t.Fatalf("unexpected this_month info: %+v", infoM)
	}
	// 2026-05-01 00:00 WIB == 2026-04-30 17:00 UTC
	if !fromM.Equal(time.Date(2026, 4, 30, 17, 0, 0, 0, time.UTC)) {
		t.Fatalf("unexpected WIB->UTC start for this_month: %s", fromM)
	}
	if !toM.Equal(time.Date(2026, 5, 31, 17, 0, 0, 0, time.UTC)) {
		t.Fatalf("unexpected WIB->UTC end for this_month: %s", toM)
	}

	_, _, infoLM := core.ResolveActivityDateRange("last_month", "", "", nowUTC)
	if infoLM.FromDate != "2026-04-01" || infoLM.ToDate != "2026-04-30" {
		t.Fatalf("unexpected last_month info: %+v", infoLM)
	}

	_, _, infoY := core.ResolveActivityDateRange("this_year", "", "", nowUTC)
	if infoY.FromDate != "2026-01-01" || infoY.ToDate != "2026-12-31" {
		t.Fatalf("unexpected this_year info: %+v", infoY)
	}

	fromC, toC, infoC := core.ResolveActivityDateRange("custom", "2026-03-10", "2026-03-05", nowUTC)
	if infoC.FromDate != "2026-03-05" || infoC.ToDate != "2026-03-10" || !fromC.Before(toC) {
		t.Fatalf("expected reversed custom dates to swap cleanly, got %+v", infoC)
	}
}

func TestStaffActivityLogsAndStreamingCSVExport(t *testing.T) {
	gormDB, svc := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	suffix := uuid.NewString()[:8]

	// Create admin, two engineers, and a client org
	adminEmail := "act-admin-" + suffix + "@gilabs.id"
	_, err := svc.CreateStaff(ctx, adminEmail, "Admin Aktivitas", "PasswordKuat123!", core.StaffRoleAdmin)
	if err != nil {
		t.Fatalf("CreateStaff admin failed: %v", err)
	}
	_, _, _, adminToken, err := svc.LoginWithContact(ctx, adminEmail, "PasswordKuat123!", "", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("Login admin failed: %v", err)
	}

	engAEmail := "act-enga-" + suffix + "@gilabs.id"
	engA, err := svc.CreateStaff(ctx, engAEmail, "Budi Developer", "PasswordKuat123!", core.StaffRoleEngineer)
	if err != nil {
		t.Fatalf("CreateStaff engA failed: %v", err)
	}
	_, _, _, engAToken, err := svc.LoginWithContact(ctx, engAEmail, "PasswordKuat123!", "", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("Login engA failed: %v", err)
	}

	engBEmail := "act-engb-" + suffix + "@gilabs.id"
	engB, err := svc.CreateStaff(ctx, engBEmail, "Sari Developer", "PasswordKuat123!", core.StaffRoleEngineer)
	if err != nil {
		t.Fatalf("CreateStaff engB failed: %v", err)
	}

	_, org, _, clientToken, err := svc.Register(ctx, "Klien Aktivitas", "PT Maju "+suffix, "act-client-"+suffix+"@example.com", "PasswordKuat123!", "081234567891", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("Register client failed: %v", err)
	}

	r := setupFeedbackRouter(svc)

	// 1. RBAC checks: unauthenticated -> 401, client & engineer -> 403
	if w := doJSONReq(r, http.MethodGet, "/api/v1/staff/activity-logs", "", nil); w.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 unauthenticated, got %d", w.Code)
	}
	for _, tok := range []string{clientToken, engAToken} {
		if w := doJSONReq(r, http.MethodGet, "/api/v1/staff/activity-logs", tok, nil); w.Code != http.StatusForbidden {
			t.Fatalf("expected 403 for non-admin on activity-logs, got %d", w.Code)
		}
		if w := doJSONReq(r, http.MethodGet, "/api/v1/staff/activity-logs/export", tok, nil); w.Code != http.StatusForbidden {
			t.Fatalf("expected 403 for non-admin on activity-logs/export, got %d", w.Code)
		}
	}

	// 2. Record activity logs: long context (>1000 runes) + formula injection payload + different timestamps
	longContext := strings.Repeat("x", 1205)
	now := time.Now().UTC()
	ctxA := core.WithStaffActor(ctx, core.StaffActor{
		ID:    engA.ID,
		Name:  engA.Name,
		Email: engA.Email,
		Role:  engA.StaffRole,
	})
	core.RecordStaffActivity(ctxA, gormDB, core.RecordStaffActivityInput{
		OrgID:         org.ID,
		Module:        core.ActivityModuleBacklog,
		Action:        core.ActionRequestEstimateConfirmed,
		ProjectRef:    "req-" + suffix,
		ProjectNumber: "REQ-10",
		ProjectTitle:  "Portal Kasir " + suffix,
		Priority:      "high",
		ContextText:   longContext,
		OutcomeNote:   "=HYPERLINK(\"http://evil\",\"klik\")",
		CreatedAt:     now.Add(-2 * time.Minute),
	})

	ctxB := core.WithStaffActor(ctx, core.StaffActor{
		ID:    engB.ID,
		Name:  engB.Name,
		Email: engB.Email,
		Role:  engB.StaffRole,
	})
	core.RecordStaffActivity(ctxB, gormDB, core.RecordStaffActivityInput{
		OrgID:         org.ID,
		Module:        core.ActivityModuleBacklog,
		Action:        core.ActionFeatureShipped,
		ProjectRef:    "req-" + suffix,
		ProjectNumber: "REQ-10",
		ProjectTitle:  "Portal Kasir " + suffix,
		ItemRef:       "feat-1-" + suffix,
		ItemTitle:     "Integrasi QRIS Dinamis",
		ItemKind:      "integration",
		Priority:      "high",
		ContextText:   "Webhook QRIS & verifikasi HMAC",
		OutcomeNote:   "Sudah diuji di staging dengan sandbox.",
		CreatedAt:     now.Add(-1 * time.Minute),
	})

	// Insert an out-of-range record from 2 years ago to verify period filter excludes it in this_month / this_year
	core.RecordStaffActivity(ctxB, gormDB, core.RecordStaffActivityInput{
		OrgID:         org.ID,
		Module:        core.ActivityModuleMaintenance,
		Action:        core.ActionAppTicketResolved,
		ProjectRef:    "app-old-" + suffix,
		ProjectTitle:  "Aplikasi Lama " + suffix,
		ItemRef:       "tkt-old-" + suffix,
		ItemTitle:     "Fix SSL Lama",
		ItemKind:      "bug",
		ContextText:   "Log lama 2 tahun lalu",
		OutcomeNote:   "Selesai",
		CreatedAt:     now.AddDate(-2, 0, 0),
	})

	// 3. Query list endpoint filtered by unique org suffix and category=shipped
	wList := doJSONReq(r, http.MethodGet, "/api/v1/staff/activity-logs?period=this_month&category=shipped&q="+suffix, adminToken, nil)
	if wList.Code != http.StatusOK {
		t.Fatalf("expected 200 on activity-logs, got %d: %s", wList.Code, wList.Body.String())
	}

	var listResp struct {
		Success bool                         `json:"success"`
		Data    core.StaffActivityListResult `json:"data"`
		Meta    struct {
			Total int64 `json:"total"`
		} `json:"meta"`
	}
	if err := json.Unmarshal(wList.Body.Bytes(), &listResp); err != nil {
		t.Fatalf("unmarshal activity list failed: %v", err)
	}
	if listResp.Meta.Total != 1 || len(listResp.Data.Items) != 1 {
		t.Fatalf("expected exactly 1 shipped item for suffix %s, got total=%d len=%d", suffix, listResp.Meta.Total, len(listResp.Data.Items))
	}
	if listResp.Data.Items[0].ActorID != engB.ID || listResp.Data.Items[0].OrgName == "" {
		t.Fatalf("expected actor engB and resolved org_name, got %+v", listResp.Data.Items[0])
	}
	if listResp.Data.Summary.FeaturesShipped != 1 {
		t.Fatalf("expected summary.features_shipped=1, got %+v", listResp.Data.Summary)
	}

	// Query all categories for this suffix -> should show both engA and engB in developers summary, and exclude 2-year-old row
	wAll := doJSONReq(r, http.MethodGet, "/api/v1/staff/activity-logs?period=this_year&q="+suffix, adminToken, nil)
	if wAll.Code != http.StatusOK {
		t.Fatalf("expected 200 on all activity-logs, got %d", wAll.Code)
	}
	var allResp struct {
		Data core.StaffActivityListResult `json:"data"`
	}
	_ = json.Unmarshal(wAll.Body.Bytes(), &allResp)
	if allResp.Data.Summary.TotalActions != 2 || len(allResp.Data.Developers) != 2 {
		t.Fatalf("expected 2 actions across 2 devs in this_year, got summary=%+v devs=%+v", allResp.Data.Summary, allResp.Data.Developers)
	}

	// Verify rune truncation at DB write time (1000 max runes for context_text)
	var storedLen int
	var storedCtx string
	_ = gormDB.Raw("SELECT context_text FROM core_staff_activity_logs WHERE actor_id = ? AND project_number = 'REQ-10' ORDER BY created_at ASC LIMIT 1", engA.ID).Scan(&storedCtx).Error
	storedLen = utf8.RuneCountInString(storedCtx)
	if storedLen != 1000 {
		t.Fatalf("expected stored context_text truncated to 1000 runes, got %d", storedLen)
	}

	// 4. Streaming CSV Export verification: UTF-8 BOM, headers, chronological order, formula neutralization
	wCSV := doJSONReq(r, http.MethodGet, "/api/v1/staff/activity-logs/export?period=this_month&q="+suffix, adminToken, nil)
	if wCSV.Code != http.StatusOK {
		t.Fatalf("expected 200 on CSV export, got %d: %s", wCSV.Code, wCSV.Body.String())
	}
	if ct := wCSV.Header().Get("Content-Type"); !strings.Contains(ct, "text/csv") {
		t.Fatalf("expected text/csv Content-Type, got %q", ct)
	}
	if cd := wCSV.Header().Get("Content-Disposition"); !strings.Contains(cd, ".csv") {
		t.Fatalf("expected .csv attachment Content-Disposition, got %q", cd)
	}

	rawBytes := wCSV.Body.Bytes()
	bom := []byte{0xEF, 0xBB, 0xBF}
	if !bytes.HasPrefix(rawBytes, bom) {
		t.Fatalf("expected UTF-8 BOM prefix on exported CSV")
	}
	records, err := csv.NewReader(bytes.NewReader(bytes.TrimPrefix(rawBytes, bom))).ReadAll()
	if err != nil {
		t.Fatalf("failed to parse streamed CSV: %v", err)
	}
	if len(records) != 3 { // 1 header + 2 rows
		t.Fatalf("expected 3 CSV rows (header + 2 entries), got %d", len(records))
	}
	// Row 1 (chronological ASC) should be engA's estimate confirmation with neutralized formula note
	if records[1][3] != engA.Name || records[1][7] != core.ActionRequestEstimateConfirmed {
		t.Fatalf("unexpected first data CSV row: %+v", records[1])
	}
	if !strings.HasPrefix(records[1][17], "'=HYPERLINK") {
		t.Fatalf("expected formula injection neutralized with leading quote, got %q", records[1][17])
	}
	// Row 2 should be engB's shipped feature
	if records[2][3] != engB.Name || records[2][7] != core.ActionFeatureShipped || records[2][15] != "Integrasi QRIS Dinamis" {
		t.Fatalf("unexpected second data CSV row: %+v", records[2])
	}
}
