package billing

import (
	"context"
	"errors"
	"sort"
	"strings"
	"time"

	"gilabs.id/portal/api/internal/platform/db"
	"gilabs.id/portal/api/internal/platform/resilience"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

var (
	ErrNotFound       = errors.New("NOT_FOUND")
	ErrInvalidStatus  = errors.New("INVALID_STATUS")
	ErrPaymentExists  = errors.New("PAYMENT_EXISTS")
	ErrInvoiceNotVoid = errors.New("INVOICE_CANNOT_BE_VOIDED")
)

type Repository struct {
	db *gorm.DB
}

func NewRepository(database *gorm.DB) *Repository {
	return &Repository{db: database}
}

func (r *Repository) DB() *gorm.DB {
	return r.db
}

// --- Plans ---

func (r *Repository) ListPlans(ctx context.Context, onlyActive bool) ([]Plan, error) {
	var plans []Plan
	query := r.db.WithContext(ctx).Order("price_idr ASC")
	if onlyActive {
		query = query.Where("is_active = ?", true)
	}
	err := query.Find(&plans).Error
	return plans, err
}

func (r *Repository) GetPlanByID(ctx context.Context, id string) (*Plan, error) {
	var plan Plan
	err := r.db.WithContext(ctx).First(&plan, "id = ?", id).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &plan, nil
}

func (r *Repository) GetPlanByCode(ctx context.Context, code string) (*Plan, error) {
	var plan Plan
	err := r.db.WithContext(ctx).First(&plan, "code = ?", code).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &plan, nil
}

func (r *Repository) UpdatePlan(ctx context.Context, plan *Plan) error {
	return r.db.WithContext(ctx).Save(plan).Error
}

// --- Subscriptions ---

func (r *Repository) GetSubscriptionByOrgID(ctx context.Context, orgID string) (*Subscription, error) {
	var sub Subscription
	err := r.db.WithContext(ctx).
		Preload("Plan").
		Preload("ScheduledPlan").
		Take(&sub, "org_id = ?", orgID).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &sub, nil
}

func (r *Repository) GetSubscriptionByOrgIDForUpdate(ctx context.Context, tx *gorm.DB, orgID string) (*Subscription, error) {
	var sub Subscription
	err := tx.WithContext(ctx).
		Clauses(clause.Locking{Strength: "UPDATE"}).
		Preload("Plan").
		Preload("ScheduledPlan").
		Take(&sub, "org_id = ?", orgID).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &sub, nil
}

func (r *Repository) UpsertSubscription(ctx context.Context, tx *gorm.DB, sub *Subscription) error {
	target := r.db
	if tx != nil {
		target = tx
	}

	return target.WithContext(ctx).Clauses(clause.OnConflict{
		Columns: []clause.Column{{Name: "org_id"}},
		DoUpdates: clause.AssignmentColumns([]string{
			"plan_id", "scheduled_plan_id", "cancel_at_period_end", "grace_period_end",
			"status", "current_period_start", "current_period_end", "updated_at",
		}),
	}).Create(sub).Error
}

// --- Invoices (Client Scope with db.TenantScope) ---

func (r *Repository) ClientListInvoices(ctx context.Context, orgID string, limit, offset int) ([]Invoice, int64, error) {
	var invoices []Invoice
	var total int64

	// Klien hanya boleh melihat invoice berstatus sent, paid, void, atau expired (bukan draft!)
	base := r.db.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Where("status IN ?", []string{InvoiceStatusSent, InvoiceStatusPaid, InvoiceStatusVoid, InvoiceStatusExpired})

	if err := base.Model(&Invoice{}).Count(&total).Error; err != nil {
		return nil, 0, err
	}

	err := base.
		Preload("Items").
		Preload("Payments").
		Order("period_start DESC").
		Limit(limit).
		Offset(offset).
		Find(&invoices).Error

	return invoices, total, err
}

func (r *Repository) ClientGetInvoice(ctx context.Context, orgID, invoiceID string) (*Invoice, error) {
	var inv Invoice
	err := r.db.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Where("status IN ?", []string{InvoiceStatusSent, InvoiceStatusPaid, InvoiceStatusVoid, InvoiceStatusExpired}).
		Preload("Items").
		Preload("Payments").
		First(&inv, "id = ?", invoiceID).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &inv, nil
}

// --- Invoices (Staff Scope) ---

func (r *Repository) StaffListInvoices(ctx context.Context, orgID string, limit, offset int) ([]Invoice, int64, error) {
	var invoices []Invoice
	var total int64

	query := r.db.WithContext(ctx).Model(&Invoice{})
	if orgID != "" {
		query = query.Where("org_id = ?", orgID)
	}

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	err := query.
		Preload("Items").
		Preload("Payments").
		Order("period_start DESC").
		Limit(limit).
		Offset(offset).
		Find(&invoices).Error

	return invoices, total, err
}

func (r *Repository) StaffGetInvoice(ctx context.Context, invoiceID string) (*Invoice, error) {
	var inv Invoice
	err := r.db.WithContext(ctx).
		Preload("Items").
		Preload("Payments").
		Take(&inv, "id = ?", invoiceID).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &inv, nil
}

func (r *Repository) StaffGetInvoiceForUpdate(ctx context.Context, tx *gorm.DB, invoiceID string) (*Invoice, error) {
	var inv Invoice
	err := tx.WithContext(ctx).
		Clauses(clause.Locking{Strength: "UPDATE"}).
		Preload("Items").
		Preload("Payments").
		Take(&inv, "id = ?", invoiceID).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &inv, nil
}

func (r *Repository) GetInvoiceStatusQuick(ctx context.Context, orgID, invoiceID string) (string, error) {
	var status string
	err := r.db.WithContext(ctx).
		Model(&Invoice{}).
		Scopes(db.TenantScope(orgID)).
		Where("id = ? AND status IN ?", invoiceID, []string{InvoiceStatusSent, InvoiceStatusPaid, InvoiceStatusVoid, InvoiceStatusExpired}).
		Limit(1).
		Pluck("status", &status).Error
	if err != nil {
		return "", err
	}
	return status, nil
}

func (r *Repository) GetInvoiceStatusesByIDs(ctx context.Context, invoiceIDs []string) (map[string]string, error) {
	out := make(map[string]string, len(invoiceIDs))
	if len(invoiceIDs) == 0 {
		return out, nil
	}
	var rows []struct {
		ID     string
		Status string
	}
	if err := r.db.WithContext(ctx).
		Model(&Invoice{}).
		Select("id, status").
		Where("id IN ?", invoiceIDs).
		Scan(&rows).Error; err != nil {
		return nil, err
	}
	for _, row := range rows {
		out[row.ID] = row.Status
	}
	return out, nil
}

func (r *Repository) CreateInvoiceWithItems(ctx context.Context, tx *gorm.DB, inv *Invoice, items []InvoiceItem) error {
	target := r.db
	if tx != nil {
		target = tx
	}

	return target.WithContext(ctx).Transaction(func(t *gorm.DB) error {
		if err := t.Create(inv).Error; err != nil {
			return err
		}
		for i := range items {
			items[i].InvoiceID = inv.ID
			if err := t.Create(&items[i]).Error; err != nil {
				return err
			}
		}
		return nil
	})
}

func (r *Repository) UpdateInvoiceWithItems(ctx context.Context, tx *gorm.DB, inv *Invoice, items *[]InvoiceItem) error {
	target := r.db
	if tx != nil {
		target = tx
	}

	return target.WithContext(ctx).Transaction(func(t *gorm.DB) error {
		if err := t.Save(inv).Error; err != nil {
			return err
		}

		if items != nil {
			// Hapus item lama, ganti dengan item baru
			if err := t.Where("invoice_id = ?", inv.ID).Delete(&InvoiceItem{}).Error; err != nil {
				return err
			}
			for i := range *items {
				(*items)[i].InvoiceID = inv.ID
				if err := t.Create(&(*items)[i]).Error; err != nil {
					return err
				}
			}
		}
		return nil
	})
}

func (r *Repository) UpdateInvoiceStatus(ctx context.Context, tx *gorm.DB, invoiceID, status string, issuedAt, paidAt *time.Time) error {
	target := r.db
	if tx != nil {
		target = tx
	}

	updates := map[string]interface{}{
		"status":     status,
		"updated_at": time.Now().UTC(),
	}
	if issuedAt != nil {
		updates["issued_at"] = *issuedAt
	}
	if paidAt != nil {
		updates["paid_at"] = *paidAt
	}

	res := target.WithContext(ctx).Model(&Invoice{}).Where("id = ?", invoiceID).Updates(updates)
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return ErrNotFound
	}
	return nil
}

