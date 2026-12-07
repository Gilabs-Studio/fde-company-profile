package billing_test

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"
	"time"

	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/modules/billing"
	"gilabs.id/portal/api/internal/platform/db"
	"gilabs.id/portal/api/internal/platform/migrator"
	"gilabs.id/portal/api/internal/platform/storage"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

func setupTestDB(t *testing.T) (*gorm.DB, *sql.DB) {
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://postgres:postgres@localhost:5434/gilabs_dev?sslmode=disable"
	}

	gormDB, sqlDB, err := db.Connect(dbURL, db.DefaultOptions())
	if err != nil {
		t.Fatalf("failed to connect to test db: %v", err)
	}

	// 1. Ensure core migrations are run
	if err := core.Migrate(sqlDB); err != nil {
		t.Fatalf("failed core migration: %v", err)
	}

	// 2. Ensure billing migrations are run
	mod := billing.New()
	if err := migrator.RunModule(sqlDB, mod); err != nil {
		t.Fatalf("failed billing migration: %v", err)
	}

	// 3. Seed plans
	if err := mod.Seed(context.Background(), gormDB); err != nil {
		t.Fatalf("failed seeding plans: %v", err)
	}

	return gormDB, sqlDB
}

func setupTestServices(t *testing.T, gormDB *gorm.DB) (*billing.Service, *billing.Repository, storage.Storage, *core.OrgsService, *core.Service) {
	repo := billing.NewRepository(gormDB)
	tempDir := t.TempDir()
	store, err := storage.NewLocalStorage(tempDir)
	if err != nil {
		t.Fatalf("failed to init local storage: %v", err)
	}

	coreRepo := core.NewRepository(gormDB)
	coreAudit := core.NewAuditRecorder(gormDB, slog.Default())
	coreNumbering := core.NewNumberingService(gormDB)
	coreOrgs := core.NewOrgsService(gormDB)
	mailer := core.NewLogMailer(slog.Default())
	notifier := core.NewNotifier(mailer, slog.Default())

	coreSvc := core.NewService(coreRepo, coreAudit, coreNumbering, coreOrgs, notifier, core.NewRateLimiter(10, time.Minute, time.Minute))
	billingSvc := billing.NewService(repo, store, coreOrgs, coreNumbering, coreAudit, coreRepo, notifier)

	return billingSvc, repo, store, coreOrgs, coreSvc
}

// Test 1: Kalender Bulan & Kasus Batas Tanggal (31 Jan, 29 Feb, Pergantian Tahun)
func TestAddCalendarMonth_EdgeCases(t *testing.T) {
	tests := []struct {
		name     string
		input    time.Time
		expected time.Time
	}{
		{
			name:     "31 Januari ke 28 Februari (Tahun Biasa 2025)",
			input:    time.Date(2025, time.January, 31, 10, 0, 0, 0, time.UTC),
			expected: time.Date(2025, time.February, 28, 10, 0, 0, 0, time.UTC),
		},
		{
			name:     "31 Januari ke 29 Februari (Tahun Kabisat 2024)",
			input:    time.Date(2024, time.January, 31, 10, 0, 0, 0, time.UTC),
			expected: time.Date(2024, time.February, 29, 10, 0, 0, 0, time.UTC),
		},
		{
			name:     "29 Februari ke 29 Maret (Tahun Kabisat 2024)",
			input:    time.Date(2024, time.February, 29, 10, 0, 0, 0, time.UTC),
			expected: time.Date(2024, time.March, 29, 10, 0, 0, 0, time.UTC),
		},
		{
			name:     "31 Maret ke 30 April",
			input:    time.Date(2026, time.March, 31, 10, 0, 0, 0, time.UTC),
			expected: time.Date(2026, time.April, 30, 10, 0, 0, 0, time.UTC),
		},
		{
			name:     "Pergantian Tahun: 31 Desember ke 31 Januari",
			input:    time.Date(2026, time.December, 31, 15, 30, 0, 0, time.UTC),
			expected: time.Date(2027, time.January, 31, 15, 30, 0, 0, time.UTC),
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			actual := billing.AddCalendarMonth(tc.input)
			if !actual.Equal(tc.expected) {
				t.Errorf("expected %s, got %s", tc.expected.Format("2006-01-02"), actual.Format("2006-01-02"))
			}
		})
	}
}

