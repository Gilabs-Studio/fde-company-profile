package billing_test

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"gilabs.id/portal/api/internal/modules/billing"
	"github.com/google/uuid"
)

func TestUpgrade_NonDestructiveAndProrated(t *testing.T) {
	gormDB, sqlDB := setupTestDB(t)
	defer sqlDB.Close()

	svc, repo, _, coreOrgs, _ := setupTestServices(t, gormDB)
	ctx := context.Background()

	uid := uuid.NewString()[:8]
	orgID := "org_upg_" + uid
	if err := gormDB.Exec(`
		INSERT INTO core_orgs (id, name, slug, status, active_slot_limit)
		VALUES (?, 'Upgrade Org', ?, 'active', 1)
	`, orgID, "upgrade-org-"+uid).Error; err != nil {
		t.Fatalf("failed to create test org: %v", err)
	}

	starter, err := repo.GetPlanByCode(ctx, billing.PlanCodeStarter)
	if err != nil {
		t.Fatalf("failed to fetch starter plan: %v", err)
	}
	growth, err := repo.GetPlanByCode(ctx, billing.PlanCodeGrowth)
	if err != nil {
		t.Fatalf("failed to fetch growth plan: %v", err)
	}

	// Langganan Starter aktif selama 30 hari, baru berjalan 15 hari (sisa 15 hari).
	periodStart := time.Now().UTC().Add(-15 * 24 * time.Hour)
	periodEnd := periodStart.Add(30 * 24 * time.Hour)
	_, err = svc.AssignSubscription(ctx, orgID, billing.AssignSubscriptionInput{
		PlanID:             starter.ID,
		CurrentPeriodStart: &periodStart,
		CurrentPeriodEnd:   &periodEnd,
	}, "staff_1", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("AssignSubscription failed: %v", err)
	}

	xndID := "xnd_upg_" + uid
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`{"id":"` + xndID + `","invoice_url":"https://checkout.xendit.co/web/` + xndID + `","status":"PENDING"}`))
	}))
	defer srv.Close()
	svc.SetXenditClient(billing.NewXenditClient("xnd_key", "cb_tok", srv.URL, "http://localhost:3000", ""))

	// 1. Upgrade ke Growth harus non-destruktif: plan aktif tetap Starter sampai dibayar.
	res, err := svc.SubscribeAndCheckout(ctx, orgID, billing.PlanCodeGrowth, "owner@example.com", "usr_1", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("SubscribeAndCheckout upgrade failed: %v", err)
	}
	if res.Action != "upgrade" {
		t.Fatalf("expected action 'upgrade', got %q", res.Action)
	}
	if res.Invoice == nil || res.Invoice.InvoiceKind != billing.InvoiceKindUpgrade {
		t.Fatalf("expected upgrade invoice, got %+v", res.Invoice)
	}
	if res.Proration == nil || res.Invoice.Total != res.Proration.AmountDueIDR {
		t.Fatalf("expected invoice total to match proration amount due: inv=%+v pr=%+v", res.Invoice, res.Proration)
	}
	// Selisih 15/30 hari dari (growth - starter)
	expectedDiff := (growth.PriceIDR - starter.PriceIDR) / 2
	if res.Invoice.Total <= 0 || res.Invoice.Total > expectedDiff+5000 || res.Invoice.Total < expectedDiff-5000 {
		t.Errorf("expected prorated total near %d, got %d", expectedDiff, res.Invoice.Total)
	}

	subBeforePay, err := svc.GetClientSubscription(ctx, orgID)
	if err != nil {
		t.Fatalf("GetClientSubscription failed: %v", err)
	}
	if subBeforePay.Status != billing.SubscriptionStatusActive || subBeforePay.PlanID != starter.ID {
		t.Errorf("active Starter subscription must NOT be overwritten before payment! got status=%s plan=%s", subBeforePay.Status, subBeforePay.PlanID)
	}
	if slots, _ := coreOrgs.GetActiveSlotLimit(ctx, orgID); slots != starter.ActiveSlots {
		t.Errorf("expected active slot limit %d before payment, got %d", starter.ActiveSlots, slots)
	}

	// 2. Jika invoice upgrade kedaluwarsa, langganan Starter tetap aktif dan tidak hilang.
	statusExp, err := svc.HandleXenditWebhook(ctx, "evt_upg_exp_"+uid, res.Invoice.Number, xndID, "EXPIRED", res.Invoice.Total, []byte(`{"status":"EXPIRED"}`))
	if err != nil || statusExp != "expired" {
		t.Fatalf("expected expired webhook status, got %s err=%v", statusExp, err)
	}
	subAfterExp, _ := svc.GetClientSubscription(ctx, orgID)
	if subAfterExp.Status != billing.SubscriptionStatusActive || subAfterExp.PlanID != starter.ID {
		t.Errorf("expected Starter still active after upgrade invoice expired, got status=%s plan=%s", subAfterExp.Status, subAfterExp.PlanID)
	}

	// 3. Upgrade ulang dan bayar via Xendit webhook -> pindah ke Growth dengan billing anchor tetap sama.
	res2, err := svc.SubscribeAndCheckout(ctx, orgID, billing.PlanCodeGrowth, "owner@example.com", "usr_1", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("second SubscribeAndCheckout upgrade failed: %v", err)
	}
	statusPaid, err := svc.HandleXenditWebhook(ctx, "evt_upg_paid_"+uid, res2.Invoice.Number, xndID, "PAID", res2.Invoice.Total, []byte(`{"status":"PAID"}`))
	if err != nil || statusPaid != "paid" {
		t.Fatalf("HandleXenditWebhook PAID failed: status=%s err=%v", statusPaid, err)
	}

	subAfterPay, err := svc.GetClientSubscription(ctx, orgID)
	if err != nil {
		t.Fatalf("GetClientSubscription after pay failed: %v", err)
	}
	if subAfterPay.Status != billing.SubscriptionStatusActive || subAfterPay.PlanID != growth.ID {
		t.Errorf("expected active Growth after upgrade payment, got status=%s plan=%s", subAfterPay.Status, subAfterPay.PlanID)
	}
	if subAfterPay.CurrentPeriodEnd.Sub(periodEnd).Abs() > time.Second {
		t.Errorf("expected billing anchor periodEnd preserved (%s), got %s", periodEnd, subAfterPay.CurrentPeriodEnd)
	}
	if slots, _ := coreOrgs.GetActiveSlotLimit(ctx, orgID); slots != growth.ActiveSlots {
		t.Errorf("expected active slot limit %d after upgrade payment, got %d", growth.ActiveSlots, slots)
	}
}