// ExpireOverdueInvoices menandai tagihan berstatus sent yang sudah melewati due_date menjadi expired,
// kecuali jika tagihan memiliki pembayaran manual yang sedang menunggu konfirmasi staf.
func (r *Repository) ExpireOverdueInvoices(ctx context.Context, orgID string, now time.Time) (int64, error) {
	q := r.db.WithContext(ctx).
		Model(&Invoice{}).
		Where("status = ? AND due_date < ?", InvoiceStatusSent, now).
		Where("NOT EXISTS (SELECT 1 FROM bill_payments p WHERE p.invoice_id = bill_invoices.id AND p.status = ?)", PaymentStatusPending)
	if orgID != "" {
		q = q.Where("org_id = ?", orgID)
	}
	res := q.Updates(map[string]any{
		"status":     InvoiceStatusExpired,
		"updated_at": now,
	})
	return res.RowsAffected, res.Error
}

// --- Payments ---

func (r *Repository) CreatePayment(ctx context.Context, payment *Payment) error {
	return r.db.WithContext(ctx).Create(payment).Error
}

func (r *Repository) StaffListPayments(ctx context.Context, status string, limit, offset int) ([]Payment, int64, error) {
	var payments []Payment
	var total int64

	query := r.db.WithContext(ctx).Model(&Payment{})
	if status != "" {
		query = query.Where("status = ?", status)
	}

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	err := query.
		Preload("Invoice").
		Order("created_at DESC").
		Limit(limit).
		Offset(offset).
		Find(&payments).Error
	if err != nil {
		return nil, 0, err
	}

	if len(payments) > 0 {
		orgIDs := make([]string, 0, len(payments))
		for _, p := range payments {
			orgIDs = append(orgIDs, p.OrgID)
		}
		var rows []struct {
			ID   string
			Name string
		}
		if qErr := r.db.WithContext(ctx).Table("core_orgs").Select("id, name").Where("id IN ?", orgIDs).Scan(&rows).Error; qErr == nil {
			names := make(map[string]string, len(rows))
			for _, row := range rows {
				names[row.ID] = row.Name
			}
			for i := range payments {
				payments[i].OrgName = names[payments[i].OrgID]
			}
		}
	}

	return payments, total, nil
}