// Test 2: Perhitungan Total Finansial Murni BIGINT Tanpa Float
func TestFinancialCalculationNoFloat(t *testing.T) {
	gormDB, sqlDB := setupTestDB(t)
	defer sqlDB.Close()
	svc, _, _, _, _ := setupTestServices(t, gormDB)
	ctx := context.Background()

	orgID := "org_test_math_" + uuid.New().String()[:8]
	now := time.Now().UTC()

	// Buat invoice dengan beberapa item dan angka besar
	input := billing.CreateInvoiceInput{
		PeriodStart: now,
		PeriodEnd:   now.AddDate(0, 1, 0),
		DueDate:     now.AddDate(0, 0, 14),
		Items: []billing.CreateInvoiceItemInput{
			{Description: "Paket Growth Hipotesis", Qty: 1, UnitPrice: 15000000},
			{Description: "Slot Tambahan", Qty: 2, UnitPrice: 5000000},
			{Description: "Diskon Promo Spesial", Qty: 1, UnitPrice: 0},
			{Description: "Layanan Khusus", Qty: 3, UnitPrice: 2500000},
		},
	}

	// 15.000.000 + 10.000.000 + 0 + 7.500.000 = 32.500.000
	expectedTotal := int64(32500000)

	inv, err := svc.CreateInvoice(ctx, orgID, input, "staff_admin", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("failed to create invoice: %v", err)
	}

	if inv.Total != expectedTotal {
		t.Errorf("expected total %d, got %d", expectedTotal, inv.Total)
	}

	// Verifikasi tiap item dihitung dengan benar
	if len(inv.Items) != 4 {
		t.Fatalf("expected 4 items, got %d", len(inv.Items))
	}
	if inv.Items[1].Amount != 10000000 {
		t.Errorf("item 1 amount expected 10.000.000, got %d", inv.Items[1].Amount)
	}
}

// Test 3: Pasang Paket Langganan Mengubah active_slot_limit di core_orgs
func TestAssignSubscriptionUpdatesActiveSlotLimit(t *testing.T) {
	gormDB, sqlDB := setupTestDB(t)
	defer sqlDB.Close()
	svc, _, _, coreOrgs, _ := setupTestServices(t, gormDB)
	ctx := context.Background()

	orgID := "org_slot_" + uuid.New().String()[:8]
	// Buat org di core_orgs
	org := core.Organization{
		ID:              orgID,
		Name:            "Tenant Slot Test",
		Slug:            orgID,
		Status:          core.OrgStatusActive,
		ActiveSlotLimit: 1,
	}
	if err := gormDB.Create(&org).Error; err != nil {
		t.Fatalf("failed to create org: %v", err)
	}

	// Pasang paket Growth (2 slots)
	input := billing.AssignSubscriptionInput{
		PlanID: billing.PlanCodeGrowth,
	}

	sub, err := svc.AssignSubscription(ctx, orgID, input, "staff_admin", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("failed to assign subscription: %v", err)
	}

	if sub.Status != billing.SubscriptionStatusActive {
		t.Errorf("expected subscription active, got %s", sub.Status)
	}

	// Verifikasi batas slot aktif di core_orgs terbarui menjadi 2
	slots, err := coreOrgs.GetActiveSlotLimit(ctx, orgID)
	if err != nil {
		t.Fatalf("failed to get active slot limit: %v", err)
	}
	if slots != 2 {
		t.Errorf("expected 2 active slots, got %d", slots)
	}
}

// Test 4: Idempotensi Konfirmasi Pembayaran & Perpanjangan Periode Langganan
func TestConfirmPayment_Idempotent(t *testing.T) {
	gormDB, sqlDB := setupTestDB(t)
	defer sqlDB.Close()
	svc, _, _, _, _ := setupTestServices(t, gormDB)
	ctx := context.Background()

	orgID := "org_idem_" + uuid.New().String()[:8]
	org := core.Organization{
		ID:              orgID,
		Name:            "Tenant Idempotent",
		Slug:            orgID,
		Status:          core.OrgStatusActive,
		ActiveSlotLimit: 1,
	}
	_ = gormDB.Create(&org).Error

	// 1. Pasang paket Starter
	now := time.Date(2026, time.January, 15, 0, 0, 0, 0, time.UTC)
	endInitial := time.Date(2026, time.February, 15, 0, 0, 0, 0, time.UTC)
	_, err := svc.AssignSubscription(ctx, orgID, billing.AssignSubscriptionInput{
		PlanID:             billing.PlanCodeStarter,
		CurrentPeriodStart: &now,
		CurrentPeriodEnd:   &endInitial,
	}, "staff_admin", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("failed to assign sub: %v", err)
	}

	// 2. Buat invoice dan kirim (draft -> sent)
	invInput := billing.CreateInvoiceInput{
		PeriodStart: now,
		PeriodEnd:   endInitial,
		DueDate:     time.Now().UTC().AddDate(0, 0, 7),
		Items: []billing.CreateInvoiceItemInput{
			{Description: "Starter Subscription", Qty: 1, UnitPrice: 7500000},
		},
	}
	inv, err := svc.CreateInvoice(ctx, orgID, invInput, "staff_admin", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("failed to create invoice: %v", err)
	}

	inv, err = svc.SendInvoice(ctx, inv.ID, "staff_admin", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("failed to send invoice: %v", err)
	}

	// 3. Unggah bukti bayar yang valid (PNG asli)
	pngHeader := []byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52}
	payment, err := svc.UploadPaymentProof(ctx, orgID, inv.ID, 7500000, bytes.NewReader(pngHeader), "proof.png", "usr_client", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("failed to upload proof: %v", err)
	}

	// 4. Konfirmasi pertama kali: periode harus diperpanjang satu bulan (15 Februari -> 15 Maret)
	confirmedPay1, err := svc.ConfirmPayment(ctx, payment.ID, "Staff Reviewer", "staff_admin", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("failed to confirm payment: %v", err)
	}
	if confirmedPay1.Status != billing.PaymentStatusConfirmed {
		t.Errorf("expected confirmed, got %s", confirmedPay1.Status)
	}

	subAfter1, _ := svc.GetClientSubscription(ctx, orgID)
	expectedNewEnd := time.Date(2026, time.March, 15, 0, 0, 0, 0, time.UTC)
	if !subAfter1.CurrentPeriodEnd.Equal(expectedNewEnd) {
		t.Errorf("expected period end %s, got %s", expectedNewEnd, subAfter1.CurrentPeriodEnd)
	}

	// 5. Konfirmasi KEDUA KALI (idempoten): hasil tidak boleh memperpanjang periode lagi!
	confirmedPay2, err := svc.ConfirmPayment(ctx, payment.ID, "Staff Reviewer", "staff_admin", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("second confirm failed: %v", err)
	}
	if confirmedPay2.Status != billing.PaymentStatusConfirmed {
		t.Errorf("second confirm expected confirmed, got %s", confirmedPay2.Status)
	}

	subAfter2, _ := svc.GetClientSubscription(ctx, orgID)
	if !subAfter2.CurrentPeriodEnd.Equal(expectedNewEnd) {
		t.Errorf("idempotency broken: period end changed on second confirm to %s", subAfter2.CurrentPeriodEnd)
	}
}

