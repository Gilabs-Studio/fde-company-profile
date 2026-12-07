package billing

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"strings"
	"sync"
	"time"

	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/platform/cache"
	"gilabs.id/portal/api/internal/platform/config"
	"gilabs.id/portal/api/internal/platform/resilience"
	"gilabs.id/portal/api/internal/platform/storage"
	"github.com/google/uuid"
	"golang.org/x/sync/singleflight"
	"gorm.io/gorm"
)

const maxBillingAmountIDR int64 = 1_000_000_000_000

var (
	ErrNoteRequired      = errors.New("REVIEW_NOTE_REQUIRED")
	ErrCannotVoidPaid    = errors.New("CANNOT_VOID_PAID_INVOICE")
	ErrCannotVoidActive  = errors.New("CANNOT_VOID_WITH_CONFIRMED_PAYMENT")
	ErrInvoiceNotDraft      = errors.New("INVOICE_NOT_DRAFT")
	ErrInvoiceNotSent       = errors.New("INVOICE_NOT_SENT")
	ErrInvoiceExpired       = errors.New("INVOICE_EXPIRED")
	ErrSubscriptionEmpty    = errors.New("SUBSCRIPTION_NOT_FOUND")
	ErrInvalidAmount        = errors.New("INVALID_PAYMENT_AMOUNT")
	ErrSamePlan             = errors.New("SAME_PLAN")
	ErrNoActiveSubscription = errors.New("NO_ACTIVE_SUBSCRIPTION")
)

type Service struct {
	repo            *Repository
	storage         storage.Storage
	coreOrgs        *core.OrgsService
	coreNumbering   *core.NumberingService
	coreAudit       *core.AuditRecorder
	coreRepo        *core.Repository
	notifier        *core.Notifier
	xendit          *XenditClient
	plansCache      *cache.TTLCache[[]Plan]
	syncGroup       singleflight.Group
	syncCooldownMu  sync.Mutex
	syncCooldown    map[string]time.Time
	syncCooldownDur time.Duration
}

func clonePlansSlice(src []Plan) []Plan {
	if src == nil {
		return nil
	}
	out := make([]Plan, len(src))
	copy(out, src)
	return out
}

func NewService(
	repo *Repository,
	store storage.Storage,
	coreOrgs *core.OrgsService,
	coreNumbering *core.NumberingService,
	coreAudit *core.AuditRecorder,
	coreRepo *core.Repository,
	notifier *core.Notifier,
) *Service {
	plansTTL := 60 * time.Second
	syncCooldown := 15 * time.Second
	if cfg := config.Current(); cfg != nil {
		if cfg.CatalogCacheTTLSec > 0 {
			plansTTL = time.Duration(cfg.CatalogCacheTTLSec) * time.Second
		}
		if cfg.XenditSyncCooldownSec > 0 {
			syncCooldown = time.Duration(cfg.XenditSyncCooldownSec) * time.Second
		}
	}

	return &Service{
		repo:          repo,
		storage:       store,
		coreOrgs:      coreOrgs,
		coreNumbering: coreNumbering,
		coreAudit:     coreAudit,
		coreRepo:      coreRepo,
		notifier:      notifier,
		xendit:        NewXenditClientFromEnv(),
		plansCache: cache.NewTTLCache(cache.Options[[]Plan]{
			TTL:         plansTTL,
			MaxEntries:  8,
			LoadTimeout: 10 * time.Second,
			Clone:       clonePlansSlice,
		}),
		syncCooldown:    make(map[string]time.Time),
		syncCooldownDur: syncCooldown,
	}
}

// SetXenditClient overrides the Xendit client (used in unit/integration tests).
func (s *Service) SetXenditClient(client *XenditClient) {
	s.xendit = client
}

// VerifyXenditWebhook validates the incoming callback token in constant time.
func (s *Service) VerifyXenditWebhook(token string) bool {
	if s.xendit == nil {
		return false
	}
	return s.xendit.VerifyWebhook(token)
}

// AddCalendarMonth menghitung penambahan tepat satu bulan kalender dengan aman,
// menjaga tanggal akhir bulan seperti 31 Januari -> 28/29 Februari dan 29 Februari -> 29 Maret.
func AddCalendarMonth(base time.Time) time.Time {
	year, month, day := base.Date()
	loc := base.Location()

	targetYear := year
	targetMonth := month + 1
	if targetMonth > 12 {
		targetYear++
		targetMonth = 1
	}

	// Menghitung jumlah hari pada bulan target (tanggal 0 dari bulan berikutnya)
	daysInTargetMonth := time.Date(targetYear, targetMonth+1, 0, 0, 0, 0, 0, loc).Day()

	clampedDay := day
	if clampedDay > daysInTargetMonth {
		clampedDay = daysInTargetMonth
	}

	return time.Date(
		targetYear,
		targetMonth,
		clampedDay,
		base.Hour(),
		base.Minute(),
		base.Second(),
		base.Nanosecond(),
		loc,
	)
}

// --- Plans ---

func (s *Service) ListPlans(ctx context.Context, onlyActive bool) ([]Plan, error) {
	key := "all"
	if onlyActive {
		key = "active"
	}
	if s.plansCache != nil {
		return s.plansCache.GetOrLoad(ctx, key, func(loadCtx context.Context) ([]Plan, error) {
			return s.repo.ListPlans(loadCtx, onlyActive)
		})
	}
	return s.repo.ListPlans(ctx, onlyActive)
}

// GetInvoiceStatusesBatch returns invoice statuses keyed by invoice ID in one query.
func (s *Service) GetInvoiceStatusesBatch(ctx context.Context, invoiceIDs []string) (map[string]string, error) {
	return s.repo.GetInvoiceStatusesByIDs(ctx, invoiceIDs)
}

func (s *Service) clearOrgSyncCooldown(orgID string) {
	if s == nil || orgID == "" {
		return
	}
	s.syncCooldownMu.Lock()
	delete(s.syncCooldown, orgID)
	s.syncCooldownMu.Unlock()
}

func (s *Service) UpdatePlan(ctx context.Context, id string, input UpdatePlanInput, staffID, ip, ua string) (*Plan, error) {
	plan, err := s.repo.GetPlanByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if input.Name != nil {
		plan.Name = strings.TrimSpace(*input.Name)
	}
	if input.PriceIDR != nil {
		plan.PriceIDR = *input.PriceIDR
	}
	if input.ActiveSlots != nil {
		plan.ActiveSlots = *input.ActiveSlots
	}
	if input.Description != nil {
		plan.Description = strings.TrimSpace(*input.Description)
	}
	if input.IsActive != nil {
		plan.IsActive = *input.IsActive
	}
	plan.UpdatedAt = time.Now().UTC()

	if err := s.repo.UpdatePlan(ctx, plan); err != nil {
		return nil, err
	}
	if s.plansCache != nil {
		s.plansCache.Clear()
	}

	details, _ := json.Marshal(map[string]interface{}{
		"plan_code":    plan.Code,
		"price_idr":    plan.PriceIDR,
		"active_slots": plan.ActiveSlots,
	})
	_ = s.coreAudit.Log(ctx, nil, nil, &staffID, "BILLING_PLAN_UPDATE", "plan", plan.ID, details, ip, ua)

	return plan, nil
}

// --- Subscriptions ---

func (s *Service) GetClientSubscription(ctx context.Context, orgID string) (*Subscription, error) {
	s.SyncPendingXenditInvoices(ctx, orgID)
	_ = s.ApplyScheduledSubscriptionTransitions(ctx, orgID, time.Now().UTC())
	return s.repo.GetSubscriptionByOrgID(ctx, orgID)
}

func (s *Service) StaffGetSubscription(ctx context.Context, orgID string) (*Subscription, error) {
	return s.repo.GetSubscriptionByOrgID(ctx, orgID)
}

func (s *Service) AssignSubscription(
	ctx context.Context,
	orgID string,
	input AssignSubscriptionInput,
	staffID, ip, ua string,
) (*Subscription, error) {
	plan, err := s.repo.GetPlanByID(ctx, input.PlanID)
	if err != nil {
		// Coba cari berdasarkan kode jika ID tidak cocok
		plan, err = s.repo.GetPlanByCode(ctx, input.PlanID)
		if err != nil {
			return nil, fmt.Errorf("plan not found: %w", err)
		}
	}

	slots := plan.ActiveSlots
	if input.ActiveSlots != nil && *input.ActiveSlots > 0 {
		slots = *input.ActiveSlots
	}

	now := time.Now().UTC()
	start := now
	if input.CurrentPeriodStart != nil {
		start = *input.CurrentPeriodStart
	}

	end := AddCalendarMonth(start)
	if input.CurrentPeriodEnd != nil {
		end = *input.CurrentPeriodEnd
	}

	var savedSub Subscription

	err = s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// 1. Kunci dan atur active_slot_limit di core_orgs
		if err := s.coreOrgs.SetActiveSlotLimit(ctx, tx, orgID, slots); err != nil {
			return fmt.Errorf("updating active slot limit: %w", err)
		}

		existing, _ := s.repo.GetSubscriptionByOrgID(ctx, orgID)
		subID := ""
		if existing != nil {
			subID = existing.ID
		} else {
			uid, _ := uuid.NewV7()
			subID = uid.String()
		}

		sub := Subscription{
			ID:                 subID,
			OrgID:              orgID,
			PlanID:             plan.ID,
			ScheduledPlanID:    nil,
			CancelAtPeriodEnd:  false,
			GracePeriodEnd:     nil,
			Status:             SubscriptionStatusActive,
			CurrentPeriodStart: start,
			CurrentPeriodEnd:   end,
			CreatedAt:          now,
			UpdatedAt:          now,
		}

		if err := s.repo.UpsertSubscription(ctx, tx, &sub); err != nil {
			return fmt.Errorf("saving subscription: %w", err)
		}

		details, _ := json.Marshal(map[string]interface{}{
			"plan_id":      plan.ID,
			"plan_code":    plan.Code,
			"active_slots": slots,
			"period_start": start,
			"period_end":   end,
		})
		_ = s.coreAudit.Log(ctx, tx, &orgID, &staffID, "BILLING_SUBSCRIPTION_ASSIGN", "subscription", sub.ID, details, ip, ua)

		savedSub = sub
		savedSub.Plan = plan
		return nil
	})

	if err != nil {
		return nil, err
	}

	return &savedSub, nil
}