func TestDowngrade_ScheduledAtPeriodEnd(t *testing.T) {
	gormDB, sqlDB := setupTestDB(t)
	defer sqlDB.Close()

	svc, repo, _, coreOrgs, _ := setupTestServices(t, gormDB)
	ctx := context.Background()

	uid := uuid.NewString()[:8]
	orgID := "org_dng_" + uid
	if err := gormDB.Exec(`
		INSERT INTO core_orgs (id, name, slug, status, active_slot_limit)
		VALUES (?, 'Downgrade Org', ?, 'active', 2)
	`, orgID, "downgrade-org-"+uid).Error; err != nil {
		t.Fatalf("failed to create test org: %v", err)
	}

	starter, _ := repo.GetPlanByCode(ctx, billing.PlanCodeStarter)
	growth, _ := repo.GetPlanByCode(ctx, billing.PlanCodeGrowth)

	periodStart := time.Now().UTC().Add(-10 * 24 * time.Hour)
	periodEnd := periodStart.Add(30 * 24 * time.Hour)
	if _, err := svc.AssignSubscription(ctx, orgID, billing.AssignSubscriptionInput{
		PlanID:             growth.ID,
		CurrentPeriodStart: &periodStart,
		CurrentPeriodEnd:   &periodEnd,
	}, "staff_1", "127.0.0.1", "test"); err != nil {
		t.Fatalf("AssignSubscription failed: %v", err)
	}

	// 1. Downgrade ke Starter dijadwalkan di akhir periode tanpa invoice dan tanpa menurunkan slot sekarang.
	res, err := svc.SubscribeAndCheckout(ctx, orgID, billing.PlanCodeStarter, "owner@example.com", "usr_1", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("SubscribeAndCheckout downgrade failed: %v", err)
	}
	if res.Action != "downgrade_scheduled" {
		t.Fatalf("expected action 'downgrade_scheduled', got %q", res.Action)
	}
	if res.Invoice != nil {
		t.Errorf("expected no immediate invoice on scheduled downgrade, got %+v", res.Invoice)
	}
	if res.Subscription.PlanID != growth.ID || res.Subscription.Status != billing.SubscriptionStatusActive {
		t.Errorf("expected active Growth kept until period end, got status=%s plan=%s", res.Subscription.Status, res.Subscription.PlanID)
	}
	if res.Subscription.ScheduledPlanID == nil || *res.Subscription.ScheduledPlanID != starter.ID {
		t.Errorf("expected scheduled_plan_id=%s, got %v", starter.ID, res.Subscription.ScheduledPlanID)
	}
	if slots, _ := coreOrgs.GetActiveSlotLimit(ctx, orgID); slots != growth.ActiveSlots {
		t.Errorf("expected slot limit %d preserved until period end, got %d", growth.ActiveSlots, slots)
	}

	// 2. Pembatalan jadwal mengosongkan scheduled_plan_id
	cleared, err := svc.ClearScheduledSubscriptionChange(ctx, orgID, "usr_1", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("ClearScheduledSubscriptionChange failed: %v", err)
	}
	if cleared.ScheduledPlanID != nil || cleared.CancelAtPeriodEnd {
		t.Errorf("expected scheduled change cleared, got %+v", cleared)
	}

	// 3. Jadwalkan ulang lalu simulasikan periode berakhir -> beralih ke Starter (past_due) & terbit invoice baru
	if _, err := svc.SubscribeAndCheckout(ctx, orgID, billing.PlanCodeStarter, "owner@example.com", "usr_1", "127.0.0.1", "test"); err != nil {
		t.Fatalf("re-schedule downgrade failed: %v", err)
	}
	pastEnd := time.Now().UTC().Add(-1 * time.Hour)
	if err := gormDB.Exec(`UPDATE bill_subscriptions SET current_period_end = ? WHERE org_id = ?`, pastEnd, orgID).Error; err != nil {
		t.Fatalf("failed to update period_end: %v", err)
	}

	subAfterEnd, err := svc.GetClientSubscription(ctx, orgID)
	if err != nil {
		t.Fatalf("GetClientSubscription after period end failed: %v", err)
	}
	if subAfterEnd.PlanID != starter.ID || subAfterEnd.Status != billing.SubscriptionStatusPastDue {
		t.Errorf("expected Starter past_due after period end, got plan=%s status=%s", subAfterEnd.PlanID, subAfterEnd.Status)
	}
	if subAfterEnd.ScheduledPlanID != nil {
		t.Errorf("expected scheduled_plan_id cleared after transition, got %v", subAfterEnd.ScheduledPlanID)
	}
	if slots, _ := coreOrgs.GetActiveSlotLimit(ctx, orgID); slots != starter.ActiveSlots {
		t.Errorf("expected active slot limit %d after downgrade took effect, got %d", starter.ActiveSlots, slots)
	}

	invs, _, err := svc.ClientListInvoices(ctx, orgID, 20, 0)
	if err != nil || len(invs) != 1 || invs[0].Total != starter.PriceIDR {
		t.Errorf("expected 1 renewal invoice for Starter (%d), got %+v (err=%v)", starter.PriceIDR, invs, err)
	}
}