func (r *Repository) GetLatestPendingPaymentByOrgID(ctx context.Context, orgID string) (*Payment, error) {
	var p Payment
	err := r.db.WithContext(ctx).
		Preload("Invoice").
		Where("org_id = ? AND status = ?", orgID, PaymentStatusPending).
		Order("created_at DESC").
		First(&p).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &p, nil
}

type orgOverviewRow struct {
	ID              string     `gorm:"column:id"`
	Name            string     `gorm:"column:name"`
	Slug            string     `gorm:"column:slug"`
	ActiveSlotLimit int        `gorm:"column:active_slot_limit"`
	CreatedAt       time.Time  `gorm:"column:created_at"`
	SubStatus       *string    `gorm:"column:sub_status"`
	PlanCode        *string    `gorm:"column:plan_code"`
	PlanName        *string    `gorm:"column:plan_name"`
	PlanActiveSlots *int       `gorm:"column:plan_active_slots"`
	PriceIDR        *int64     `gorm:"column:price_idr"`
	PeriodStart     *time.Time `gorm:"column:period_start"`
	PeriodEnd       *time.Time `gorm:"column:period_end"`
}

func overviewBucket(o StaffClientOverview) int {
	switch {
	case o.SubscriptionStatus == SubscriptionStatusActive:
		return 1
	case o.PendingPaymentID != "" || o.SubscriptionStatus == SubscriptionStatusPending:
		return 2
	case o.SubscriptionStatus == SubscriptionStatusExpired || o.SubscriptionStatus == SubscriptionStatusPaused:
		return 3
	default:
		return 4
	}
}