// invoiceDurationSeconds menghitung durasi tautan Xendit dalam detik agar selaras dengan due_date.
func invoiceDurationSeconds(now, dueDate time.Time) int {
	secs := int(dueDate.Sub(now).Seconds())
	if secs < 60 {
		return 60
	}
	const maxXenditDuration = 31536000
	if secs > maxXenditDuration {
		return maxXenditDuration
	}
	return secs
}

// --- Invoices ---

func (s *Service) ClientListInvoices(ctx context.Context, orgID string, limit, offset int) ([]Invoice, int64, error) {
	s.SyncPendingXenditInvoices(ctx, orgID)
	now := time.Now().UTC()
	_ = s.ApplyScheduledSubscriptionTransitions(ctx, orgID, now)
	_, _ = s.repo.ExpireOverdueInvoices(ctx, orgID, now)
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	return s.repo.ClientListInvoices(ctx, orgID, limit, offset)
}

func (s *Service) ClientGetInvoice(ctx context.Context, orgID, invoiceID string) (*Invoice, error) {
	s.SyncPendingXenditInvoices(ctx, orgID)
	_, _ = s.repo.ExpireOverdueInvoices(ctx, orgID, time.Now().UTC())
	return s.repo.ClientGetInvoice(ctx, orgID, invoiceID)
}

func (s *Service) StaffListInvoices(ctx context.Context, orgID string, limit, offset int) ([]Invoice, int64, error) {
	_, _ = s.repo.ExpireOverdueInvoices(ctx, orgID, time.Now().UTC())
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	return s.repo.StaffListInvoices(ctx, orgID, limit, offset)
}

func (s *Service) StaffGetInvoice(ctx context.Context, invoiceID string) (*Invoice, error) {
	_, _ = s.repo.ExpireOverdueInvoices(ctx, "", time.Now().UTC())
	return s.repo.StaffGetInvoice(ctx, invoiceID)
}

func (s *Service) CreateInvoice(
	ctx context.Context,
	orgID string,
	input CreateInvoiceInput,
	staffID, ip, ua string,
) (*Invoice, error) {
	if len(input.Items) == 0 {
		return nil, errors.New("invoice must have at least one line item")
	}

	now := time.Now().UTC()
	var total int64 = 0
	items := make([]InvoiceItem, len(input.Items))

	for i, it := range input.Items {
		if it.Qty < 1 {
			return nil, errors.New("item qty must be at least 1")
		}
		if it.UnitPrice < 0 || it.UnitPrice > maxBillingAmountIDR {
			return nil, ErrInvalidAmount
		}

		amount, ok := resilience.CheckedMulInt64(int64(it.Qty), it.UnitPrice)
		if !ok || amount > maxBillingAmountIDR {
			return nil, ErrInvalidAmount
		}
		nextTotal, ok := resilience.CheckedAddInt64(total, amount)
		if !ok || nextTotal > maxBillingAmountIDR {
			return nil, ErrInvalidAmount
		}
		total = nextTotal

		itemID, _ := uuid.NewV7()
		items[i] = InvoiceItem{
			ID:          itemID.String(),
			Description: strings.TrimSpace(it.Description),
			Qty:         it.Qty,
			UnitPrice:   it.UnitPrice,
			Amount:      amount,
			CreatedAt:   now,
			UpdatedAt:   now,
		}
	}

	invID, _ := uuid.NewV7()
	var inv Invoice

	err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// Dapatkan nomor urut invoice dari core.NumberingService
		seq, err := s.coreNumbering.Next(ctx, tx, "INV", orgID)
		if err != nil {
			return fmt.Errorf("generating invoice number: %w", err)
		}
		invoiceNumber := fmt.Sprintf("INV-%d-%04d", now.Year(), seq)

		invoiceKind := InvoiceKindSubscription
		if input.InvoiceKind == InvoiceKindMaintenance {
			invoiceKind = InvoiceKindMaintenance
		}

		inv = Invoice{
			ID:          invID.String(),
			OrgID:       orgID,
			Number:      invoiceNumber,
			InvoiceKind: invoiceKind,
			PeriodStart: input.PeriodStart,
			PeriodEnd:   input.PeriodEnd,
			Total:       total,
			Status:      InvoiceStatusDraft,
			DueDate:     input.DueDate,
			CreatedAt:   now,
			UpdatedAt:   now,
		}

		if err := s.repo.CreateInvoiceWithItems(ctx, tx, &inv, items); err != nil {
			return fmt.Errorf("creating invoice: %w", err)
		}

		details, _ := json.Marshal(map[string]interface{}{
			"number":       invoiceNumber,
			"total":        total,
			"items_count":  len(items),
			"period_start": input.PeriodStart,
			"period_end":   input.PeriodEnd,
		})
		_ = s.coreAudit.Log(ctx, tx, &orgID, &staffID, "BILLING_INVOICE_CREATE", "invoice", inv.ID, details, ip, ua)

		inv.Items = items
		return nil
	})

	if err != nil {
		return nil, err
	}

	return &inv, nil
}

func (s *Service) UpdateInvoice(
	ctx context.Context,
	invoiceID string,
	input UpdateInvoiceInput,
	staffID, ip, ua string,
) (*Invoice, error) {
	now := time.Now().UTC()
	var newItems *[]InvoiceItem
	var computedTotal int64
	if input.Items != nil {
		parsedItems := make([]InvoiceItem, len(*input.Items))
		for i, it := range *input.Items {
			if it.Qty < 1 || it.UnitPrice < 0 || it.UnitPrice > maxBillingAmountIDR {
				return nil, ErrInvalidAmount
			}
			amount, ok := resilience.CheckedMulInt64(int64(it.Qty), it.UnitPrice)
			if !ok || amount > maxBillingAmountIDR {
				return nil, ErrInvalidAmount
			}
			nextTotal, ok := resilience.CheckedAddInt64(computedTotal, amount)
			if !ok || nextTotal > maxBillingAmountIDR {
				return nil, ErrInvalidAmount
			}
			computedTotal = nextTotal
			itemID, _ := uuid.NewV7()
			parsedItems[i] = InvoiceItem{
				ID:          itemID.String(),
				InvoiceID:   invoiceID,
				Description: strings.TrimSpace(it.Description),
				Qty:         it.Qty,
				UnitPrice:   it.UnitPrice,
				Amount:      amount,
				CreatedAt:   now,
				UpdatedAt:   now,
			}
		}
		newItems = &parsedItems
	}

	var inv *Invoice
	err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var lErr error
		inv, lErr = s.repo.StaffGetInvoiceForUpdate(ctx, tx, invoiceID)
		if lErr != nil {
			return lErr
		}
		if inv.Status != InvoiceStatusDraft {
			return ErrInvoiceNotDraft
		}

		if input.PeriodStart != nil {
			inv.PeriodStart = *input.PeriodStart
		}
		if input.PeriodEnd != nil {
			inv.PeriodEnd = *input.PeriodEnd
		}
		if input.DueDate != nil {
			inv.DueDate = *input.DueDate
		}
		if newItems != nil {
			inv.Total = computedTotal
		}
		inv.UpdatedAt = now

		if err := s.repo.UpdateInvoiceWithItems(ctx, tx, inv, newItems); err != nil {
			return err
		}

		details, _ := json.Marshal(map[string]interface{}{
			"invoice_id": inv.ID,
			"total":      inv.Total,
		})
		_ = s.coreAudit.Log(ctx, tx, &inv.OrgID, &staffID, "BILLING_INVOICE_UPDATE", "invoice", inv.ID, details, ip, ua)
		return nil
	})
	if err != nil {
		return nil, err
	}

	return inv, nil
}

func (s *Service) SendInvoice(ctx context.Context, invoiceID, staffID, ip, ua string) (*Invoice, error) {
	now := time.Now().UTC()
	var inv *Invoice
	err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var lErr error
		inv, lErr = s.repo.StaffGetInvoiceForUpdate(ctx, tx, invoiceID)
		if lErr != nil {
			return lErr
		}
		if inv.Status != InvoiceStatusDraft {
			return ErrInvoiceNotDraft
		}

		if err := s.repo.UpdateInvoiceStatus(ctx, tx, invoiceID, InvoiceStatusSent, &now, nil); err != nil {
			return err
		}

		details, _ := json.Marshal(map[string]interface{}{
			"number": inv.Number,
			"total":  inv.Total,
		})
		_ = s.coreAudit.Log(ctx, tx, &inv.OrgID, &staffID, "BILLING_INVOICE_SEND", "invoice", inv.ID, details, ip, ua)
		return nil
	})
	if err != nil {
		return nil, err
	}

	inv.Status = InvoiceStatusSent
	inv.IssuedAt = &now

	// Kirim email notifikasi eksklusif ke seluruh client_owner organisasi
	periodStr := fmt.Sprintf("%s s/d %s", inv.PeriodStart.Format("02 Jan 2006"), inv.PeriodEnd.Format("02 Jan 2006"))
	if s.notifier != nil && s.coreRepo != nil {
		members, err := s.coreRepo.ListMembers(ctx, inv.OrgID)
		if err == nil {
			for _, m := range members {
				if m.Role == core.RoleClientOwner && m.User != nil {
					s.notifier.SendInvoiceCreated(ctx, m.User.Email, m.User.Name, inv.Number, inv.Total, periodStr)
				}
			}
		}
	}

	core.DefaultEventHub().PublishOrgAndStaff(inv.OrgID, "billing.updated", map[string]any{
		"org_id":     inv.OrgID,
		"invoice_id": inv.ID,
		"status":     inv.Status,
	})
	core.EmitNotificationToOrgMembers(ctx, s.repo.DB(), inv.OrgID, staffID, core.EmitNotificationInput{
		OrgID:       inv.OrgID,
		Category:    core.NotifCategoryBilling,
		GroupKey:    "billing:inv:" + inv.ID,
		Title:       "Tagihan baru diterbitkan: " + inv.Number,
		BodyPreview: fmt.Sprintf("Total tagihan %s untuk periode %s", core.FormatRupiahID(inv.Total), periodStr),
		TargetURL:   "/billing",
		ActorName:   "Tim Keuangan GiLabs",
		SkipEmail:   true,
	})

	return inv, nil
}