// Test 5: Penolakan Pembayaran Wajib Review Note
func TestRejectPayment_RequiresNote(t *testing.T) {
	gormDB, sqlDB := setupTestDB(t)
	defer sqlDB.Close()
	svc, _, _, _, _ := setupTestServices(t, gormDB)
	ctx := context.Background()

	orgID := "org_rej_" + uuid.New().String()[:8]
	now := time.Now().UTC()

	inv, _ := svc.CreateInvoice(ctx, orgID, billing.CreateInvoiceInput{
		PeriodStart: now,
		PeriodEnd:   now.AddDate(0, 1, 0),
		DueDate:     now.AddDate(0, 0, 7),
		Items:       []billing.CreateInvoiceItemInput{{Description: "Item", Qty: 1, UnitPrice: 1000000}},
	}, "staff_admin", "127.0.0.1", "test")
	_, _ = svc.SendInvoice(ctx, inv.ID, "staff_admin", "127.0.0.1", "test")

	pngHeader := []byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A}
	payment, _ := svc.UploadPaymentProof(ctx, orgID, inv.ID, 1000000, bytes.NewReader(pngHeader), "proof.png", "usr_1", "127.0.0.1", "test")

	// Penolakan tanpa catatan harus gagal
	_, err := svc.RejectPayment(ctx, payment.ID, "   ", "Staff Admin", "staff_admin", "127.0.0.1", "test")
	if !errors.Is(err, billing.ErrNoteRequired) {
		t.Fatalf("expected ErrNoteRequired, got: %v", err)
	}

	// Penolakan dengan catatan berhasil
	rejected, err := svc.RejectPayment(ctx, payment.ID, "Nominal tidak sesuai rekening koran", "Staff Admin", "staff_admin", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("expected reject to succeed: %v", err)
	}
	if rejected.Status != billing.PaymentStatusRejected {
		t.Errorf("expected rejected status, got %s", rejected.Status)
	}
	if rejected.ReviewNote != "Nominal tidak sesuai rekening koran" {
		t.Errorf("review note not stored properly: %s", rejected.ReviewNote)
	}
}

// Test 6: Validasi Berkas Bukti Bayar Palsu & Terlalu Besar
func TestUploadPayment_FakeAndOversizedFiles(t *testing.T) {
	gormDB, sqlDB := setupTestDB(t)
	defer sqlDB.Close()
	svc, _, _, _, _ := setupTestServices(t, gormDB)
	ctx := context.Background()

	orgID := "org_file_val_" + uuid.New().String()[:8]
	now := time.Now().UTC()

	inv, _ := svc.CreateInvoice(ctx, orgID, billing.CreateInvoiceInput{
		PeriodStart: now,
		PeriodEnd:   now.AddDate(0, 1, 0),
		DueDate:     now.AddDate(0, 0, 7),
		Items:       []billing.CreateInvoiceItemInput{{Description: "Item", Qty: 1, UnitPrice: 1000000}},
	}, "staff_admin", "127.0.0.1", "test")
	_, _ = svc.SendInvoice(ctx, inv.ID, "staff_admin", "127.0.0.1", "test")

	// 1. Berkas palsu: ekstensi .png tapi berisi teks biasa
	fakePNG := []byte("<html><body>Fake Image Script</body></html>")
	_, err := svc.UploadPaymentProof(ctx, orgID, inv.ID, 1000000, bytes.NewReader(fakePNG), "fake.png", "usr_1", "127.0.0.1", "test")
	if !errors.Is(err, storage.ErrInvalidFileType) {
		t.Fatalf("expected ErrInvalidFileType, got: %v", err)
	}

	// 2. Berkas lebih dari 5 MB
	oversized := make([]byte, 5*1024*1024+50)
	copy(oversized[:8], []byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A})
	_, err = svc.UploadPaymentProof(ctx, orgID, inv.ID, 1000000, bytes.NewReader(oversized), "oversized.png", "usr_1", "127.0.0.1", "test")
	if !errors.Is(err, storage.ErrFileTooLarge) {
		t.Fatalf("expected ErrFileTooLarge, got: %v", err)
	}
}