// ListStaffClientOverviews returns client orgs sorted: active paid (shortest remaining time first),
// awaiting approval, expired/paused, then the rest.
func (r *Repository) ListStaffClientOverviews(ctx context.Context, now time.Time) ([]StaffClientOverview, error) {
	var rows []orgOverviewRow
	err := r.db.WithContext(ctx).
		Table("core_orgs o").
		Select("o.id AS id, o.name AS name, o.slug AS slug, o.active_slot_limit AS active_slot_limit, o.created_at AS created_at, "+
			"s.status AS sub_status, p.code AS plan_code, p.name AS plan_name, p.active_slots AS plan_active_slots, p.price_idr AS price_idr, "+
			"s.current_period_start AS period_start, s.current_period_end AS period_end").
		Joins("LEFT JOIN bill_subscriptions s ON s.org_id = o.id").
		Joins("LEFT JOIN bill_plans p ON p.id = s.plan_id").
		Where("o.deleted_at IS NULL AND o.status = ?", "active").
		Where("EXISTS (SELECT 1 FROM core_memberships m WHERE m.org_id = o.id) OR EXISTS (SELECT 1 FROM core_invites inv WHERE inv.org_id = o.id)").
		Scan(&rows).Error
	if err != nil {
		return nil, err
	}
	if len(rows) == 0 {
		return []StaffClientOverview{}, nil
	}

	orgIDs := make([]string, 0, len(rows))
	for _, row := range rows {
		orgIDs = append(orgIDs, row.ID)
	}

	var pendingPays []Payment
	if err := r.db.WithContext(ctx).
		Preload("Invoice").
		Where("org_id IN ? AND status = ?", orgIDs, PaymentStatusPending).
		Order("created_at DESC").
		Find(&pendingPays).Error; err != nil {
		return nil, err
	}
	payByOrg := make(map[string]Payment, len(pendingPays))
	for _, p := range pendingPays {
		if _, ok := payByOrg[p.OrgID]; !ok {
			payByOrg[p.OrgID] = p
		}
	}

	var sentInvs []Invoice
	if err := r.db.WithContext(ctx).
		Where("org_id IN ? AND status = ?", orgIDs, InvoiceStatusSent).
		Order("created_at DESC").
		Find(&sentInvs).Error; err != nil {
		return nil, err
	}
	invByOrg := make(map[string]Invoice, len(sentInvs))
	for _, inv := range sentInvs {
		if _, ok := invByOrg[inv.OrgID]; !ok {
			invByOrg[inv.OrgID] = inv
		}
	}

	out := make([]StaffClientOverview, 0, len(rows))
	for _, row := range rows {
		rawStatus := ""
		if row.SubStatus != nil {
			rawStatus = *row.SubStatus
		}
		var start, end time.Time
		if row.PeriodStart != nil {
			start = *row.PeriodStart
		}
		if row.PeriodEnd != nil {
			end = *row.PeriodEnd
		}
		days, total, segs, effective := ComputeSubscriptionProgress(start, end, now, rawStatus)

		item := StaffClientOverview{
			OrgID:              row.ID,
			OrgName:            row.Name,
			OrgSlug:            row.Slug,
			SubscriptionStatus: effective,
			CurrentPeriodStart: row.PeriodStart,
			CurrentPeriodEnd:   row.PeriodEnd,
			DaysRemaining:      days,
			TotalDays:          total,
			ProgressSegments:   segs,
			CreatedAt:          row.CreatedAt,
		}
		if row.PlanCode != nil {
			item.PlanCode = *row.PlanCode
		}
		if row.PlanName != nil {
			item.PlanName = *row.PlanName
		}
		if row.ActiveSlotLimit > 0 {
			item.ActiveSlotLimit = row.ActiveSlotLimit
		} else if row.PlanActiveSlots != nil && *row.PlanActiveSlots > 0 {
			item.ActiveSlotLimit = *row.PlanActiveSlots
		}
		if row.PriceIDR != nil {
			item.PriceIDR = *row.PriceIDR
		}

		if pay, ok := payByOrg[row.ID]; ok {
			item.PendingPaymentID = pay.ID
			item.HasPaymentProof = true
			item.PendingAmountIDR = pay.Amount
			if pay.Invoice != nil {
				item.PendingInvoiceNum = pay.Invoice.Number
			}
		} else if effective == SubscriptionStatusPending {
			item.PendingAmountIDR = item.PriceIDR
			if inv, ok := invByOrg[row.ID]; ok {
				item.PendingInvoiceNum = inv.Number
				item.PendingAmountIDR = inv.Total
			}
		}
		out = append(out, item)
	}

	sort.SliceStable(out, func(i, j int) bool {
		a, b := out[i], out[j]
		ba, bb := overviewBucket(a), overviewBucket(b)
		if ba != bb {
			return ba < bb
		}
		switch ba {
		case 1:
			if a.CurrentPeriodEnd != nil && b.CurrentPeriodEnd != nil && !a.CurrentPeriodEnd.Equal(*b.CurrentPeriodEnd) {
				return a.CurrentPeriodEnd.Before(*b.CurrentPeriodEnd)
			}
			if a.PriceIDR != b.PriceIDR {
				return a.PriceIDR > b.PriceIDR
			}
			return a.OrgName < b.OrgName
		case 2:
			if a.HasPaymentProof != b.HasPaymentProof {
				return a.HasPaymentProof
			}
			if a.PendingAmountIDR != b.PendingAmountIDR {
				return a.PendingAmountIDR > b.PendingAmountIDR
			}
			return a.CreatedAt.Before(b.CreatedAt)
		case 3:
			if a.CurrentPeriodEnd != nil && b.CurrentPeriodEnd != nil && !a.CurrentPeriodEnd.Equal(*b.CurrentPeriodEnd) {
				return a.CurrentPeriodEnd.After(*b.CurrentPeriodEnd)
			}
			return a.OrgName < b.OrgName
		default:
			return a.CreatedAt.After(b.CreatedAt)
		}
	})

	if len(out) > 100 {
		out = out[:100]
	}
	return out, nil
}