func (s *Service) VoidInvoice(ctx context.Context, invoiceID, staffID, ip, ua string) (*Invoice, error) {
	var inv *Invoice
	err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var lErr error
		inv, lErr = s.repo.StaffGetInvoiceForUpdate(ctx, tx, invoiceID)
		if lErr != nil {
			return lErr
		}

		if inv.Status == InvoiceStatusPaid || inv.Status == InvoiceStatusVoid {
			return ErrCannotVoidPaid
		}
		for _, p := range inv.Payments {
			if p.Status == PaymentStatusConfirmed {
				return ErrCannotVoidActive
			}
		}

		if err := s.repo.UpdateInvoiceStatus(ctx, tx, invoiceID, InvoiceStatusVoid, nil, nil); err != nil {
			return err
		}

		details, _ := json.Marshal(map[string]interface{}{
			"number":          inv.Number,
			"previous_status": inv.Status,
		})
		_ = s.coreAudit.Log(ctx, tx, &inv.OrgID, &staffID, "BILLING_INVOICE_VOID", "invoice", inv.ID, details, ip, ua)
		return nil
	})
	if err != nil {
		return nil, err
	}

	inv.Status = InvoiceStatusVoid
	core.DefaultEventHub().PublishOrgAndStaff(inv.OrgID, "billing.updated", map[string]any{
		"org_id":     inv.OrgID,
		"invoice_id": inv.ID,
		"status":     inv.Status,
	})
	return inv, nil
}

// --- Payments ---

func (s *Service) UploadPaymentProof(
	ctx context.Context,
	orgID, invoiceID string,
	amount int64,
	r io.Reader,
	originalFilename string,
	userID, ip, ua string,
) (*Payment, error) {
	if amount <= 0 || amount > maxBillingAmountIDR {
		return nil, ErrInvalidAmount
	}

	inv, err := s.repo.ClientGetInvoice(ctx, orgID, invoiceID)
	if err != nil {
		return nil, err
	}

	if inv.Status == InvoiceStatusExpired {
		return nil, ErrInvoiceExpired
	}
	if inv.Status != InvoiceStatusSent {
		return nil, ErrInvoiceNotSent
	}
	if inv.DueDate.Before(time.Now().UTC()) {
		_, _ = s.repo.ExpireOverdueInvoices(ctx, orgID, time.Now().UTC())
		return nil, ErrInvoiceExpired
	}

	// Generate safe random proof key in storage
	payID, _ := uuid.NewV7()
	ext := ".png"
	if strings.HasSuffix(strings.ToLower(originalFilename), ".jpg") || strings.HasSuffix(strings.ToLower(originalFilename), ".jpeg") {
		ext = ".jpg"
	} else if strings.HasSuffix(strings.ToLower(originalFilename), ".pdf") {
		ext = ".pdf"
	}
	proofKey := fmt.Sprintf("proofs/%s/%s%s", orgID, payID.String(), ext)

	// Save to storage (verifies magic bytes & 5MB limit)
	_, err = s.storage.Save(ctx, proofKey, r)
	if err != nil {
		return nil, err
	}

	now := time.Now().UTC()
	payment := Payment{
		ID:        payID.String(),
		InvoiceID: invoiceID,
		OrgID:     orgID,
		Amount:    amount,
		PaidDate:  now,
		ProofKey:  proofKey,
		Status:    PaymentStatusPending,
		CreatedAt: now,
		UpdatedAt: now,
	}

	if err := s.repo.CreatePayment(ctx, &payment); err != nil {
		_ = s.storage.Delete(ctx, proofKey)
		return nil, err
	}

	details, _ := json.Marshal(map[string]interface{}{
		"invoice_id": invoiceID,
		"amount":     amount,
		"proof_key":  proofKey,
	})
	_ = s.coreAudit.Log(ctx, nil, &orgID, &userID, "BILLING_PAYMENT_UPLOAD", "payment", payment.ID, details, ip, ua)

	if inv.InvoiceKind != InvoiceKindMaintenance {
		if sub, sErr := s.repo.GetSubscriptionByOrgID(ctx, orgID); sErr == nil && sub != nil && sub.Status == SubscriptionStatusPending {
			if confirmed, cErr := s.ConfirmPayment(ctx, payment.ID, "Auto Confirmation", userID, ip, ua); cErr == nil && confirmed != nil {
				return confirmed, nil
			}
		}
	}

	core.DefaultEventHub().PublishOrgAndStaff(orgID, "billing.updated", map[string]any{
		"org_id":     orgID,
		"invoice_id": invoiceID,
		"payment_id": payment.ID,
		"status":     payment.Status,
	})
	core.EmitNotificationToStaff(ctx, s.repo.DB(), orgID, userID, true, core.EmitNotificationInput{
		OrgID:       orgID,
		Category:    core.NotifCategoryBilling,
		GroupKey:    "billing:pay:" + payment.ID,
		Title:       "Bukti pembayaran baru diunggah",
		BodyPreview: fmt.Sprintf("Tagihan %s sebesar %s menunggu konfirmasi.", inv.Number, core.FormatRupiahID(amount)),
		TargetURL:   "/clients/" + orgID,
		ActorName:   "Klien",
	})

	return &payment, nil
}

func (s *Service) GetPaymentProof(ctx context.Context, orgID, paymentID string, isStaff bool) (io.ReadCloser, string, error) {
	var payment *Payment
	var err error

	if isStaff {
		payment, err = s.repo.GetPaymentByID(ctx, paymentID)
	} else {
		payment, err = s.repo.ClientGetPayment(ctx, orgID, paymentID)
	}

	if err != nil {
		return nil, "", ErrNotFound
	}

	return s.storage.Open(ctx, payment.ProofKey)
}

func (s *Service) StaffListPayments(ctx context.Context, status string, limit, offset int) ([]Payment, int64, error) {
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	return s.repo.StaffListPayments(ctx, status, limit, offset)
}

func (s *Service) ConfirmPayment(
	ctx context.Context,
	paymentID string,
	reviewerSnapshot string,
	staffID, ip, ua string,
) (*Payment, error) {
	var (
		payment          *Payment
		inv              *Invoice
		alreadyConfirmed bool
	)
	err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var err error
		payment, err = s.repo.GetPaymentByIDForUpdate(ctx, tx, paymentID)
		if err != nil {
			return err
		}

		// Idempotency: if already confirmed, return without extending period again.
		if payment.Status == PaymentStatusConfirmed {
			alreadyConfirmed = true
			return nil
		}

		inv, err = s.repo.StaffGetInvoiceForUpdate(ctx, tx, payment.InvoiceID)
		if err != nil {
			return err
		}
		wasAlreadyPaid := inv.Status == InvoiceStatusPaid

		now := time.Now().UTC()

		// 1. Update payment status to confirmed
		payment.Status = PaymentStatusConfirmed
		payment.ReviewedBy = reviewerSnapshot
		payment.ReviewedAt = &now
		payment.UpdatedAt = now

		if err := s.repo.UpdatePayment(ctx, tx, payment); err != nil {
			return err
		}

		// 2. Update invoice status to paid (idempotent if already paid)
		if !wasAlreadyPaid {
			if err := s.repo.UpdateInvoiceStatus(ctx, tx, inv.ID, InvoiceStatusPaid, nil, &now); err != nil {
				return err
			}
		}

		// 3. Apply paid invoice to subscription (only for engineering billing, not maintenance)
		if inv.InvoiceKind != InvoiceKindMaintenance && !wasAlreadyPaid {
			if err := s.applyPaidInvoiceToSubscriptionTx(ctx, tx, inv, now); err != nil {
				return err
			}
		}

		details, _ := json.Marshal(map[string]interface{}{
			"invoice_id": payment.InvoiceID,
			"amount":     payment.Amount,
		})
		_ = s.coreAudit.Log(ctx, tx, &payment.OrgID, &staffID, "BILLING_PAYMENT_CONFIRM", "payment", payment.ID, details, ip, ua)

		return nil
	})
	if err != nil {
		return nil, err
	}

	if !alreadyConfirmed && inv != nil {
		core.DefaultEventHub().PublishOrgAndStaff(payment.OrgID, "billing.updated", map[string]any{
			"org_id":     payment.OrgID,
			"invoice_id": inv.ID,
			"payment_id": payment.ID,
			"status":     payment.Status,
		})
		s.notifyOrgOwnersPaymentReviewed(ctx, payment.OrgID, inv.Number, true, "")
		core.EmitNotificationToOrgMembers(ctx, s.repo.DB(), payment.OrgID, staffID, core.EmitNotificationInput{
			OrgID:       payment.OrgID,
			Category:    core.NotifCategoryBilling,
			GroupKey:    "billing:inv:" + inv.ID,
			Title:       "Pembayaran dikonfirmasi: " + inv.Number,
			BodyPreview: "Pembayaran telah diverifikasi dan periode langganan diperpanjang.",
			TargetURL:   "/billing",
			ActorName:   reviewerSnapshot,
			SkipEmail:   true,
		})
	}

	return payment, nil
}

