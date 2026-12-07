package billing

import (
	"math"
	"time"
)

// PERHATIAN: Seluruh harga paket (Starter, Growth, Scale) pada modul ini bersifat
// hipotesis untuk keperluan pengembangan/pengujian dan BUKAN harga final.
const (
	PlanCodeStarter = "starter"
	PlanCodeGrowth  = "growth"
	PlanCodeScale   = "scale"

	// Harga indikatif katalog sesuai docs
	HypotheticalPriceStarter int64 = 4500000  // Rp4.500.000 (1 task aktif)
	HypotheticalPriceGrowth  int64 = 8000000  // Rp8.000.000 (2 task aktif)
	HypotheticalPriceScale   int64 = 14000000 // Rp14.000.000 (Engineering pod / slot kesepakatan)
)

// Status Langganan
const (
	SubscriptionStatusPending   = "pending"
	SubscriptionStatusActive    = "active"
	SubscriptionStatusPastDue   = "past_due"
	SubscriptionStatusPaused    = "paused"
	SubscriptionStatusCancelled = "cancelled"

	// Status turunan untuk ringkasan staf (tidak disimpan di database).
	SubscriptionStatusExpired = "expired"
	SubscriptionStatusNone    = "none"
)

// Jenis Invoice
const (
	InvoiceKindSubscription = "subscription"
	InvoiceKindMaintenance  = "maintenance"
	InvoiceKindUpgrade      = "upgrade"
)

// Status Invoice
const (
	InvoiceStatusDraft   = "draft"
	InvoiceStatusSent    = "sent"
	InvoiceStatusPaid    = "paid"
	InvoiceStatusVoid    = "void"
	InvoiceStatusExpired = "expired"
)

// Status Pembayaran
const (
	PaymentStatusPending   = "pending"
	PaymentStatusConfirmed = "confirmed"
	PaymentStatusRejected  = "rejected"
)

