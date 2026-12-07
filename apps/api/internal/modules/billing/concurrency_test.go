package billing_test

import (
	"bytes"
	"context"
	"sync"
	"testing"
	"time"

	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/modules/billing"
	"github.com/google/uuid"
)

func TestConcurrentConfirmPaymentAndXenditWebhook_SinglePeriodExtension(t *testing.T) {
	gormDB, sqlDB := setupTestDB(t)
	defer sqlDB.Close()
	svc, _, _, _, _ := setupTestServices(t, gormDB)
	ctx := context.Background()

	orgID := "org_conc_" + uuid.New().String()[:8]
	org := core.Organization{
		ID:              orgID,
		Name:            "Concurrent Billing Org",
		Slug:            orgID,
		Status:          core.OrgStatusActive,
		ActiveSlotLimit: 1,
	}
	if err := gormDB.Create(&org).Error; err != nil {
		t.Fatalf("create org failed: %v", err)
	}

	now := time.Date(2026, time.January, 15, 0, 0, 0, 0, time.UTC)
	endInitial := time.Date(2026, time.February, 15, 0, 0, 0, 0, time.UTC)
	if _, err := svc.AssignSubscription(ctx, orgID, billing.AssignSubscriptionInput{
		PlanID:             billing.PlanCodeStarter,
		CurrentPeriodStart: &now,
		CurrentPeriodEnd:   &endInitial,
	}, "staff_admin", "127.0.0.1", "go-test"); err != nil {
		t.Fatalf("AssignSubscription failed: %v", err)
	}

	inv, err := svc.CreateInvoice(ctx, orgID, billing.CreateInvoiceInput{
		PeriodStart: now,
		PeriodEnd:   endInitial,
		DueDate:     time.Now().UTC().AddDate(0, 0, 7),
		Items: []billing.CreateInvoiceItemInput{
			{Description: "Starter Subscription", Qty: 1, UnitPrice: 7500000},
		},
	}, "staff_admin", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("CreateInvoice failed: %v", err)
	}
	inv, err = svc.SendInvoice(ctx, inv.ID, "staff_admin", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("SendInvoice failed: %v", err)
	}

	pngHeader := []byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52}
	payment, err := svc.UploadPaymentProof(ctx, orgID, inv.ID, 7500000, bytes.NewReader(pngHeader), "proof.png", "usr_client", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("UploadPaymentProof failed: %v", err)
	}

	eventID := "evt_conc_" + uuid.New().String()
	start := make(chan struct{})
	var wg sync.WaitGroup
	errs := make([]error, 4)

	wg.Add(4)
	go func() {
		defer wg.Done()
		<-start
		_, errs[0] = svc.ConfirmPayment(ctx, payment.ID, "Staff 1", "staff_1", "127.0.0.1", "go-test")
	}()
	go func() {
		defer wg.Done()
		<-start
		_, errs[1] = svc.ConfirmPayment(ctx, payment.ID, "Staff 2", "staff_2", "127.0.0.1", "go-test")
	}()
	go func() {
		defer wg.Done()
		<-start
		_, errs[2] = svc.HandleXenditWebhook(ctx, eventID, inv.Number, "", "PAID", 7500000, []byte(`{"status":"PAID"}`))
	}()
	go func() {
		defer wg.Done()
		<-start
		_, errs[3] = svc.HandleXenditWebhook(ctx, eventID, inv.Number, "", "PAID", 7500000, []byte(`{"status":"PAID"}`))
	}()

	close(start)
	wg.Wait()

	for i, e := range errs {
		if e != nil {
			t.Fatalf("worker %d returned unexpected error: %v", i, e)
		}
	}

	subAfter, err := svc.GetClientSubscription(ctx, orgID)
	if err != nil {
		t.Fatalf("GetClientSubscription failed: %v", err)
	}
	expectedNewEnd := time.Date(2026, time.March, 15, 0, 0, 0, 0, time.UTC)
	if !subAfter.CurrentPeriodEnd.Equal(expectedNewEnd) {
		t.Fatalf("expected exactly one month extension to %s, got %s", expectedNewEnd, subAfter.CurrentPeriodEnd)
	}
}