// Test 7: Isolasi Multi-Tenant & Anti-IDOR pada Bukti Bayar dan Invoice
func TestMultiTenantIsolation_IDORProtection(t *testing.T) {
	gormDB, sqlDB := setupTestDB(t)
	defer sqlDB.Close()
	svc, _, _, _, _ := setupTestServices(t, gormDB)
	ctx := context.Background()

	orgA := "org_alpha_" + uuid.New().String()[:8]
	orgB := "org_beta_" + uuid.New().String()[:8]
	now := time.Now().UTC()

	// Org A membuat invoice dan mengunggah bukti bayar
	invA, _ := svc.CreateInvoice(ctx, orgA, billing.CreateInvoiceInput{
		PeriodStart: now,
		PeriodEnd:   now.AddDate(0, 1, 0),
		DueDate:     now.AddDate(0, 0, 7),
		Items:       []billing.CreateInvoiceItemInput{{Description: "Item Org A", Qty: 1, UnitPrice: 1000000}},
	}, "staff_admin", "127.0.0.1", "test")
	_, _ = svc.SendInvoice(ctx, invA.ID, "staff_admin", "127.0.0.1", "test")

	pngHeader := []byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A}
	payA, err := svc.UploadPaymentProof(ctx, orgA, invA.ID, 1000000, bytes.NewReader(pngHeader), "proofA.png", "usr_A", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("failed to upload proof for org A: %v", err)
	}

	// Org B mencoba mengakses invoice milik Org A (harus 404 / ErrNotFound)
	_, err = svc.ClientGetInvoice(ctx, orgB, invA.ID)
	if !errors.Is(err, billing.ErrNotFound) {
		t.Errorf("expected ErrNotFound for cross-tenant invoice access, got: %v", err)
	}

	// Org B mencoba mengunduh bukti bayar milik Org A (harus 404 / ErrNotFound)
	_, _, err = svc.GetPaymentProof(ctx, orgB, payA.ID, false)
	if !errors.Is(err, billing.ErrNotFound) {
		t.Errorf("expected ErrNotFound for cross-tenant proof download, got: %v", err)
	}

	// Org A sendiri bisa mengunduh bukti bayarnya
	rc, mime, err := svc.GetPaymentProof(ctx, orgA, payA.ID, false)
	if err != nil {
		t.Fatalf("org A expected to download own proof, got %v", err)
	}
	defer rc.Close()
	if mime != "image/png" {
		t.Errorf("expected image/png, got %s", mime)
	}

	// Staf juga bisa mengunduh bukti bayar Org A
	staffRC, staffMime, err := svc.GetPaymentProof(ctx, "", payA.ID, true)
	if err != nil {
		t.Fatalf("staff expected to download proof, got %v", err)
	}
	defer staffRC.Close()
	if staffMime != "image/png" {
		t.Errorf("expected image/png, got %s", staffMime)
	}
}

// Test 8: Klien Tidak Boleh Melihat Draf Invoice
func TestClientCannotSeeDraftInvoice(t *testing.T) {
	gormDB, sqlDB := setupTestDB(t)
	defer sqlDB.Close()
	svc, _, _, _, _ := setupTestServices(t, gormDB)
	ctx := context.Background()

	orgID := "org_draft_" + uuid.New().String()[:8]
	now := time.Now().UTC()

	// Staf membuat draft invoice
	inv, _ := svc.CreateInvoice(ctx, orgID, billing.CreateInvoiceInput{
		PeriodStart: now,
		PeriodEnd:   now.AddDate(0, 1, 0),
		DueDate:     now.AddDate(0, 0, 7),
		Items:       []billing.CreateInvoiceItemInput{{Description: "Item Draft", Qty: 1, UnitPrice: 1000000}},
	}, "staff_admin", "127.0.0.1", "test")

	// Klien melihat daftar tagihan: draft tidak boleh muncul
	invoices, total, err := svc.ClientListInvoices(ctx, orgID, 10, 0)
	if err != nil {
		t.Fatalf("failed client list invoices: %v", err)
	}
	if total != 0 || len(invoices) != 0 {
		t.Errorf("client should see 0 invoices while in draft, got total %d", total)
	}

	// Klien mengakses ID langsung draft invoice: harus 404
	_, err = svc.ClientGetInvoice(ctx, orgID, inv.ID)
	if !errors.Is(err, billing.ErrNotFound) {
		t.Errorf("expected ErrNotFound for client accessing draft, got: %v", err)
	}
}

