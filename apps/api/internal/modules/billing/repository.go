package billing

import (
	"context"
	"errors"
	"time"

	"gilabs.id/portal/api/internal/platform/db"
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
		First(&sub, "org_id = ?", orgID).Error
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
			"plan_id", "status", "current_period_start", "current_period_end", "updated_at",
		}),
	}).Create(sub).Error
}

// --- Invoices (Client Scope with db.TenantScope) ---

func (r *Repository) ClientListInvoices(ctx context.Context, orgID string, limit, offset int) ([]Invoice, int64, error) {
	var invoices []Invoice
	var total int64

	// Klien hanya boleh melihat invoice berstatus sent, paid, atau void (bukan draft!)
	base := r.db.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Where("status IN ?", []string{InvoiceStatusSent, InvoiceStatusPaid, InvoiceStatusVoid})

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
		Where("status IN ?", []string{InvoiceStatusSent, InvoiceStatusPaid, InvoiceStatusVoid}).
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
		First(&inv, "id = ?", invoiceID).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &inv, nil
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

	return payments, total, err
}

func (r *Repository) GetPaymentByID(ctx context.Context, paymentID string) (*Payment, error) {
	var p Payment
	err := r.db.WithContext(ctx).
		Preload("Invoice").
		First(&p, "id = ?", paymentID).Error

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
	var inv Invoice
	if xenditInvoiceID != "" {
		err := r.db.WithContext(ctx).
			Preload("Items").
			Preload("Payments").
			First(&inv, "xendit_invoice_id = ?", xenditInvoiceID).Error
		if err == nil {
			return &inv, nil
		}
		if !errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, err
		}
	}

	if externalID != "" {
		err := r.db.WithContext(ctx).
			Preload("Items").
			Preload("Payments").
			Order("created_at DESC").
			First(&inv, "number = ?", externalID).Error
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