// ListStaffClientOverviewsPaginated filters and slices client overviews using server-side pagination parameters.
func (r *Repository) ListStaffClientOverviewsPaginated(
	ctx context.Context,
	now time.Time,
	statusFilter, query string,
	offset, limit int,
) ([]StaffClientOverview, int64, error) {
	var rows []orgOverviewRow
	err := r.db.WithContext(ctx).
		Table("core_orgs o").
		Select("o.id AS id, o.name AS name, o.slug AS slug, o.active_slot_limit AS active_slot_limit, o.created_at AS created_at, "+
			"s.status AS sub_status, p.code AS plan_code, p.name AS plan_name, p.active_slots AS plan_active_slots, p.price_idr AS price_idr, "+
			"s.current_period_start AS period_start, s.current_period_end AS period_end").
		Joins("LEFT JOIN bill_subscriptions s ON s.org_id = o.id").
		Joins("LEFT JOIN bill_plans p ON p.id = s.plan_id").
		Where("o.deleted_at IS NULL AND o.status = ?", "active").
		Where("EXISTS (SELECT 1 FROM core_memberships m WHERE m.org_id = o.id) OR EXISTS (SELECT 1 FROM core_invites inv WHERE inv.org_id = o.id)").
		Scan(&rows).Error
	if err != nil {
		return nil, 0, err
	}
	if len(rows) == 0 {
		return []StaffClientOverview{}, 0, nil
	}

	orgIDs := make([]string, len(rows))
	for i, row := range rows {
		orgIDs[i] = row.ID
	}

	var pendingPays []Payment
	if err := r.db.WithContext(ctx).
		Preload("Invoice").
		Where("org_id IN ? AND status = ?", orgIDs, PaymentStatusPending).
		Order("created_at DESC").
		Find(&pendingPays).Error; err != nil {
		return nil, 0, err
	}
	payByOrg := make(map[string]Payment, len(pendingPays))
	for _, pay := range pendingPays {
		if _, ok := payByOrg[pay.OrgID]; !ok {
			payByOrg[pay.OrgID] = pay
		}
	}

	var sentInvs []Invoice
	if err := r.db.WithContext(ctx).
		Where("org_id IN ? AND status = ?", orgIDs, InvoiceStatusSent).
		Order("created_at DESC").
		Find(&sentInvs).Error; err != nil {
		return nil, 0, err
	}
	invByOrg := make(map[string]Invoice, len(sentInvs))
	for _, inv := range sentInvs {
		if _, ok := invByOrg[inv.OrgID]; !ok {
			invByOrg[inv.OrgID] = inv
		}
	}

	term := strings.ToLower(strings.TrimSpace(query))
	all := make([]StaffClientOverview, 0, len(rows))
	for _, row := range rows {
		rawStatus := ""
		if row.SubStatus != nil {
			rawStatus = *row.SubStatus
		}
		var start, end time.Time
		if row.PeriodStart != nil {
			start = *row.PeriodStart
		}
		if row.PeriodEnd != nil {
			end = *row.PeriodEnd
		}
		days, totalDays, segs, effective := ComputeSubscriptionProgress(start, end, now, rawStatus)

		if statusFilter == "active" && effective != SubscriptionStatusActive {
			continue
		}
		if statusFilter == "inactive" && effective == SubscriptionStatusActive {
			continue
		}
		if term != "" && !strings.Contains(strings.ToLower(row.Name), term) && !strings.Contains(strings.ToLower(row.Slug), term) {
			continue
		}

		item := StaffClientOverview{
			OrgID:              row.ID,
			OrgName:            row.Name,
			OrgSlug:            row.Slug,
			SubscriptionStatus: effective,
			CurrentPeriodStart: row.PeriodStart,
			CurrentPeriodEnd:   row.PeriodEnd,
			DaysRemaining:      days,
			TotalDays:          totalDays,
			ProgressSegments:   segs,
			CreatedAt:          row.CreatedAt,
		}
		if row.PlanCode != nil {
			item.PlanCode = *row.PlanCode
		}
		if row.PlanName != nil {
			item.PlanName = *row.PlanName
		}
		if row.ActiveSlotLimit > 0 {
			item.ActiveSlotLimit = row.ActiveSlotLimit
		} else if row.PlanActiveSlots != nil && *row.PlanActiveSlots > 0 {
			item.ActiveSlotLimit = *row.PlanActiveSlots
		}
		if row.PriceIDR != nil {
			item.PriceIDR = *row.PriceIDR
		}
		if pay, ok := payByOrg[row.ID]; ok {
			item.PendingPaymentID = pay.ID
			item.HasPaymentProof = true
			item.PendingAmountIDR = pay.Amount
			if pay.Invoice != nil {
				item.PendingInvoiceNum = pay.Invoice.Number
			}
		} else if effective == SubscriptionStatusPending {
			item.PendingAmountIDR = item.PriceIDR
			if inv, ok := invByOrg[row.ID]; ok {
				item.PendingInvoiceNum = inv.Number
				item.PendingAmountIDR = inv.Total
			}
		}
		all = append(all, item)
	}

	sort.SliceStable(all, func(i, j int) bool {
		a, b := all[i], all[j]
		ba, bb := overviewBucket(a), overviewBucket(b)
		if ba != bb {
			return ba < bb
		}
		switch ba {
		case 1:
			if a.CurrentPeriodEnd != nil && b.CurrentPeriodEnd != nil && !a.CurrentPeriodEnd.Equal(*b.CurrentPeriodEnd) {
				return a.CurrentPeriodEnd.Before(*b.CurrentPeriodEnd)
			}
			if a.PriceIDR != b.PriceIDR {
				return a.PriceIDR > b.PriceIDR
			}
			return a.OrgName < b.OrgName
		case 2:
			if a.HasPaymentProof != b.HasPaymentProof {
				return a.HasPaymentProof
			}
			if a.PendingAmountIDR != b.PendingAmountIDR {
				return a.PendingAmountIDR > b.PendingAmountIDR
			}
			return a.CreatedAt.Before(b.CreatedAt)
		case 3:
			if a.CurrentPeriodEnd != nil && b.CurrentPeriodEnd != nil && !a.CurrentPeriodEnd.Equal(*b.CurrentPeriodEnd) {
				return a.CurrentPeriodEnd.After(*b.CurrentPeriodEnd)
			}
			return a.OrgName < b.OrgName
		default:
			return a.CreatedAt.After(b.CreatedAt)
		}
	})

	total := int64(len(all))
	if offset < 0 {
		offset = 0
	}
	if offset >= len(all) {
		return []StaffClientOverview{}, total, nil
	}
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	endIdx := offset + limit
	if endIdx > len(all) {
		endIdx = len(all)
	}
	return all[offset:endIdx], total, nil
}