// Test 9: Aturan Pembatalan (Void) Invoice
func TestVoidInvoice_Rules(t *testing.T) {
	gormDB, sqlDB := setupTestDB(t)
	defer sqlDB.Close()
	svc, _, _, _, _ := setupTestServices(t, gormDB)
	ctx := context.Background()

	orgID := "org_void_" + uuid.New().String()[:8]
	now := time.Now().UTC()

	// 1. Void invoice berstatus draft -> Sukses
	draftInv, _ := svc.CreateInvoice(ctx, orgID, billing.CreateInvoiceInput{
		PeriodStart: now,
		PeriodEnd:   now.AddDate(0, 1, 0),
		DueDate:     now.AddDate(0, 0, 7),
		Items:       []billing.CreateInvoiceItemInput{{Description: "Item", Qty: 1, UnitPrice: 1000000}},
	}, "staff_admin", "127.0.0.1", "test")

	voidedDraft, err := svc.VoidInvoice(ctx, draftInv.ID, "staff_admin", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("failed to void draft invoice: %v", err)
	}
	if voidedDraft.Status != billing.InvoiceStatusVoid {
		t.Errorf("expected void status, got %s", voidedDraft.Status)
	}

	// 2. Buat invoice baru, kirim (sent), upload bayar, dan konfirmasi (paid)
	paidInv, _ := svc.CreateInvoice(ctx, orgID, billing.CreateInvoiceInput{
		PeriodStart: now,
		PeriodEnd:   now.AddDate(0, 1, 0),
		DueDate:     now.AddDate(0, 0, 7),
		Items:       []billing.CreateInvoiceItemInput{{Description: "Item", Qty: 1, UnitPrice: 1000000}},
	}, "staff_admin", "127.0.0.1", "test")
	_, _ = svc.SendInvoice(ctx, paidInv.ID, "staff_admin", "127.0.0.1", "test")

	pngHeader := []byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A}
	pay, _ := svc.UploadPaymentProof(ctx, orgID, paidInv.ID, 1000000, bytes.NewReader(pngHeader), "p.png", "usr_1", "127.0.0.1", "test")
	_, _ = svc.ConfirmPayment(ctx, pay.ID, "Staff Reviewer", "staff_admin", "127.0.0.1", "test")

	// Percobaan void invoice yang sudah paid harus ditolak
	_, err = svc.VoidInvoice(ctx, paidInv.ID, "staff_admin", "127.0.0.1", "test")
	if !errors.Is(err, billing.ErrCannotVoidPaid) && !errors.Is(err, billing.ErrCannotVoidActive) {
		t.Fatalf("expected error rejecting void on paid invoice, got: %v", err)
	}
}

func TestComputeSubscriptionProgress(t *testing.T) {
	start := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	end := start.AddDate(0, 0, 30)

	cases := []struct {
		name     string
		now      time.Time
		status   string
		wantSegs int
		wantEff  string
	}{
		{"full", start, billing.SubscriptionStatusActive, 5, billing.SubscriptionStatusActive},
		{"three", start.AddDate(0, 0, 10), billing.SubscriptionStatusActive, 4, billing.SubscriptionStatusActive},
		{"one", start.AddDate(0, 0, 28), billing.SubscriptionStatusActive, 1, billing.SubscriptionStatusActive},
		{"expired", end.AddDate(0, 0, 1), billing.SubscriptionStatusActive, 0, billing.SubscriptionStatusExpired},
		{"pending", start, billing.SubscriptionStatusPending, 0, billing.SubscriptionStatusPending},
		{"none", start, "", 0, billing.SubscriptionStatusNone},
	}
	for _, tc := range cases {
		_, _, segs, eff := billing.ComputeSubscriptionProgress(start, end, tc.now, tc.status)
		if segs != tc.wantSegs || eff != tc.wantEff {
			t.Errorf("%s: got segs=%d eff=%s, want segs=%d eff=%s", tc.name, segs, eff, tc.wantSegs, tc.wantEff)
		}
	}
}

func TestApproveOrgSubscription_ActivatesPending(t *testing.T) {
	gormDB, sqlDB := setupTestDB(t)
	defer sqlDB.Close()
	svc, _, _, _, _ := setupTestServices(t, gormDB)
	ctx := context.Background()

	orgID := "org_appr_" + uuid.New().String()[:8]
	org := core.Organization{ID: orgID, Name: "Approve Org", Slug: orgID, Status: core.OrgStatusActive, ActiveSlotLimit: 1}
	if err := gormDB.Create(&org).Error; err != nil {
		t.Fatalf("create org: %v", err)
	}

	res, err := svc.SubscribeAndCheckout(ctx, orgID, billing.PlanCodeStarter, "a@example.com", "usr_1", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("subscribe: %v", err)
	}
	if res.Subscription.Status != billing.SubscriptionStatusPending {
		t.Fatalf("expected pending, got %s", res.Subscription.Status)
	}

	sub, err := svc.ApproveOrgSubscription(ctx, orgID, "Staff", "staff_admin", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("approve: %v", err)
	}
	if sub.Status != billing.SubscriptionStatusActive || !sub.CurrentPeriodEnd.After(time.Now().UTC()) {
		t.Errorf("expected active with future end, got %s %s", sub.Status, sub.CurrentPeriodEnd)
	}

	if _, err := svc.ApproveOrgSubscription(ctx, orgID, "Staff", "staff_admin", "127.0.0.1", "test"); err != nil {
		t.Errorf("second approve should be idempotent: %v", err)
	}

	if err := svc.RejectOrgSubscription(ctx, orgID, "  ", "Staff", "staff_admin", "127.0.0.1", "test"); !errors.Is(err, billing.ErrNoteRequired) {
		t.Errorf("expected ErrNoteRequired, got %v", err)
	}
}