func (s *Service) notifyOrgOwnersPaymentReviewed(ctx context.Context, orgID, invoiceNumber string, confirmed bool, note string) {
	if s.notifier == nil || s.coreRepo == nil || strings.TrimSpace(invoiceNumber) == "" {
		return
	}
	members, err := s.coreRepo.ListMembers(ctx, orgID)
	if err != nil {
		return
	}
	for _, m := range members {
		if m.Role == core.RoleClientOwner && m.User != nil {
			s.notifier.SendPaymentReviewed(ctx, m.User.Email, m.User.Name, invoiceNumber, confirmed, note)
		}
	}
}

func (s *Service) RejectPayment(
	ctx context.Context,
	paymentID string,
	note string,
	reviewerSnapshot string,
	staffID, ip, ua string,
) (*Payment, error) {
	note = strings.TrimSpace(note)
	if note == "" {
		return nil, ErrNoteRequired
	}

	var payment *Payment
	err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var err error
		payment, err = s.repo.GetPaymentByIDForUpdate(ctx, tx, paymentID)
		if err != nil {
			return err
		}
		if payment.Status == PaymentStatusConfirmed {
			return ErrInvalidStatus
		}

		now := time.Now().UTC()
		payment.Status = PaymentStatusRejected
		payment.ReviewNote = note
		payment.ReviewedBy = reviewerSnapshot
		payment.ReviewedAt = &now
		payment.UpdatedAt = now

		if err := s.repo.UpdatePayment(ctx, tx, payment); err != nil {
			return err
		}

		details, _ := json.Marshal(map[string]interface{}{
			"invoice_id":  payment.InvoiceID,
			"review_note": note,
		})
		_ = s.coreAudit.Log(ctx, tx, &payment.OrgID, &staffID, "BILLING_PAYMENT_REJECT", "payment", payment.ID, details, ip, ua)
		return nil
	})
	if err != nil {
		return nil, err
	}

	var invNumber string
	if inv, invErr := s.repo.StaffGetInvoice(ctx, payment.InvoiceID); invErr == nil && inv != nil {
		invNumber = inv.Number
	}
	title := "Pembayaran ditolak"
	if invNumber != "" {
		title = "Pembayaran ditolak: " + invNumber
	}
	core.DefaultEventHub().PublishOrgAndStaff(payment.OrgID, "billing.updated", map[string]any{
		"org_id":     payment.OrgID,
		"invoice_id": payment.InvoiceID,
		"payment_id": payment.ID,
		"status":     payment.Status,
	})
	s.notifyOrgOwnersPaymentReviewed(ctx, payment.OrgID, invNumber, false, note)
	core.EmitNotificationToOrgMembers(ctx, s.repo.DB(), payment.OrgID, staffID, core.EmitNotificationInput{
		OrgID:       payment.OrgID,
		Category:    core.NotifCategoryBilling,
		GroupKey:    "billing:inv:" + payment.InvoiceID,
		Title:       title,
		BodyPreview: "Alasan: " + note,
		TargetURL:   "/billing",
		ActorName:   reviewerSnapshot,
		SkipEmail:   true,
	})

	return payment, nil
}

// ComputeUpgradeProration menghitung rincian prorata upgrade paket secara integer Rupiah (tanpa float).
func ComputeUpgradeProration(oldPriceIDR, newPriceIDR int64, periodStart, periodEnd, now time.Time) ProrationBreakdown {
	totalSec := int64(periodEnd.Sub(periodStart).Seconds())
	if totalSec <= 0 {
		totalSec = 30 * 86400
	}
	remSec := int64(periodEnd.Sub(now).Seconds())
	if remSec < 0 {
		remSec = 0
	}
	if remSec > totalSec {
		remSec = totalSec
	}

	unusedCredit := (oldPriceIDR * remSec) / totalSec
	remainingCost := (newPriceIDR * remSec) / totalSec
	amountDue := remainingCost - unusedCredit
	if amountDue < 0 {
		amountDue = 0
	}

	totalDays := int((totalSec + 86399) / 86400)
	if totalDays < 1 {
		totalDays = 1
	}
	remDays := int((remSec + 86399) / 86400)
	if remDays < 0 {
		remDays = 0
	}
	if remDays > totalDays {
		remDays = totalDays
	}

	return ProrationBreakdown{
		OldPlanPriceIDR:  oldPriceIDR,
		NewPlanPriceIDR:  newPriceIDR,
		UnusedCreditIDR:  unusedCredit,
		RemainingCostIDR: remainingCost,
		AmountDueIDR:     amountDue,
		RemainingDays:    remDays,
		TotalDays:        totalDays,
	}
}

func (s *Service) applyPaidInvoiceToSubscriptionTx(ctx context.Context, tx *gorm.DB, inv *Invoice, now time.Time) error {
	sub, err := s.repo.GetSubscriptionByOrgIDForUpdate(ctx, tx, inv.OrgID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return nil
		}
		return err
	}
	if sub == nil {
		return nil
	}

	if inv.TargetPlanID != nil && *inv.TargetPlanID != "" {
		sub.PlanID = *inv.TargetPlanID
		sub.Plan = nil
	}

	if inv.InvoiceKind == InvoiceKindUpgrade {
		// Upgrade instan: pertahankan billing anchor (CurrentPeriodStart/End) kecuali periode sudah berakhir.
		if !sub.CurrentPeriodEnd.After(now) {
			sub.CurrentPeriodStart = now
			sub.CurrentPeriodEnd = AddCalendarMonth(now)
		}
	} else {
		if sub.Status == SubscriptionStatusPending ||
			sub.Status == SubscriptionStatusPastDue ||
			sub.Status == SubscriptionStatusCancelled {
			sub.CurrentPeriodStart = now
			sub.CurrentPeriodEnd = AddCalendarMonth(now)
		} else {
			baseDate := sub.CurrentPeriodEnd
			if baseDate.Before(inv.PeriodStart) {
				baseDate = inv.PeriodStart
			}
			sub.CurrentPeriodEnd = AddCalendarMonth(baseDate)
		}
	}

	sub.ScheduledPlanID = nil
	sub.ScheduledPlan = nil
	sub.CancelAtPeriodEnd = false
	sub.GracePeriodEnd = nil
	sub.Status = SubscriptionStatusActive
	sub.UpdatedAt = now

	var targetPlan *Plan
	if p, pErr := s.repo.GetPlanByID(ctx, sub.PlanID); pErr == nil && p != nil {
		targetPlan = p
		sub.Plan = p
	}

	if err := s.repo.UpsertSubscription(ctx, tx, sub); err != nil {
		return err
	}

	if targetPlan != nil && targetPlan.ActiveSlots > 0 {
		_ = s.coreOrgs.SetActiveSlotLimit(ctx, tx, inv.OrgID, targetPlan.ActiveSlots)
	}
	return nil
}

// ApplyScheduledSubscriptionTransitions memproses pembatalan atau downgrade terjadwal ketika periode berjalan berakhir.
func (s *Service) ApplyScheduledSubscriptionTransitions(ctx context.Context, orgID string, now time.Time) error {
	if orgID == "" {
		return nil
	}

	return s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		sub, err := s.repo.GetSubscriptionByOrgIDForUpdate(ctx, tx, orgID)
		if err != nil {
			if errors.Is(err, ErrNotFound) {
				return nil
			}
			return err
		}

		if sub.Status != SubscriptionStatusActive || sub.CurrentPeriodEnd.After(now) {
			return nil
		}

		if sub.CancelAtPeriodEnd {
			sub.Status = SubscriptionStatusCancelled
			sub.CancelAtPeriodEnd = false
			sub.ScheduledPlanID = nil
			sub.ScheduledPlan = nil
			sub.UpdatedAt = now
			if err := s.repo.UpsertSubscription(ctx, tx, sub); err != nil {
				return err
			}
			details, _ := json.Marshal(map[string]any{
				"subscription_id": sub.ID,
				"plan_id":         sub.PlanID,
			})
			_ = s.coreAudit.Log(ctx, tx, &orgID, nil, "BILLING_SUBSCRIPTION_CANCELLED_AT_PERIOD_END", "subscription", sub.ID, details, "", "system")
			return nil
		}

		if sub.ScheduledPlanID != nil && *sub.ScheduledPlanID != "" {
			scheduledPlan, pErr := s.repo.GetPlanByID(ctx, *sub.ScheduledPlanID)
			if pErr != nil || scheduledPlan == nil {
				return pErr
			}

			graceEnd := now.AddDate(0, 0, 3)
			newPeriodEnd := AddCalendarMonth(now)
			sub.PlanID = scheduledPlan.ID
			sub.Plan = scheduledPlan
			sub.ScheduledPlanID = nil
			sub.ScheduledPlan = nil
			sub.CancelAtPeriodEnd = false
			sub.Status = SubscriptionStatusPastDue
			sub.CurrentPeriodStart = now
			sub.CurrentPeriodEnd = newPeriodEnd
			sub.GracePeriodEnd = &graceEnd
			sub.UpdatedAt = now

			if err := s.repo.UpsertSubscription(ctx, tx, sub); err != nil {
				return err
			}
			if scheduledPlan.ActiveSlots > 0 {
				_ = s.coreOrgs.SetActiveSlotLimit(ctx, tx, orgID, scheduledPlan.ActiveSlots)
			}

			seq, err := s.coreNumbering.Next(ctx, tx, "INV", orgID)
			if err != nil {
				return fmt.Errorf("generating downgrade renewal invoice number: %w", err)
			}
			invNumber := fmt.Sprintf("INV-%d-%04d", now.Year(), seq)
			invUID, _ := uuid.NewV7()
			itemUID, _ := uuid.NewV7()
			targetID := scheduledPlan.ID
			items := []InvoiceItem{
				{
					ID:          itemUID.String(),
					InvoiceID:   invUID.String(),
					Description: fmt.Sprintf("Perpanjangan Paket %s (Downgrade Terjadwal)", scheduledPlan.Name),
					Qty:         1,
					UnitPrice:   scheduledPlan.PriceIDR,
					Amount:      scheduledPlan.PriceIDR,
					CreatedAt:   now,
					UpdatedAt:   now,
				},
			}
			inv := Invoice{
				ID:           invUID.String(),
				OrgID:        orgID,
				Number:       invNumber,
				InvoiceKind:  InvoiceKindSubscription,
				TargetPlanID: &targetID,
				PeriodStart:  now,
				PeriodEnd:    newPeriodEnd,
				Total:        scheduledPlan.PriceIDR,
				Status:       InvoiceStatusSent,
				DueDate:      graceEnd,
				IssuedAt:     &now,
				CreatedAt:    now,
				UpdatedAt:    now,
			}
			if err := s.repo.CreateInvoiceWithItems(ctx, tx, &inv, items); err != nil {
				return fmt.Errorf("creating downgrade renewal invoice: %w", err)
			}

			details, _ := json.Marshal(map[string]any{
				"subscription_id": sub.ID,
				"new_plan_id":     scheduledPlan.ID,
				"new_plan_code":   scheduledPlan.Code,
				"invoice_id":      inv.ID,
			})
			_ = s.coreAudit.Log(ctx, tx, &orgID, nil, "BILLING_SUBSCRIPTION_DOWNGRADE_APPLIED", "subscription", sub.ID, details, "", "system")
		}

		return nil
	})
}