func (r *Repository) GetPaymentByID(ctx context.Context, paymentID string) (*Payment, error) {
	var p Payment
	err := r.db.WithContext(ctx).
		Preload("Invoice").
		Take(&p, "id = ?", paymentID).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &p, nil
}

func (r *Repository) GetPaymentByIDForUpdate(ctx context.Context, tx *gorm.DB, paymentID string) (*Payment, error) {
	var p Payment
	err := tx.WithContext(ctx).
		Clauses(clause.Locking{Strength: "UPDATE"}).
		Preload("Invoice").
		Take(&p, "id = ?", paymentID).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &p, nil
}

func (r *Repository) GetLatestPendingPaymentByOrgIDForUpdate(ctx context.Context, tx *gorm.DB, orgID string) (*Payment, error) {
	var p Payment
	err := tx.WithContext(ctx).
		Clauses(clause.Locking{Strength: "UPDATE"}).
		Preload("Invoice").
		Where("org_id = ? AND status = ?", orgID, PaymentStatusPending).
		Order("created_at DESC").
		Take(&p).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &p, nil
}

func (r *Repository) ClientGetPayment(ctx context.Context, orgID, paymentID string) (*Payment, error) {
	var p Payment
	err := r.db.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		First(&p, "id = ?", paymentID).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &p, nil
}

func (r *Repository) UpdatePayment(ctx context.Context, tx *gorm.DB, payment *Payment) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Save(payment).Error
}