func TestCancelAtPeriodEnd(t *testing.T) {
	gormDB, sqlDB := setupTestDB(t)
	defer sqlDB.Close()

	svc, repo, _, _, _ := setupTestServices(t, gormDB)
	ctx := context.Background()

	uid := uuid.NewString()[:8]
	orgID := "org_can_" + uid
	if err := gormDB.Exec(`
		INSERT INTO core_orgs (id, name, slug, status, active_slot_limit)
		VALUES (?, 'Cancel Org', ?, 'active', 1)
	`, orgID, "cancel-org-"+uid).Error; err != nil {
		t.Fatalf("failed to create test org: %v", err)
	}

	starter, _ := repo.GetPlanByCode(ctx, billing.PlanCodeStarter)
	start := time.Now().UTC().Add(-5 * 24 * time.Hour)
	end := start.Add(30 * 24 * time.Hour)
	if _, err := svc.AssignSubscription(ctx, orgID, billing.AssignSubscriptionInput{
		PlanID:             starter.ID,
		CurrentPeriodStart: &start,
		CurrentPeriodEnd:   &end,
	}, "staff_1", "127.0.0.1", "test"); err != nil {
		t.Fatalf("AssignSubscription failed: %v", err)
	}

	sub, err := svc.ScheduleCancelSubscription(ctx, orgID, "usr_1", "127.0.0.1", "test")
	if err != nil {
		t.Fatalf("ScheduleCancelSubscription failed: %v", err)
	}
	if sub.Status != billing.SubscriptionStatusActive || !sub.CancelAtPeriodEnd {
		t.Errorf("expected active with cancel_at_period_end=true, got status=%s cancel=%v", sub.Status, sub.CancelAtPeriodEnd)
	}

	// Setelah periode berakhir -> status menjadi cancelled tanpa invoice baru
	pastEnd := time.Now().UTC().Add(-1 * time.Hour)
	if err := gormDB.Exec(`UPDATE bill_subscriptions SET current_period_end = ? WHERE org_id = ?`, pastEnd, orgID).Error; err != nil {
		t.Fatalf("failed to update period_end: %v", err)
	}

	subAfter, err := svc.GetClientSubscription(ctx, orgID)
	if err != nil {
		t.Fatalf("GetClientSubscription after cancel period end failed: %v", err)
	}
	if subAfter.Status != billing.SubscriptionStatusCancelled || subAfter.CancelAtPeriodEnd {
		t.Errorf("expected cancelled with cancel_at_period_end=false, got status=%s cancel=%v", subAfter.Status, subAfter.CancelAtPeriodEnd)
	}

	invs, _, _ := svc.ClientListInvoices(ctx, orgID, 20, 0)
	if len(invs) != 0 {
		t.Errorf("expected 0 invoices after cancel at period end, got %d", len(invs))
	}
}