// SubscribeAndCheckout creates or updates a client organization's subscription and issues a sent invoice,
// returning a hosted Xendit checkout URL when Xendit is configured.
// For active subscriptions:
// - Upgrade (higher price): non-destructive; keeps active plan until prorated invoice is paid.
// - Downgrade (lower/equal price): schedules change at end of current period without interrupting current plan.
func (s *Service) SubscribeAndCheckout(
	ctx context.Context,
	orgID, planCode, payerEmail, userID, ip, ua string,
) (*SubscribeCheckoutResult, error) {
	code := strings.ToLower(strings.TrimSpace(planCode))
	plan, err := s.repo.GetPlanByCode(ctx, code)
	if err != nil {
		plan, err = s.repo.GetPlanByID(ctx, strings.TrimSpace(planCode))
		if err != nil {
			return nil, ErrNotFound
		}
	}
	if !plan.IsActive {
		return nil, ErrNotFound
	}

	now := time.Now().UTC()
	_ = s.ApplyScheduledSubscriptionTransitions(ctx, orgID, now)

	var (
		action        string
		savedSub      *Subscription
		savedInv      *Invoice
		proration     *ProrationBreakdown
		resultMessage string
		dueDate       = now.AddDate(0, 0, 3)
	)

	err = s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		existing, exErr := s.repo.GetSubscriptionByOrgIDForUpdate(ctx, tx, orgID)
		if exErr != nil && !errors.Is(exErr, ErrNotFound) {
			return exErr
		}

		// Branch 1: Langganan sedang aktif dan belum melewati akhir periode.
		if existing != nil && existing.Status == SubscriptionStatusActive && existing.CurrentPeriodEnd.After(now) {
			currentPlan := existing.Plan
			if currentPlan == nil {
				var pErr error
				currentPlan, pErr = s.repo.GetPlanByID(ctx, existing.PlanID)
				if pErr != nil {
					return pErr
				}
			}

			// 1a. Memilih paket yang sama -> batalkan jadwal perubahan jika ada, atau kembalikan ErrSamePlan.
			if plan.ID == existing.PlanID {
				if existing.ScheduledPlanID != nil || existing.CancelAtPeriodEnd {
					existing.ScheduledPlanID = nil
					existing.ScheduledPlan = nil
					existing.CancelAtPeriodEnd = false
					existing.UpdatedAt = now
					if err := s.repo.UpsertSubscription(ctx, tx, existing); err != nil {
						return fmt.Errorf("clearing scheduled change: %w", err)
					}
					existing.Plan = currentPlan
					savedSub = existing
					action = "kept_current"
					resultMessage = "Perubahan paket terjadwal dibatalkan. Paket Anda saat ini tetap aktif."
					details, _ := json.Marshal(map[string]any{"plan_code": plan.Code})
					_ = s.coreAudit.Log(ctx, tx, &orgID, &userID, "BILLING_SUBSCRIPTION_SCHEDULE_CLEARED", "subscription", existing.ID, details, ip, ua)
					return nil
				}
				return ErrSamePlan
			}

			// 1b. Upgrade (harga paket baru lebih tinggi): Non-destruktif, buat tagihan prorata instan.
			if plan.PriceIDR > currentPlan.PriceIDR {
				pr := ComputeUpgradeProration(currentPlan.PriceIDR, plan.PriceIDR, existing.CurrentPeriodStart, existing.CurrentPeriodEnd, now)
				upgradeDue := now.AddDate(0, 0, 3)
				if upgradeDue.After(existing.CurrentPeriodEnd) {
					upgradeDue = existing.CurrentPeriodEnd
					minDue := now.Add(time.Hour)
					if upgradeDue.Before(minDue) {
						upgradeDue = minDue
					}
				}
				dueDate = upgradeDue

				seq, err := s.coreNumbering.Next(ctx, tx, "INV", orgID)
				if err != nil {
					return fmt.Errorf("generating upgrade invoice number: %w", err)
				}
				invNumber := fmt.Sprintf("INV-%d-%04d", now.Year(), seq)
				invUID, _ := uuid.NewV7()
				itemUID, _ := uuid.NewV7()
				targetID := plan.ID

				items := []InvoiceItem{
					{
						ID:          itemUID.String(),
						InvoiceID:   invUID.String(),
						Description: fmt.Sprintf("Upgrade Prorata %s → %s (%d/%d hari tersisa, kredit sisa %s)", currentPlan.Name, plan.Name, pr.RemainingDays, pr.TotalDays, core.FormatRupiahID(pr.UnusedCreditIDR)),
						Qty:         1,
						UnitPrice:   pr.AmountDueIDR,
						Amount:      pr.AmountDueIDR,
						CreatedAt:   now,
						UpdatedAt:   now,
					},
				}

				inv := Invoice{
					ID:           invUID.String(),
					OrgID:        orgID,
					Number:       invNumber,
					InvoiceKind:  InvoiceKindUpgrade,
					TargetPlanID: &targetID,
					PeriodStart:  now,
					PeriodEnd:    existing.CurrentPeriodEnd,
					Total:        pr.AmountDueIDR,
					Status:       InvoiceStatusSent,
					DueDate:      dueDate,
					IssuedAt:     &now,
					CreatedAt:    now,
					UpdatedAt:    now,
				}
				if err := s.repo.CreateInvoiceWithItems(ctx, tx, &inv, items); err != nil {
					return fmt.Errorf("creating upgrade invoice: %w", err)
				}
				inv.Items = items

				existing.Plan = currentPlan
				savedSub = existing
				savedInv = &inv
				proration = &pr
				action = "upgrade"
				resultMessage = fmt.Sprintf("Tagihan upgrade prorata ke paket %s dibuat. Paket %s tetap aktif hingga pembayaran dikonfirmasi.", plan.Name, currentPlan.Name)

				details, _ := json.Marshal(map[string]any{
					"from_plan":  currentPlan.Code,
					"to_plan":    plan.Code,
					"invoice_id": inv.ID,
					"amount_due": pr.AmountDueIDR,
				})
				_ = s.coreAudit.Log(ctx, tx, &orgID, &userID, "BILLING_SUBSCRIPTION_UPGRADE_INVOICE", "subscription", existing.ID, details, ip, ua)
				return nil
			}

			// 1c. Downgrade (harga paket baru lebih rendah atau sama): Jadwalkan di akhir periode.
			targetID := plan.ID
			existing.ScheduledPlanID = &targetID
			existing.ScheduledPlan = plan
			existing.CancelAtPeriodEnd = false
			existing.UpdatedAt = now
			if err := s.repo.UpsertSubscription(ctx, tx, existing); err != nil {
				return fmt.Errorf("scheduling downgrade: %w", err)
			}
			existing.Plan = currentPlan
			savedSub = existing
			action = "downgrade_scheduled"
			resultMessage = fmt.Sprintf("Downgrade ke paket %s dijadwalkan untuk %s. Paket %s tetap aktif hingga akhir periode.", plan.Name, existing.CurrentPeriodEnd.Format("02 Jan 2006"), currentPlan.Name)

			details, _ := json.Marshal(map[string]any{
				"from_plan":    currentPlan.Code,
				"to_plan":      plan.Code,
				"effective_at": existing.CurrentPeriodEnd,
			})
			_ = s.coreAudit.Log(ctx, tx, &orgID, &userID, "BILLING_SUBSCRIPTION_DOWNGRADE_SCHEDULED", "subscription", existing.ID, details, ip, ua)
			return nil
		}

		// Branch 2: Belum berlangganan / pending / past_due / cancelled / expired -> checkout baru.
		periodEnd := AddCalendarMonth(now)
		subID := ""
		if existing != nil {
			subID = existing.ID
		} else {
			uid, _ := uuid.NewV7()
			subID = uid.String()
		}

		sub := Subscription{
			ID:                 subID,
			OrgID:              orgID,
			PlanID:             plan.ID,
			ScheduledPlanID:    nil,
			CancelAtPeriodEnd:  false,
			GracePeriodEnd:     nil,
			Status:             SubscriptionStatusPending,
			CurrentPeriodStart: now,
			CurrentPeriodEnd:   periodEnd,
			CreatedAt:          now,
			UpdatedAt:          now,
		}
		if err := s.repo.UpsertSubscription(ctx, tx, &sub); err != nil {
			return fmt.Errorf("upserting subscription: %w", err)
		}
		sub.Plan = plan

		seq, err := s.coreNumbering.Next(ctx, tx, "INV", orgID)
		if err != nil {
			return fmt.Errorf("generating invoice number: %w", err)
		}
		invNumber := fmt.Sprintf("INV-%d-%04d", now.Year(), seq)
		invUID, _ := uuid.NewV7()
		itemUID, _ := uuid.NewV7()
		targetID := plan.ID

		items := []InvoiceItem{
			{
				ID:          itemUID.String(),
				InvoiceID:   invUID.String(),
				Description: fmt.Sprintf("Langganan GiLabs Paket %s (1 Bulan)", plan.Name),
				Qty:         1,
				UnitPrice:   plan.PriceIDR,
				Amount:      plan.PriceIDR,
				CreatedAt:   now,
				UpdatedAt:   now,
			},
		}

		inv := Invoice{
			ID:           invUID.String(),
			OrgID:        orgID,
			Number:       invNumber,
			InvoiceKind:  InvoiceKindSubscription,
			TargetPlanID: &targetID,
			PeriodStart:  now,
			PeriodEnd:    periodEnd,
			Total:        plan.PriceIDR,
			Status:       InvoiceStatusSent,
			DueDate:      dueDate,
			IssuedAt:     &now,
			CreatedAt:    now,
			UpdatedAt:    now,
		}
		if err := s.repo.CreateInvoiceWithItems(ctx, tx, &inv, items); err != nil {
			return fmt.Errorf("creating checkout invoice: %w", err)
		}
		inv.Items = items

		savedSub = &sub
		savedInv = &inv
		action = "new"

		details, _ := json.Marshal(map[string]any{
			"plan_code":  plan.Code,
			"invoice_id": inv.ID,
			"amount":     plan.PriceIDR,
		})
		_ = s.coreAudit.Log(ctx, tx, &orgID, &userID, "BILLING_SUBSCRIPTION_CHECKOUT", "subscription", sub.ID, details, ip, ua)
		return nil
	})
	if err != nil {
		return nil, err
	}

	result := &SubscribeCheckoutResult{
		Action:           action,
		Subscription:     savedSub,
		Invoice:          savedInv,
		Proration:        proration,
		Message:          resultMessage,
		XenditConfigured: s.xendit != nil && s.xendit.IsConfigured(),
	}

	if savedInv != nil && savedInv.Total > 0 && result.XenditConfigured {
		xenditRes, xErr := s.xendit.CreateInvoice(ctx, XenditCreateInvoiceParams{
			ExternalID:      savedInv.Number,
			Amount:          savedInv.Total,
			Description:     fmt.Sprintf("Langganan GiLabs Paket %s (%s)", plan.Name, savedInv.Number),
			PayerEmail:      payerEmail,
			InvoiceID:       savedInv.ID,
			OrgID:           orgID,
			InvoiceDuration: invoiceDurationSeconds(now, dueDate),
		})
		if xErr == nil {
			_ = s.repo.UpdateInvoiceXenditFields(ctx, savedInv.ID, xenditRes.ID, xenditRes.InvoiceURL)
			savedInv.XenditInvoiceID = &xenditRes.ID
			savedInv.XenditInvoiceURL = &xenditRes.InvoiceURL
			result.PaymentURL = xenditRes.InvoiceURL
		}
	}
	s.clearOrgSyncCooldown(orgID)

	return result, nil
}