// --- Xendit & Webhook Helpers ---

func (r *Repository) UpdateInvoiceXenditFields(ctx context.Context, invoiceID, xenditID, xenditURL string) error {
	res := r.db.WithContext(ctx).Model(&Invoice{}).Where("id = ?", invoiceID).Updates(map[string]any{
		"xendit_invoice_id":  xenditID,
		"xendit_invoice_url": xenditURL,
		"updated_at":         time.Now().UTC(),
	})
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *Repository) GetInvoiceByNumberOrXenditID(ctx context.Context, externalID, xenditInvoiceID string) (*Invoice, error) {
	return r.getInvoiceByNumberOrXenditID(ctx, r.db, false, externalID, xenditInvoiceID)
}

func (r *Repository) GetInvoiceByNumberOrXenditIDForUpdate(ctx context.Context, tx *gorm.DB, externalID, xenditInvoiceID string) (*Invoice, error) {
	return r.getInvoiceByNumberOrXenditID(ctx, tx, true, externalID, xenditInvoiceID)
}

func (r *Repository) getInvoiceByNumberOrXenditID(ctx context.Context, gdb *gorm.DB, forUpdate bool, externalID, xenditInvoiceID string) (*Invoice, error) {
	var inv Invoice
	buildQ := func() *gorm.DB {
		q := gdb.WithContext(ctx)
		if forUpdate {
			q = q.Clauses(clause.Locking{Strength: "UPDATE"})
		}
		return q.Preload("Items").Preload("Payments")
	}

	if xenditInvoiceID != "" {
		err := buildQ().Order("created_at DESC").Take(&inv, "xendit_invoice_id = ?", xenditInvoiceID).Error
		if err == nil {
			return &inv, nil
		}
		if !errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, err
		}
	}

	if externalID != "" {
		err := buildQ().Order("created_at DESC").Take(&inv, "number = ?", externalID).Error
		if err == nil {
			return &inv, nil
		}
		if !errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, err
		}
	}

	return nil, ErrNotFound
}

func (r *Repository) WebhookEventExists(ctx context.Context, eventID string) (bool, error) {
	var count int64
	err := r.db.WithContext(ctx).Model(&WebhookEvent{}).Where("event_id = ?", eventID).Count(&count).Error
	if err != nil {
		return false, err
	}
	return count > 0, nil
}

func (r *Repository) RecordWebhookEvent(ctx context.Context, tx *gorm.DB, evt *WebhookEvent) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Create(evt).Error
}

// RecordWebhookEventIdempotent inserts evt atomically with ON CONFLICT DO NOTHING, returning true iff inserted.
func (r *Repository) RecordWebhookEventIdempotent(ctx context.Context, tx *gorm.DB, evt *WebhookEvent) (bool, error) {
	target := r.db
	if tx != nil {
		target = tx
	}
	res := target.WithContext(ctx).
		Clauses(clause.OnConflict{
			Columns:   []clause.Column{{Name: "event_id"}},
			DoNothing: true,
		}).
		Create(evt)
	if res.Error != nil {
		return false, res.Error
	}
	return res.RowsAffected > 0, nil
}

func (r *Repository) ListUnpaidXenditInvoicesByOrg(ctx context.Context, orgID string) ([]Invoice, error) {
	var invoices []Invoice
	err := r.db.WithContext(ctx).
		Where("org_id = ? AND status = ? AND xendit_invoice_id IS NOT NULL AND xendit_invoice_id != ''", orgID, InvoiceStatusSent).
		Order("created_at DESC").
		Find(&invoices).Error
	return invoices, err
}

var idShortMonths = [...]string{
	"", "Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
}

type paidBuyerRow struct {
	OrgID         string    `gorm:"column:org_id"`
	OrgName       string    `gorm:"column:org_name"`
	PlanName      string    `gorm:"column:plan_name"`
	AmountIDR     int64     `gorm:"column:amount_idr"`
	PurchasedAt   time.Time `gorm:"column:purchased_at"`
	InvoiceNumber string    `gorm:"column:invoice_number"`
}