// Plan merepresentasikan paket langganan dalam katalog.
type Plan struct {
	ID          string    `gorm:"primaryKey" json:"id"`
	Code        string    `gorm:"uniqueIndex;not null" json:"code"`
	Name        string    `gorm:"not null" json:"name"`
	PriceIDR    int64     `gorm:"column:price_idr;not null" json:"price_idr"`
	ActiveSlots int       `gorm:"not null" json:"active_slots"`
	Description string    `json:"description"`
	IsActive    bool      `gorm:"default:true" json:"is_active"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

func (Plan) TableName() string {
	return "bill_plans"
}

// Subscription merepresentasikan status langganan aktif suatu organisasi.
type Subscription struct {
	ID                 string     `gorm:"primaryKey" json:"id"`
	OrgID              string     `gorm:"uniqueIndex;not null" json:"org_id"`
	PlanID             string     `gorm:"not null" json:"plan_id"`
	ScheduledPlanID    *string    `json:"scheduled_plan_id,omitempty"`
	CancelAtPeriodEnd  bool       `gorm:"not null;default:false" json:"cancel_at_period_end"`
	GracePeriodEnd     *time.Time `json:"grace_period_end,omitempty"`
	Status             string     `gorm:"not null;default:'pending'" json:"status"`
	CurrentPeriodStart time.Time  `gorm:"not null" json:"current_period_start"`
	CurrentPeriodEnd   time.Time  `gorm:"not null" json:"current_period_end"`
	CreatedAt          time.Time  `json:"created_at"`
	UpdatedAt          time.Time  `json:"updated_at"`

	Plan          *Plan `gorm:"foreignKey:PlanID" json:"plan,omitempty"`
	ScheduledPlan *Plan `gorm:"foreignKey:ScheduledPlanID" json:"scheduled_plan,omitempty"`
}

func (Subscription) TableName() string {
	return "bill_subscriptions"
}

// Invoice merepresentasikan tagihan per periode untuk suatu organisasi.
type Invoice struct {
	ID               string     `gorm:"primaryKey" json:"id"`
	OrgID            string     `gorm:"not null;index" json:"org_id"`
	Number           string     `gorm:"not null;index" json:"number"`
	InvoiceKind      string     `gorm:"column:invoice_kind;not null;default:'subscription'" json:"invoice_kind"`
	TargetPlanID     *string    `json:"target_plan_id,omitempty"`
	PeriodStart      time.Time  `gorm:"not null" json:"period_start"`
	PeriodEnd        time.Time  `gorm:"not null" json:"period_end"`
	Total            int64      `gorm:"not null" json:"total"`
	Status           string     `gorm:"not null;default:'draft'" json:"status"`
	DueDate          time.Time  `gorm:"not null" json:"due_date"`
	IssuedAt         *time.Time `json:"issued_at,omitempty"`
	PaidAt           *time.Time `json:"paid_at,omitempty"`
	XenditInvoiceID  *string    `json:"xendit_invoice_id,omitempty"`
	XenditInvoiceURL *string    `json:"xendit_invoice_url,omitempty"`
	CreatedAt        time.Time  `json:"created_at"`
	UpdatedAt        time.Time  `json:"updated_at"`

	Items    []InvoiceItem `gorm:"foreignKey:InvoiceID" json:"items,omitempty"`
	Payments []Payment     `gorm:"foreignKey:InvoiceID" json:"payments,omitempty"`
}

func (Invoice) TableName() string {
	return "bill_invoices"
}

// WebhookEvent records processed payment provider webhook events for idempotency.
type WebhookEvent struct {
	ID          string    `gorm:"primaryKey" json:"id"`
	Provider    string    `gorm:"not null" json:"provider"`
	EventID     string    `gorm:"uniqueIndex;not null" json:"event_id"`
	Payload     string    `gorm:"type:jsonb" json:"payload,omitempty"`
	ProcessedAt time.Time `json:"processed_at"`
}

func (WebhookEvent) TableName() string {
	return "bill_webhook_events"
}

// InvoiceItem merepresentasikan rincian baris item dalam sebuah invoice.
type InvoiceItem struct {
	ID          string    `gorm:"primaryKey" json:"id"`
	InvoiceID   string    `gorm:"not null;index" json:"invoice_id"`
	Description string    `gorm:"not null" json:"description"`
	Qty         int       `gorm:"not null" json:"qty"`
	UnitPrice   int64     `gorm:"not null" json:"unit_price"`
	Amount      int64     `gorm:"not null" json:"amount"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

func (InvoiceItem) TableName() string {
	return "bill_invoice_items"
}

// Payment merepresentasikan bukti pembayaran yang diunggah klien dan ditinjau staf.
type Payment struct {
	ID         string     `gorm:"primaryKey" json:"id"`
	InvoiceID  string     `gorm:"not null;index" json:"invoice_id"`
	OrgID      string     `gorm:"not null;index" json:"org_id"`
	Amount     int64      `gorm:"not null" json:"amount"`
	PaidDate   time.Time  `gorm:"not null" json:"paid_date"`
	ProofKey   string     `gorm:"not null" json:"proof_key"`
	Status     string     `gorm:"not null;default:'pending'" json:"status"`
	ReviewNote string     `json:"review_note,omitempty"`
	ReviewedBy string     `json:"reviewed_by,omitempty"`
	ReviewedAt *time.Time `json:"reviewed_at,omitempty"`
	CreatedAt  time.Time  `json:"created_at"`
	UpdatedAt  time.Time  `json:"updated_at"`

	Invoice *Invoice `gorm:"foreignKey:InvoiceID" json:"invoice,omitempty"`
	OrgName string   `gorm:"-" json:"org_name,omitempty"`
}

func (Payment) TableName() string {
	return "bill_payments"
}

// StaffClientOverview adalah ringkasan satu klien untuk dashboard staf.
type StaffClientOverview struct {
	OrgID              string     `json:"org_id"`
	OrgName            string     `json:"org_name"`
	OrgSlug            string     `json:"org_slug"`
	SubscriptionStatus string     `json:"subscription_status"`
	PlanCode           string     `json:"plan_code,omitempty"`
	PlanName           string     `json:"plan_name,omitempty"`
	ActiveSlotLimit    int        `json:"active_slot_limit"`
	PriceIDR           int64      `json:"price_idr"`
	CurrentPeriodStart *time.Time `json:"current_period_start,omitempty"`
	CurrentPeriodEnd   *time.Time `json:"current_period_end,omitempty"`
	DaysRemaining      int        `json:"days_remaining"`
	TotalDays          int        `json:"total_days"`
	ProgressSegments   int        `json:"progress_segments"`
	PendingPaymentID   string     `json:"pending_payment_id,omitempty"`
	PendingInvoiceNum  string     `json:"pending_invoice_number,omitempty"`
	PendingAmountIDR   int64      `json:"pending_amount_idr,omitempty"`
	HasPaymentProof    bool       `json:"has_payment_proof"`
	CreatedAt          time.Time  `json:"created_at"`
}

// ComputeSubscriptionProgress menghitung sisa hari dan jumlah segmen (0..5) dari sisa masa langganan.
func ComputeSubscriptionProgress(start, end, now time.Time, rawStatus string) (daysRemaining, totalDays, segments int, effectiveStatus string) {
	if rawStatus == "" {
		return 0, 30, 0, SubscriptionStatusNone
	}

	totalDuration := end.Sub(start)
	if totalDuration <= 0 {
		totalDuration = 30 * 24 * time.Hour
	}
	totalDays = int(math.Ceil(totalDuration.Hours() / 24.0))
	if totalDays < 1 {
		totalDays = 1
	}

	if rawStatus != SubscriptionStatusActive {
		return 0, totalDays, 0, rawStatus
	}
	if !end.After(now) {
		return 0, totalDays, 0, SubscriptionStatusExpired
	}

	rem := end.Sub(now)
	daysRemaining = int(math.Ceil(rem.Hours() / 24.0))
	if daysRemaining < 1 {
		daysRemaining = 1
	}
	ratio := math.Min(1.0, math.Max(0.0, float64(rem)/float64(totalDuration)))
	segments = int(math.Ceil(ratio * 5.0))
	if segments < 1 {
		segments = 1
	}
	if segments > 5 {
		segments = 5
	}
	return daysRemaining, totalDays, segments, SubscriptionStatusActive
}

// DTO Inputs

type AssignSubscriptionInput struct {
	PlanID             string     `json:"plan_id" binding:"required"`
	ActiveSlots        *int       `json:"active_slots,omitempty"`
	CurrentPeriodStart *time.Time `json:"current_period_start,omitempty"`
	CurrentPeriodEnd   *time.Time `json:"current_period_end,omitempty"`
}

type CreateInvoiceItemInput struct {
	Description string `json:"description" binding:"required"`
	Qty         int    `json:"qty" binding:"required,min=1"`
	UnitPrice   int64  `json:"unit_price" binding:"required,min=0"`
}

type CreateInvoiceInput struct {
	InvoiceKind string                   `json:"invoice_kind,omitempty"`
	PeriodStart time.Time                `json:"period_start" binding:"required"`
	PeriodEnd   time.Time                `json:"period_end" binding:"required"`
	DueDate     time.Time                `json:"due_date" binding:"required"`
	Items       []CreateInvoiceItemInput `json:"items" binding:"required,min=1"`
}

type UpdateInvoiceInput struct {
	PeriodStart *time.Time                `json:"period_start,omitempty"`
	PeriodEnd   *time.Time                `json:"period_end,omitempty"`
	DueDate     *time.Time                `json:"due_date,omitempty"`
	Items       *[]CreateInvoiceItemInput `json:"items,omitempty"`
}

type RejectPaymentInput struct {
	ReviewNote string `json:"review_note" binding:"required"`
}

type UpdatePlanInput struct {
	Name        *string `json:"name,omitempty"`
	PriceIDR    *int64  `json:"price_idr,omitempty"`
	ActiveSlots *int    `json:"active_slots,omitempty"`
	Description *string `json:"description,omitempty"`
	IsActive    *bool   `json:"is_active,omitempty"`
}

type ClientSubscribeInput struct {
	PlanCode string `json:"plan_code" binding:"required"`
}

// ProrationBreakdown menyimpan rincian perhitungan prorata saat upgrade paket di tengah siklus.
type ProrationBreakdown struct {
	OldPlanPriceIDR  int64 `json:"old_plan_price_idr"`
	NewPlanPriceIDR  int64 `json:"new_plan_price_idr"`
	UnusedCreditIDR  int64 `json:"unused_credit_idr"`
	RemainingCostIDR int64 `json:"remaining_cost_idr"`
	AmountDueIDR     int64 `json:"amount_due_idr"`
	RemainingDays    int   `json:"remaining_days"`
	TotalDays        int   `json:"total_days"`
}

type SubscribeCheckoutResult struct {
	Action           string              `json:"action"`
	Subscription     *Subscription       `json:"subscription"`
	Invoice          *Invoice            `json:"invoice,omitempty"`
	Proration        *ProrationBreakdown `json:"proration,omitempty"`
	PaymentURL       string              `json:"payment_url,omitempty"`
	Message          string              `json:"message,omitempty"`
	XenditConfigured bool                `json:"xendit_configured"`
}

// BillingAnalyticsSummary merangkum metrik komersial langganan dan pembelian untuk dashboard admin.
type BillingAnalyticsSummary struct {
	ActiveClients     int   `json:"active_clients"`
	ActiveMRRIDR      int64 `json:"active_mrr_idr"`
	Purchases30d      int   `json:"purchases_30d"`
	Revenue30dIDR     int64 `json:"revenue_30d_idr"`
	ExpiringSoonCount int   `json:"expiring_soon_count"`
}

// BillingMonthlyTrendPoint merepresentasikan satu titik tren pembelian bulanan.
type BillingMonthlyTrendPoint struct {
	MonthKey      string `json:"month_key"`
	Label         string `json:"label"`
	PurchaseCount int    `json:"purchase_count"`
	RevenueIDR    int64  `json:"revenue_idr"`
}

// BillingRecentBuyer merepresentasikan transaksi/aktivasi pembelian klien terbaru.
type BillingRecentBuyer struct {
	OrgID         string    `json:"org_id"`
	OrgName       string    `json:"org_name"`
	PlanName      string    `json:"plan_name,omitempty"`
	AmountIDR     int64     `json:"amount_idr"`
	PurchasedAt   time.Time `json:"purchased_at"`
	Status        string    `json:"status"`
	InvoiceNumber string    `json:"invoice_number,omitempty"`
}

// StaffBillingAnalytics adalah payload analitik komersial untuk admin.
type StaffBillingAnalytics struct {
	Summary      BillingAnalyticsSummary    `json:"summary"`
	MonthlyTrend []BillingMonthlyTrendPoint `json:"monthly_trend"`
	RecentBuyers []BillingRecentBuyer       `json:"recent_buyers"`
}