// ScheduleCancelSubscription menjadwalkan pembatalan langganan aktif di akhir periode berjalan.
func (s *Service) ScheduleCancelSubscription(ctx context.Context, orgID, userID, ip, ua string) (*Subscription, error) {
	now := time.Now().UTC()
	var updated *Subscription
	err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		sub, err := s.repo.GetSubscriptionByOrgIDForUpdate(ctx, tx, orgID)
		if err != nil {
			return err
		}
		if sub.Status != SubscriptionStatusActive || !sub.CurrentPeriodEnd.After(now) {
			return ErrNoActiveSubscription
		}
		sub.CancelAtPeriodEnd = true
		sub.ScheduledPlanID = nil
		sub.ScheduledPlan = nil
		sub.UpdatedAt = now
		if err := s.repo.UpsertSubscription(ctx, tx, sub); err != nil {
			return err
		}
		details, _ := json.Marshal(map[string]any{
			"subscription_id": sub.ID,
			"effective_at":    sub.CurrentPeriodEnd,
		})
		_ = s.coreAudit.Log(ctx, tx, &orgID, &userID, "BILLING_SUBSCRIPTION_CANCEL_SCHEDULED", "subscription", sub.ID, details, ip, ua)
		updated = sub
		return nil
	})
	if err != nil {
		return nil, err
	}
	return updated, nil
}

// ClearScheduledSubscriptionChange membatalkan jadwal downgrade atau pembatalan di akhir periode.
func (s *Service) ClearScheduledSubscriptionChange(ctx context.Context, orgID, userID, ip, ua string) (*Subscription, error) {
	now := time.Now().UTC()
	var updated *Subscription
	err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		sub, err := s.repo.GetSubscriptionByOrgIDForUpdate(ctx, tx, orgID)
		if err != nil {
			return err
		}
		sub.ScheduledPlanID = nil
		sub.ScheduledPlan = nil
		sub.CancelAtPeriodEnd = false
		sub.UpdatedAt = now
		if err := s.repo.UpsertSubscription(ctx, tx, sub); err != nil {
			return err
		}
		details, _ := json.Marshal(map[string]any{"subscription_id": sub.ID})
		_ = s.coreAudit.Log(ctx, tx, &orgID, &userID, "BILLING_SUBSCRIPTION_SCHEDULE_CLEARED", "subscription", sub.ID, details, ip, ua)
		updated = sub
		return nil
	})
	if err != nil {
		return nil, err
	}
	return updated, nil
}

// CreateXenditPaymentLink creates or reuses a hosted Xendit checkout invoice URL for a sent invoice.
func (s *Service) CreateXenditPaymentLink(
	ctx context.Context,
	orgID, invoiceID, payerEmail, userID, ip, ua string,
) (string, string, error) {
	inv, err := s.repo.ClientGetInvoice(ctx, orgID, invoiceID)
	if err != nil {
		return "", "", err
	}
	if inv.Status == InvoiceStatusExpired {
		return "", "", ErrInvoiceExpired
	}
	if inv.Status != InvoiceStatusSent {
		return "", "", ErrInvoiceNotSent
	}
	now := time.Now().UTC()
	if inv.DueDate.Before(now) {
		_, _ = s.repo.ExpireOverdueInvoices(ctx, orgID, now)
		return "", "", ErrInvoiceExpired
	}
	if inv.XenditInvoiceURL != nil && *inv.XenditInvoiceURL != "" {
		id := ""
		if inv.XenditInvoiceID != nil {
			id = *inv.XenditInvoiceID
		}
		if id != "" && s.xendit != nil && s.xendit.IsConfigured() {
			if xRes, rawBytes, xErr := s.xendit.GetInvoice(ctx, id); xErr == nil && xRes != nil {
				if strings.EqualFold(xRes.Status, "PAID") || strings.EqualFold(xRes.Status, "SETTLED") {
					amount := inv.Total
					if xRes.Amount > 0 {
						amount = xRes.Amount
					}
					_, _ = s.HandleXenditWebhook(ctx, "sync_"+id, inv.Number, id, xRes.Status, amount, rawBytes)
					return "", "", ErrInvoiceNotSent
				}
				if strings.EqualFold(xRes.Status, "EXPIRED") {
					_, _ = s.HandleXenditWebhook(ctx, "sync_expired_"+id, inv.Number, id, xRes.Status, inv.Total, rawBytes)
					return "", "", ErrInvoiceExpired
				}
			}
		}
		return id, *inv.XenditInvoiceURL, nil
	}
	if s.xendit == nil || !s.xendit.IsConfigured() {
		return "", "", ErrXenditNotConfigured
	}

	res, err := s.xendit.CreateInvoice(ctx, XenditCreateInvoiceParams{
		ExternalID:      inv.Number,
		Amount:          inv.Total,
		Description:     fmt.Sprintf("Tagihan GiLabs %s", inv.Number),
		PayerEmail:      payerEmail,
		InvoiceID:       inv.ID,
		OrgID:           orgID,
		InvoiceDuration: invoiceDurationSeconds(now, inv.DueDate),
	})
	if err != nil {
		return "", "", err
	}

	if err := s.repo.UpdateInvoiceXenditFields(ctx, inv.ID, res.ID, res.InvoiceURL); err != nil {
		return "", "", err
	}
	s.clearOrgSyncCooldown(orgID)

	details, _ := json.Marshal(map[string]any{
		"invoice_id":        inv.ID,
		"xendit_invoice_id": res.ID,
		"amount":            inv.Total,
	})
	_ = s.coreAudit.Log(ctx, nil, &orgID, &userID, "BILLING_XENDIT_INVOICE_CREATE", "invoice", inv.ID, details, ip, ua)

	return res.ID, res.InvoiceURL, nil
}