func TestStaffListClientOverviewsPaginated(t *testing.T) {
	gormDB, sqlDB := setupTestDB(t)
	defer sqlDB.Close()
	svc, _, _, _, _ := setupTestServices(t, gormDB)
	ctx := context.Background()

	runPrefix := "PagOrg-" + uuid.NewString()[:8]

	// Create 3 orgs with membership so they appear as real client orgs, 2 active + 1 unsubscribed
	for i := 0; i < 3; i++ {
		orgID := "org_pag_" + uuid.NewString()[:8]
		userID := "usr_pag_" + uuid.NewString()[:8]
		if err := gormDB.Exec(`
			INSERT INTO core_orgs (id, name, slug, status, active_slot_limit)
			VALUES (?, ?, ?, 'active', 1)
		`, orgID, fmt.Sprintf("%s %d", runPrefix, i+1), orgID).Error; err != nil {
			t.Fatalf("insert org: %v", err)
		}
		if err := gormDB.Exec(`
			INSERT INTO core_users (id, email, name, password_hash)
			VALUES (?, ?, 'Owner', 'hash')
		`, userID, userID+"@example.com").Error; err != nil {
			t.Fatalf("insert user: %v", err)
		}
		if err := gormDB.Exec(`
			INSERT INTO core_memberships (id, user_id, org_id, role)
			VALUES (?, ?, ?, 'client_owner')
		`, "mem_"+uuid.NewString()[:8], userID, orgID).Error; err != nil {
			t.Fatalf("insert membership: %v", err)
		}
		if i < 2 {
			_, err := svc.SubscribeAndCheckout(ctx, orgID, billing.PlanCodeStarter, "a@example.com", userID, "127.0.0.1", "test")
			if err != nil {
				t.Fatalf("subscribe: %v", err)
			}
			_, err = svc.ApproveOrgSubscription(ctx, orgID, "Staff", "staff_admin", "127.0.0.1", "test")
			if err != nil {
				t.Fatalf("approve: %v", err)
			}
		}
	}

	page1, totalActive, err := svc.StaffListClientOverviewsPaginated(ctx, "active", runPrefix, 1, 1)
	if err != nil {
		t.Fatalf("paginated active page 1: %v", err)
	}
	if totalActive != 2 || len(page1) != 1 {
		t.Fatalf("expected totalActive=2 len=1, got total=%d len=%d", totalActive, len(page1))
	}
	page2, _, err := svc.StaffListClientOverviewsPaginated(ctx, "active", runPrefix, 2, 1)
	if err != nil || len(page2) != 1 || page2[0].OrgID == page1[0].OrgID {
		t.Fatalf("expected distinct page 2 client, got err=%v page2=%+v", err, page2)
	}
}