// GetStaffBillingAnalytics menghitung ringkasan KPI, tren 6 bulan, dan daftar pembeli terbaru untuk admin.
func (r *Repository) GetStaffBillingAnalytics(ctx context.Context, now time.Time) (*StaffBillingAnalytics, error) {
	overviews, err := r.ListStaffClientOverviews(ctx, now)
	if err != nil {
		return nil, err
	}

	var summary BillingAnalyticsSummary
	activeFallbackBuyers := make([]BillingRecentBuyer, 0)
	for _, ov := range overviews {
		if ov.SubscriptionStatus == SubscriptionStatusActive {
			summary.ActiveClients++
			summary.ActiveMRRIDR += ov.PriceIDR
			if ov.DaysRemaining > 0 && ov.DaysRemaining <= 7 {
				summary.ExpiringSoonCount++
			}
			purchasedAt := ov.CreatedAt
			if ov.CurrentPeriodStart != nil {
				purchasedAt = *ov.CurrentPeriodStart
			}
			activeFallbackBuyers = append(activeFallbackBuyers, BillingRecentBuyer{
				OrgID:       ov.OrgID,
				OrgName:     ov.OrgName,
				PlanName:    ov.PlanName,
				AmountIDR:   ov.PriceIDR,
				PurchasedAt: purchasedAt,
				Status:      SubscriptionStatusActive,
			})
		}
	}

	loc := resilience.JakartaLocation()
	nowLoc := now.In(loc)
	firstOfCurrMonth := time.Date(nowLoc.Year(), nowLoc.Month(), 1, 0, 0, 0, 0, loc)

	trend := make([]BillingMonthlyTrendPoint, 0, 6)
	trendIdxByKey := make(map[string]int, 6)
	for i := 5; i >= 0; i-- {
		m := firstOfCurrMonth.AddDate(0, -i, 0)
		key := m.Format("2006-01")
		trendIdxByKey[key] = len(trend)
		trend = append(trend, BillingMonthlyTrendPoint{
			MonthKey: key,
			Label:    idShortMonths[int(m.Month())],
		})
	}

	var paidRows []paidBuyerRow
	if err := r.db.WithContext(ctx).
		Table("bill_invoices i").
		Select("i.org_id AS org_id, o.name AS org_name, COALESCE(p.name, '') AS plan_name, "+
			"i.total AS amount_idr, COALESCE(i.paid_at, i.updated_at, i.created_at) AS purchased_at, "+
			"i.number AS invoice_number").
		Joins("INNER JOIN core_orgs o ON o.id = i.org_id").
		Joins("LEFT JOIN bill_subscriptions s ON s.org_id = o.id").
		Joins("LEFT JOIN bill_plans p ON p.id = s.plan_id").
		Where("i.status = ? AND o.deleted_at IS NULL", InvoiceStatusPaid).
		Where("EXISTS (SELECT 1 FROM core_memberships m WHERE m.org_id = o.id) OR EXISTS (SELECT 1 FROM core_invites inv WHERE inv.org_id = o.id)").
		Order("COALESCE(i.paid_at, i.updated_at, i.created_at) DESC").
		Limit(200).
		Scan(&paidRows).Error; err != nil {
		return nil, err
	}

	cutoff30d := now.AddDate(0, 0, -30)
	recentBuyers := make([]BillingRecentBuyer, 0, 10)
	for _, row := range paidRows {
		if !row.PurchasedAt.Before(cutoff30d) {
			summary.Purchases30d++
			summary.Revenue30dIDR += row.AmountIDR
		}
		key := row.PurchasedAt.In(loc).Format("2006-01")
		if idx, ok := trendIdxByKey[key]; ok {
			trend[idx].PurchaseCount++
			trend[idx].RevenueIDR += row.AmountIDR
		}
		if len(recentBuyers) < 10 {
			recentBuyers = append(recentBuyers, BillingRecentBuyer{
				OrgID:         row.OrgID,
				OrgName:       row.OrgName,
				PlanName:      row.PlanName,
				AmountIDR:     row.AmountIDR,
				PurchasedAt:   row.PurchasedAt,
				Status:        InvoiceStatusPaid,
				InvoiceNumber: row.InvoiceNumber,
			})
		}
	}

	if len(recentBuyers) == 0 && len(activeFallbackBuyers) > 0 {
		sort.SliceStable(activeFallbackBuyers, func(i, j int) bool {
			return activeFallbackBuyers[i].PurchasedAt.After(activeFallbackBuyers[j].PurchasedAt)
		})
		if len(activeFallbackBuyers) > 10 {
			activeFallbackBuyers = activeFallbackBuyers[:10]
		}
		recentBuyers = activeFallbackBuyers
	}

	return &StaffBillingAnalytics{
		Summary:      summary,
		MonthlyTrend: trend,
		RecentBuyers: recentBuyers,
	}, nil
}