// HandleXenditWebhook processes an incoming Xendit invoice webhook idempotently.
func (s *Service) HandleXenditWebhook(
	ctx context.Context,
	eventID, externalID, xenditInvoiceID, status string,
	amount int64,
	rawPayload []byte,
) (string, error) {
	if eventID != "" {
		exists, err := s.repo.WebhookEventExists(ctx, eventID)
		if err != nil {
			return "", err
		}
		if exists {
			return "already_processed", nil
		}
	}

	normStatus := strings.ToUpper(strings.TrimSpace(status))
	if normStatus == "EXPIRED" {
		if _, err := s.repo.GetInvoiceByNumberOrXenditID(ctx, externalID, xenditInvoiceID); err != nil {
			return "", err
		}

		now := time.Now().UTC()
		alreadyProcessed := false
		err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
			evtUID, _ := uuid.NewV7()
			eid := eventID
			if eid == "" {
				eid = evtUID.String()
			}
			inserted, err := s.repo.RecordWebhookEventIdempotent(ctx, tx, &WebhookEvent{
				ID:          evtUID.String(),
				Provider:    "xendit",
				EventID:     eid,
				Payload:     string(rawPayload),
				ProcessedAt: now,
			})
			if err != nil {
				return err
			}
			if !inserted {
				alreadyProcessed = true
				return nil
			}

			inv, err := s.repo.GetInvoiceByNumberOrXenditIDForUpdate(ctx, tx, externalID, xenditInvoiceID)
			if err != nil {
				return err
			}
			if inv.Status != InvoiceStatusSent {
				return nil
			}
			for _, p := range inv.Payments {
				if p.Status == PaymentStatusPending {
					return nil
				}
			}

			if err := s.repo.UpdateInvoiceStatus(ctx, tx, inv.ID, InvoiceStatusExpired, nil, nil); err != nil {
				return err
			}

			details, _ := json.Marshal(map[string]any{
				"invoice_id":        inv.ID,
				"xendit_invoice_id": xenditInvoiceID,
			})
			_ = s.coreAudit.Log(ctx, tx, &inv.OrgID, nil, "BILLING_XENDIT_WEBHOOK_EXPIRED", "invoice", inv.ID, details, "xendit", "webhook")
			return nil
		})
		if err != nil {
			return "", err
		}
		if alreadyProcessed {
			return "already_processed", nil
		}
		return "expired", nil
	}

	if normStatus != "PAID" && normStatus != "SETTLED" {
		evtID, _ := uuid.NewV7()
		if eventID == "" {
			eventID = evtID.String()
		}
		inserted, _ := s.repo.RecordWebhookEventIdempotent(ctx, nil, &WebhookEvent{
			ID:          evtID.String(),
			Provider:    "xendit",
			EventID:     eventID,
			Payload:     string(rawPayload),
			ProcessedAt: time.Now().UTC(),
		})
		if !inserted && eventID != "" {
			return "already_processed", nil
		}
		return "ignored", nil
	}

	// Verify invoice exists before inserting webhook_events so retries can still recover if an invoice is not ready yet.
	if _, err := s.repo.GetInvoiceByNumberOrXenditID(ctx, externalID, xenditInvoiceID); err != nil {
		return "", err
	}

	now := time.Now().UTC()
	alreadyProcessed := false
	err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		evtUID, _ := uuid.NewV7()
		eid := eventID
		if eid == "" {
			eid = evtUID.String()
		}
		inserted, err := s.repo.RecordWebhookEventIdempotent(ctx, tx, &WebhookEvent{
			ID:          evtUID.String(),
			Provider:    "xendit",
			EventID:     eid,
			Payload:     string(rawPayload),
			ProcessedAt: now,
		})
		if err != nil {
			return err
		}
		if !inserted {
			alreadyProcessed = true
			return nil
		}

		inv, err := s.repo.GetInvoiceByNumberOrXenditIDForUpdate(ctx, tx, externalID, xenditInvoiceID)
		if err != nil {
			return err
		}
		if inv.Status == InvoiceStatusPaid {
			return nil
		}

		payAmount := amount
		if payAmount <= 0 {
			payAmount = inv.Total
		}
		payUID, _ := uuid.NewV7()
		payment := Payment{
			ID:         payUID.String(),
			InvoiceID:  inv.ID,
			OrgID:      inv.OrgID,
			Amount:     payAmount,
			PaidDate:   now,
			ProofKey:   "xendit:" + xenditInvoiceID,
			Status:     PaymentStatusConfirmed,
			ReviewedBy: "Xendit Webhook",
			ReviewedAt: &now,
			CreatedAt:  now,
			UpdatedAt:  now,
		}
		if err := tx.Create(&payment).Error; err != nil {
			return err
		}

		if err := s.repo.UpdateInvoiceStatus(ctx, tx, inv.ID, InvoiceStatusPaid, nil, &now); err != nil {
			return err
		}

		if inv.InvoiceKind != InvoiceKindMaintenance {
			if err := s.applyPaidInvoiceToSubscriptionTx(ctx, tx, inv, now); err != nil {
				return err
			}
		}

		details, _ := json.Marshal(map[string]any{
			"invoice_id":        inv.ID,
			"xendit_invoice_id": xenditInvoiceID,
			"amount":            payAmount,
		})
		_ = s.coreAudit.Log(ctx, tx, &inv.OrgID, nil, "BILLING_XENDIT_WEBHOOK_PAID", "invoice", inv.ID, details, "xendit", "webhook")
		return nil
	})
	if err != nil {
		return "", err
	}
	if alreadyProcessed {
		return "already_processed", nil
	}

	return "paid", nil
}

// SyncPendingXenditInvoices polls Xendit for unpaid invoices of an org and activates paid subscriptions automatically.
// Coalesced per org via singleflight and bounded by a per-org cooldown to prevent duplicate Xendit API bursts.
func (s *Service) SyncPendingXenditInvoices(ctx context.Context, orgID string) {
	if orgID == "" || s.xendit == nil || !s.xendit.IsConfigured() {
		return
	}

	cooldown := s.syncCooldownDur
	if cooldown <= 0 {
		cooldown = 15 * time.Second
	}

	now := time.Now()
	s.syncCooldownMu.Lock()
	if s.syncCooldown != nil {
		if last, ok := s.syncCooldown[orgID]; ok && now.Sub(last) < cooldown {
			s.syncCooldownMu.Unlock()
			return
		}
	}
	s.syncCooldownMu.Unlock()

	_, _, _ = s.syncGroup.Do(orgID, func() (any, error) {
		syncCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 4*time.Second)
		defer cancel()

		invs, err := s.repo.ListUnpaidXenditInvoicesByOrg(syncCtx, orgID)
		if err != nil {
			return nil, err
		}
		if len(invs) > 0 {
			for _, inv := range invs {
				if inv.XenditInvoiceID == nil || *inv.XenditInvoiceID == "" {
					continue
				}
				res, rawBytes, err := s.xendit.GetInvoice(syncCtx, *inv.XenditInvoiceID)
				if err != nil || res == nil {
					continue
				}
				if strings.EqualFold(res.Status, "PAID") || strings.EqualFold(res.Status, "SETTLED") {
					amount := inv.Total
					if res.Amount > 0 {
						amount = res.Amount
					}
					_, _ = s.HandleXenditWebhook(
						syncCtx,
						"sync_"+*inv.XenditInvoiceID,
						inv.Number,
						*inv.XenditInvoiceID,
						res.Status,
						amount,
						rawBytes,
					)
				} else if strings.EqualFold(res.Status, "EXPIRED") {
					_, _ = s.HandleXenditWebhook(
						syncCtx,
						"sync_expired_"+*inv.XenditInvoiceID,
						inv.Number,
						*inv.XenditInvoiceID,
						res.Status,
						inv.Total,
						rawBytes,
					)
				}
			}
		}

		s.syncCooldownMu.Lock()
		if s.syncCooldown == nil {
			s.syncCooldown = make(map[string]time.Time)
		}
		if len(s.syncCooldown) >= 2000 {
			for k, t := range s.syncCooldown {
				if time.Since(t) >= cooldown {
					delete(s.syncCooldown, k)
				}
			}
		}
		s.syncCooldown[orgID] = time.Now()
		s.syncCooldownMu.Unlock()
		return nil, nil
	})
}

// --- Staff client overview & subscription approval ---

// StaffListClientOverviews lists client orgs with subscription progress for the staff dashboard.
func (s *Service) StaffListClientOverviews(ctx context.Context) ([]StaffClientOverview, error) {
	items, _, err := s.StaffListClientOverviewsPaginated(ctx, "", "", 1, 100)
	return items, err
}

// GetStaffBillingAnalytics returns commercial subscription metrics, 6-month purchase trend, and recent buyers for admins.
func (s *Service) GetStaffBillingAnalytics(ctx context.Context) (*StaffBillingAnalytics, error) {
	return s.repo.GetStaffBillingAnalytics(ctx, time.Now().UTC())
}

// StaffListClientOverviewsPaginated lists client orgs with server-side pagination and status/query filtering.
func (s *Service) StaffListClientOverviewsPaginated(
	ctx context.Context,
	statusFilter, query string,
	page, perPage int,
) ([]StaffClientOverview, int64, error) {
	if page <= 0 {
		page = 1
	}
	if perPage <= 0 || perPage > 100 {
		perPage = 20
	}
	offset := (page - 1) * perPage

	return s.repo.ListStaffClientOverviewsPaginated(ctx, time.Now().UTC(), statusFilter, query, offset, perPage)
}