func TestStaffGetBillingAnalytics_RoleAndData(t *testing.T) {
	gormDB, sqlDB := setupTestDB(t)
	defer sqlDB.Close()
	svc, _, _, _, coreSvc := setupTestServices(t, gormDB)
	ctx := context.Background()

	// Seed paid invoice on an active client org so analytics has concrete data
	orgID := "org_ana_" + uuid.NewString()[:8]
	userID := "usr_ana_" + uuid.NewString()[:8]
	orgName := "Analytics Co " + uuid.NewString()[:6]
	if err := gormDB.Exec(`
		INSERT INTO core_orgs (id, name, slug, status, active_slot_limit)
		VALUES (?, ?, ?, 'active', 1)
	`, orgID, orgName, orgID).Error; err != nil {
		t.Fatalf("insert org: %v", err)
	}
	if err := gormDB.Exec(`
		INSERT INTO core_users (id, email, name, password_hash)
		VALUES (?, ?, 'Owner', 'hash')
	`, userID, userID+"@example.com").Error; err != nil {
		t.Fatalf("insert owner user: %v", err)
	}
	if err := gormDB.Exec(`
		INSERT INTO core_memberships (id, user_id, org_id, role)
		VALUES (?, ?, ?, 'client_owner')
	`, "mem_"+uuid.NewString()[:8], userID, orgID).Error; err != nil {
		t.Fatalf("insert membership: %v", err)
	}

	if _, err := svc.SubscribeAndCheckout(ctx, orgID, billing.PlanCodeGrowth, "owner@example.com", userID, "127.0.0.1", "test"); err != nil {
		t.Fatalf("subscribe: %v", err)
	}
	if _, err := svc.ApproveOrgSubscription(ctx, orgID, "Admin", "staff_admin", "127.0.0.1", "test"); err != nil {
		t.Fatalf("approve: %v", err)
	}

	// Create distinct staff_admin & staff_engineer accounts to verify RBAC enforcement
	adminEmail := "ana-admin-" + uuid.NewString()[:6] + "@example.com"
	engEmail := "ana-eng-" + uuid.NewString()[:6] + "@example.com"
	if _, err := coreSvc.CreateStaff(ctx, adminEmail, "Admin Test", "AdminPassword123!", core.StaffRoleAdmin); err != nil {
		t.Fatalf("create admin: %v", err)
	}
	if _, err := coreSvc.CreateStaff(ctx, engEmail, "Engineer Test", "EngineerPassword123!", core.StaffRoleEngineer); err != nil {
		t.Fatalf("create engineer: %v", err)
	}
	_, _, _, adminToken, err := coreSvc.Login(ctx, adminEmail, "AdminPassword123!", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("admin login: %v", err)
	}
	_, _, _, engToken, err := coreSvc.Login(ctx, engEmail, "EngineerPassword123!", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("engineer login: %v", err)
	}

	gin.SetMode(gin.TestMode)
	r := gin.New()
	v1 := r.Group("/api/v1")
	billing.New().RegisterRoutes(v1, gormDB)

	// 1. staff_engineer MUST receive 403 Forbidden
	engReq := httptest.NewRequest(http.MethodGet, "/api/v1/staff/billing/analytics", nil)
	engReq.Header.Set("Authorization", "Bearer "+engToken)
	engRec := httptest.NewRecorder()
	r.ServeHTTP(engRec, engReq)
	if engRec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 for staff_engineer, got %d body=%s", engRec.Code, engRec.Body.String())
	}

	// 2. staff_admin MUST receive 200 OK with 6-month trend and recent buyers
	adminReq := httptest.NewRequest(http.MethodGet, "/api/v1/staff/billing/analytics", nil)
	adminReq.Header.Set("Authorization", "Bearer "+adminToken)
	adminRec := httptest.NewRecorder()
	r.ServeHTTP(adminRec, adminReq)
	if adminRec.Code != http.StatusOK {
		t.Fatalf("expected 200 for staff_admin, got %d body=%s", adminRec.Code, adminRec.Body.String())
	}

	var envelope struct {
		Success bool                          `json:"success"`
		Data    billing.StaffBillingAnalytics `json:"data"`
	}
	if err := json.Unmarshal(adminRec.Body.Bytes(), &envelope); err != nil {
		t.Fatalf("decode response: %v", err)
	}
	if !envelope.Success {
		t.Fatalf("expected success=true")
	}
	if len(envelope.Data.MonthlyTrend) != 6 {
		t.Fatalf("expected 6 monthly trend buckets, got %d", len(envelope.Data.MonthlyTrend))
	}
	if envelope.Data.Summary.ActiveClients < 1 || envelope.Data.Summary.ActiveMRRIDR < billing.HypotheticalPriceGrowth || envelope.Data.Summary.Purchases30d < 1 {
		t.Fatalf("expected active_clients >= 1, active_mrr_idr >= %d, and purchases_30d >= 1, got %+v", billing.HypotheticalPriceGrowth, envelope.Data.Summary)
	}
	foundBuyer := false
	for _, b := range envelope.Data.RecentBuyers {
		if b.OrgID == orgID && b.OrgName == orgName && b.AmountIDR == billing.HypotheticalPriceGrowth {
			foundBuyer = true
			break
		}
	}
	if !foundBuyer {
		t.Fatalf("expected buyer %s in recent_buyers, got %+v", orgName, envelope.Data.RecentBuyers)
	}
}

func TestIssueMaintenanceQuoteInvoice_DoesNotMutateSubscription(t *testing.T) {
	gormDB, _ := setupTestDB(t)
	svc, repo, _, coreOrgs, _ := setupTestServices(t, gormDB)
	ctx := context.Background()

	orgID := "org_mt_bill_" + uuid.NewString()[:8]
	userID := "usr_mt_bill_" + uuid.NewString()[:8]
	now := time.Now().UTC()
	if err := gormDB.Exec(
		"INSERT INTO core_orgs (id, name, slug, status, active_slot_limit, created_at, updated_at) VALUES (?, 'Org MT Bill', ?, 'active', 1, ?, ?)",
		orgID, "org-mt-bill-"+uuid.NewString()[:6], now, now,
	).Error; err != nil {
		t.Fatalf("insert org: %v", err)
	}
	if err := gormDB.Exec(
		"INSERT INTO core_users (id, email, name, password_hash, staff_role, created_at, updated_at) VALUES (?, ?, 'Owner MT', 'hash', '', ?, ?)",
		userID, "own_mt_"+uuid.NewString()[:6]+"@example.com", now, now,
	).Error; err != nil {
		t.Fatalf("insert user: %v", err)
	}
	if err := gormDB.Exec(
		"INSERT INTO core_memberships (id, user_id, org_id, role, created_at, updated_at) VALUES (?, ?, ?, 'client_owner', ?, ?)",
		"mem_"+uuid.NewString()[:8], userID, orgID, now, now,
	).Error; err != nil {
		t.Fatalf("insert membership: %v", err)
	}

	// Assign an active engineering subscription and capture its period_end
	subBefore, err := svc.AssignSubscription(ctx, orgID, billing.AssignSubscriptionInput{
		PlanID: billing.PlanCodeStarter,
	}, "staff_test", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("AssignSubscription failed: %v", err)
	}
	_ = coreOrgs

	// Issue a maintenance quote invoice and mark it paid via UploadPaymentProof + ConfirmPayment
	res, err := svc.IssueMaintenanceQuoteInvoice(ctx, orgID, "own@example.com", userID, "127.0.0.1", "go-test", []core.MaintenanceInvoiceItem{
		{Description: "Biaya Setup & Deploy: App A", Qty: 1, UnitPrice: 1000000},
		{Description: "Maintenance Paket Dasar: App A (1 Bulan)", Qty: 1, UnitPrice: 1500000},
	})
	if err != nil {
		t.Fatalf("IssueMaintenanceQuoteInvoice failed: %v", err)
	}
	if res.TotalIDR != 2500000 || res.Status != billing.InvoiceStatusSent {
		t.Fatalf("unexpected maintenance invoice result: %+v", res)
	}

	inv, err := repo.ClientGetInvoice(ctx, orgID, res.InvoiceID)
	if err != nil {
		t.Fatalf("ClientGetInvoice failed: %v", err)
	}
	if inv.InvoiceKind != billing.InvoiceKindMaintenance {
		t.Fatalf("expected invoice_kind='maintenance', got %q", inv.InvoiceKind)
	}

	pngHeader := []byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D}
	pay, err := svc.UploadPaymentProof(ctx, orgID, inv.ID, inv.Total, bytes.NewReader(pngHeader), "proof.png", userID, "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("UploadPaymentProof failed: %v", err)
	}
	if _, err := svc.ConfirmPayment(ctx, pay.ID, "Staff Admin", "staff_test", "127.0.0.1", "go-test"); err != nil {
		t.Fatalf("ConfirmPayment failed: %v", err)
	}

	status, err := svc.GetInvoiceStatusForOrg(ctx, orgID, inv.ID)
	if err != nil || status != billing.InvoiceStatusPaid {
		t.Fatalf("expected paid invoice status, got %q (err=%v)", status, err)
	}

	subAfter, err := repo.GetSubscriptionByOrgID(ctx, orgID)
	if err != nil {
		t.Fatalf("GetSubscriptionByOrgID failed: %v", err)
	}
	if subAfter.CurrentPeriodEnd.Unix() != subBefore.CurrentPeriodEnd.Unix() {
		t.Fatalf("maintenance invoice payment mutated subscription period_end: before=%v after=%v", subBefore.CurrentPeriodEnd, subAfter.CurrentPeriodEnd)
	}
}

func TestStaffClientOverviews_IncludesActiveSlotLimit(t *testing.T) {
	gormDB, _ := setupTestDB(t)
	svc, _, _, _, _ := setupTestServices(t, gormDB)
	ctx := context.Background()

	orgID := "org_slot_ov_" + uuid.NewString()[:8]
	userID := "usr_slot_ov_" + uuid.NewString()[:8]
	now := time.Now().UTC()
	if err := gormDB.Exec(
		"INSERT INTO core_orgs (id, name, slug, status, active_slot_limit, created_at, updated_at) VALUES (?, 'Org Slot Overview', ?, 'active', 1, ?, ?)",
		orgID, "org-slot-ov-"+uuid.NewString()[:6], now, now,
	).Error; err != nil {
		t.Fatalf("insert org: %v", err)
	}
	if err := gormDB.Exec(
		"INSERT INTO core_users (id, email, name, password_hash, staff_role, created_at, updated_at) VALUES (?, ?, 'Owner Slot', 'hash', '', ?, ?)",
		userID, "own_slot_"+uuid.NewString()[:6]+"@example.com", now, now,
	).Error; err != nil {
		t.Fatalf("insert user: %v", err)
	}
	if err := gormDB.Exec(
		"INSERT INTO core_memberships (id, user_id, org_id, role, created_at, updated_at) VALUES (?, ?, ?, 'client_owner', ?, ?)",
		"mem_"+uuid.NewString()[:8], userID, orgID, now, now,
	).Error; err != nil {
		t.Fatalf("insert membership: %v", err)
	}

	if _, err := svc.AssignSubscription(ctx, orgID, billing.AssignSubscriptionInput{
		PlanID: billing.PlanCodeGrowth,
	}, "staff_test", "127.0.0.1", "go-test"); err != nil {
		t.Fatalf("AssignSubscription failed: %v", err)
	}

	overviews, err := svc.StaffListClientOverviews(ctx)
	if err != nil {
		t.Fatalf("StaffListClientOverviews failed: %v", err)
	}
	var matched *billing.StaffClientOverview
	for i := range overviews {
		if overviews[i].OrgID == orgID {
			matched = &overviews[i]
			break
		}
	}
	if matched == nil {
		t.Fatalf("expected org %s in StaffListClientOverviews", orgID)
	}
	if matched.ActiveSlotLimit != 2 {
		t.Fatalf("expected ActiveSlotLimit=2 from Growth plan/org, got %d", matched.ActiveSlotLimit)
	}

	paginated, total, err := svc.StaffListClientOverviewsPaginated(ctx, "active", "Org Slot Overview", 1, 20)
	if err != nil {
		t.Fatalf("StaffListClientOverviewsPaginated failed: %v", err)
	}
	if total < 1 || len(paginated) == 0 || paginated[0].ActiveSlotLimit != 2 {
		t.Fatalf("expected paginated ActiveSlotLimit=2, got total=%d items=%+v", total, paginated)
	}
}