// ApproveOrgSubscription confirms a pending payment, or activates a pending subscription directly.
func (s *Service) ApproveOrgSubscription(
	ctx context.Context,
	orgID, reviewerSnapshot, staffID, ip, ua string,
) (*Subscription, error) {
	pay, err := s.repo.GetLatestPendingPaymentByOrgID(ctx, orgID)
	if err == nil && pay != nil {
		if _, cErr := s.ConfirmPayment(ctx, pay.ID, reviewerSnapshot, staffID, ip, ua); cErr != nil {
			return nil, cErr
		}
		return s.repo.GetSubscriptionByOrgID(ctx, orgID)
	}
	if err != nil && !errors.Is(err, ErrNotFound) {
		return nil, err
	}

	var sub *Subscription
	err = s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if pendingPay, pErr := s.repo.GetLatestPendingPaymentByOrgIDForUpdate(ctx, tx, orgID); pErr == nil && pendingPay != nil {
			return ErrPaymentExists
		} else if pErr != nil && !errors.Is(pErr, ErrNotFound) {
			return pErr
		}

		var err error
		sub, err = s.repo.GetSubscriptionByOrgIDForUpdate(ctx, tx, orgID)
		if err != nil {
			return err
		}

		now := time.Now().UTC()
		if sub.Status == SubscriptionStatusActive && sub.CurrentPeriodEnd.After(now) {
			return nil
		}

		sub.Status = SubscriptionStatusActive
		sub.CurrentPeriodStart = now
		sub.CurrentPeriodEnd = AddCalendarMonth(now)
		sub.UpdatedAt = now
		if err := s.repo.UpsertSubscription(ctx, tx, sub); err != nil {
			return err
		}
		if sub.Plan != nil && sub.Plan.ActiveSlots > 0 {
			_ = s.coreOrgs.SetActiveSlotLimit(ctx, tx, orgID, sub.Plan.ActiveSlots)
		}
		if err := tx.Model(&Invoice{}).
			Where("org_id = ? AND status = ?", orgID, InvoiceStatusSent).
			Updates(map[string]any{"status": InvoiceStatusPaid, "paid_at": now, "updated_at": now}).Error; err != nil {
			return err
		}
		details, _ := json.Marshal(map[string]any{"reviewer": reviewerSnapshot, "period_end": sub.CurrentPeriodEnd})
		_ = s.coreAudit.Log(ctx, tx, &orgID, &staffID, "BILLING_SUBSCRIPTION_APPROVE", "subscription", sub.ID, details, ip, ua)
		return nil
	})
	if errors.Is(err, ErrPaymentExists) {
		pendingPay, pErr := s.repo.GetLatestPendingPaymentByOrgID(ctx, orgID)
		if pErr != nil {
			return nil, pErr
		}
		if _, cErr := s.ConfirmPayment(ctx, pendingPay.ID, reviewerSnapshot, staffID, ip, ua); cErr != nil {
			return nil, cErr
		}
		return s.repo.GetSubscriptionByOrgID(ctx, orgID)
	}
	if err != nil {
		return nil, err
	}
	return sub, nil
}

// RejectOrgSubscription rejects a pending payment, or cancels a pending subscription with its open invoices.
func (s *Service) RejectOrgSubscription(
	ctx context.Context,
	orgID, note, reviewerSnapshot, staffID, ip, ua string,
) error {
	note = strings.TrimSpace(note)
	if note == "" {
		return ErrNoteRequired
	}

	pay, err := s.repo.GetLatestPendingPaymentByOrgID(ctx, orgID)
	if err == nil && pay != nil {
		_, rErr := s.RejectPayment(ctx, pay.ID, note, reviewerSnapshot, staffID, ip, ua)
		return rErr
	}
	if err != nil && !errors.Is(err, ErrNotFound) {
		return err
	}

	return s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		sub, err := s.repo.GetSubscriptionByOrgIDForUpdate(ctx, tx, orgID)
		if err != nil {
			return err
		}
		now := time.Now().UTC()
		if sub.Status == SubscriptionStatusPending {
			sub.Status = SubscriptionStatusCancelled
			sub.UpdatedAt = now
			if err := s.repo.UpsertSubscription(ctx, tx, sub); err != nil {
				return err
			}
		}
		if err := tx.Model(&Invoice{}).
			Where("org_id = ? AND status = ?", orgID, InvoiceStatusSent).
			Updates(map[string]any{"status": InvoiceStatusVoid, "updated_at": now}).Error; err != nil {
			return err
		}
		details, _ := json.Marshal(map[string]any{"review_note": note, "reviewer": reviewerSnapshot})
		_ = s.coreAudit.Log(ctx, tx, &orgID, &staffID, "BILLING_SUBSCRIPTION_REJECT", "subscription", sub.ID, details, ip, ua)
		return nil
	})
}

// IssueMaintenanceQuoteInvoice issues a sent maintenance invoice (invoice_kind = 'maintenance')
// without mutating the organization's engineering subscription.
func (s *Service) IssueMaintenanceQuoteInvoice(
	ctx context.Context,
	orgID, payerEmail, actorUserID, ip, ua string,
	items []core.MaintenanceInvoiceItem,
) (*core.MaintenanceInvoiceResult, error) {
	if orgID == "" || len(items) == 0 {
		return nil, errors.New("maintenance invoice requires orgID and at least one item")
	}

	now := time.Now().UTC()
	periodEnd := AddCalendarMonth(now)
	dueDate := now.AddDate(0, 0, 3)

	var total int64
	invUID, _ := uuid.NewV7()
	invItems := make([]InvoiceItem, 0, len(items))
	for _, it := range items {
		qty := it.Qty
		if qty < 1 {
			qty = 1
		}
		unitPrice := it.UnitPrice
		if unitPrice < 0 {
			return nil, ErrInvalidAmount
		}
		amount, ok := resilience.CheckedMulInt64(int64(qty), unitPrice)
		if !ok {
			return nil, ErrInvalidAmount
		}
		nextTotal, ok := resilience.CheckedAddInt64(total, amount)
		if !ok || nextTotal > maxBillingAmountIDR {
			return nil, ErrInvalidAmount
		}
		total = nextTotal
		itemUID, _ := uuid.NewV7()
		invItems = append(invItems, InvoiceItem{
			ID:          itemUID.String(),
			InvoiceID:   invUID.String(),
			Description: strings.TrimSpace(it.Description),
			Qty:         qty,
			UnitPrice:   unitPrice,
			Amount:      amount,
			CreatedAt:   now,
			UpdatedAt:   now,
		})
	}

	var savedInv Invoice
	err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		seq, err := s.coreNumbering.Next(ctx, tx, "INV", orgID)
		if err != nil {
			return fmt.Errorf("generating maintenance invoice number: %w", err)
		}
		invNumber := fmt.Sprintf("INV-%d-%04d", now.Year(), seq)
		savedInv = Invoice{
			ID:          invUID.String(),
			OrgID:       orgID,
			Number:      invNumber,
			InvoiceKind: InvoiceKindMaintenance,
			PeriodStart: now,
			PeriodEnd:   periodEnd,
			Total:       total,
			Status:      InvoiceStatusSent,
			DueDate:     dueDate,
			IssuedAt:    &now,
			CreatedAt:   now,
			UpdatedAt:   now,
		}
		if err := s.repo.CreateInvoiceWithItems(ctx, tx, &savedInv, invItems); err != nil {
			return fmt.Errorf("creating maintenance invoice: %w", err)
		}
		details, _ := json.Marshal(map[string]any{
			"number":       invNumber,
			"invoice_kind": InvoiceKindMaintenance,
			"total":        total,
		})
		_ = s.coreAudit.Log(ctx, tx, &orgID, &actorUserID, "BILLING_MAINTENANCE_INVOICE_CREATE", "invoice", savedInv.ID, details, ip, ua)
		return nil
	})
	if err != nil {
		return nil, err
	}

	var paymentURL string
	if s.xendit != nil && s.xendit.IsConfigured() {
		xenditRes, xErr := s.xendit.CreateInvoice(ctx, XenditCreateInvoiceParams{
			ExternalID:      savedInv.Number,
			Amount:          savedInv.Total,
			Description:     fmt.Sprintf("Tagihan Deploy & Maintenance GiLabs (%s)", savedInv.Number),
			PayerEmail:      payerEmail,
			InvoiceID:       savedInv.ID,
			OrgID:           orgID,
			InvoiceDuration: invoiceDurationSeconds(now, dueDate),
		})
		if xErr == nil {
			_ = s.repo.UpdateInvoiceXenditFields(ctx, savedInv.ID, xenditRes.ID, xenditRes.InvoiceURL)
			paymentURL = xenditRes.InvoiceURL
		}
	}
	s.clearOrgSyncCooldown(orgID)

	periodStr := fmt.Sprintf("%s s/d %s", savedInv.PeriodStart.Format("02 Jan 2006"), savedInv.PeriodEnd.Format("02 Jan 2006"))
	if s.notifier != nil && s.coreRepo != nil {
		if members, mErr := s.coreRepo.ListMembers(ctx, orgID); mErr == nil {
			for _, m := range members {
				if m.Role == core.RoleClientOwner && m.User != nil {
					s.notifier.SendInvoiceCreated(ctx, m.User.Email, m.User.Name, savedInv.Number, savedInv.Total, periodStr)
				}
			}
		}
	}

	return &core.MaintenanceInvoiceResult{
		InvoiceID:     savedInv.ID,
		InvoiceNumber: savedInv.Number,
		TotalIDR:      savedInv.Total,
		Status:        savedInv.Status,
		PaymentURL:    paymentURL,
	}, nil
}

// GetInvoiceStatusForOrg returns the latest status of an invoice scoped to orgID.
func (s *Service) GetInvoiceStatusForOrg(ctx context.Context, orgID, invoiceID string) (string, error) {
	if orgID == "" || invoiceID == "" {
		return "", nil
	}
	status, err := s.repo.GetInvoiceStatusQuick(ctx, orgID, invoiceID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return "", nil
		}
		return "", err
	}
	if status == InvoiceStatusPaid || status == InvoiceStatusVoid || status == InvoiceStatusExpired {
		return status, nil
	}
	s.SyncPendingXenditInvoices(ctx, orgID)
	_, _ = s.repo.ExpireOverdueInvoices(ctx, orgID, time.Now().UTC())
	status, err = s.repo.GetInvoiceStatusQuick(ctx, orgID, invoiceID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			return "", nil
		}
		return "", err
	}
	return status, nil
}
