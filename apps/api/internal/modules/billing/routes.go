package billing

import (
	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/platform/storage"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// RegisterRoutes registers client and staff billing HTTP endpoints under the given router group (e.g., /api/v1).
func (m *Module) RegisterRoutes(rg *gin.RouterGroup, db *gorm.DB) {
	repo := NewRepository(db)
	store := storage.GetDefaultStorage()

	coreRepo := core.NewRepository(db)
	coreAudit := core.NewAuditRecorder(db, nil)
	coreNumbering := core.NewNumberingService(db)
	coreOrgs := core.NewOrgsService(db)
	notifier := core.GetDefaultNotifier(db)
	coreSvc := core.GetDefaultService(db)

	svc := NewService(repo, store, coreOrgs, coreNumbering, coreAudit, coreRepo, notifier)
	core.RegisterMaintenanceBillingHooks(svc.IssueMaintenanceQuoteInvoice, svc.GetInvoiceStatusForOrg)
	core.RegisterMaintenanceBillingBatchChecker(svc.GetInvoiceStatusesBatch)
	h := NewHandler(svc)

	authMW := core.RequireAuth(coreSvc)
	staffMW := core.RequireStaff()
	billingPermMW := core.RequirePermission(core.PermBillingManage)

	// --- Public Billing Routes ---
	rg.GET("/billing/plans", h.PublicListPlans)
	rg.POST("/billing/webhooks/xendit", h.XenditWebhook)

	// --- Client Billing Routes ---
	clientBilling := rg.Group("/billing", authMW)
	{
		// Unduh bukti bayar (dibuka untuk pemilik org atau staf)
		clientBilling.GET("/payments/:id/proof", h.GetPaymentProof)

		// Rute spesifik organisasi klien
		clientOrg := clientBilling.Group("", core.RequireOrg(), billingPermMW)
		{
			clientOrg.GET("/subscription", h.ClientGetSubscription)
			clientOrg.POST("/subscribe", h.ClientSubscribe)
			clientOrg.POST("/subscription/cancel", h.ClientCancelSubscription)
			clientOrg.DELETE("/subscription/scheduled-change", h.ClientClearScheduledChange)
			clientOrg.GET("/invoices", h.ClientListInvoices)
			clientOrg.GET("/invoices/:id", h.ClientGetInvoice)
			clientOrg.POST("/invoices/:id/payments", h.ClientUploadPayment)
			clientOrg.POST("/invoices/:id/xendit", h.ClientCreateXenditPayment)
		}
	}

	// --- Staff Billing Routes ---
	staffBilling := rg.Group("/staff", authMW, staffMW)
	{
		// Manajemen katalog paket
		staffBilling.GET("/billing/plans", h.StaffListPlans)
		staffBilling.PATCH("/billing/plans", h.StaffUpdatePlan)
		staffBilling.PATCH("/billing/plans/:id", h.StaffUpdatePlan)

		// Manajemen langganan per organisasi
		staffBilling.PUT("/orgs/:id/subscription", h.StaffAssignSubscription)
		staffBilling.GET("/billing/clients", h.StaffListClientOverviews)
		staffBilling.GET("/billing/analytics", billingPermMW, h.StaffGetBillingAnalytics)
		staffBilling.POST("/orgs/:id/subscription/approve", h.StaffApproveSubscription)
		staffBilling.POST("/orgs/:id/subscription/reject", h.StaffRejectSubscription)

		// Manajemen invoice per organisasi
		staffBilling.GET("/orgs/:id/invoices", h.StaffListInvoices)
		staffBilling.POST("/orgs/:id/invoices", h.StaffCreateInvoice)

		// Aksi pada invoice spesifik
		staffBilling.PATCH("/invoices/:id", h.StaffUpdateInvoice)
		staffBilling.POST("/invoices/:id/send", h.StaffSendInvoice)
		staffBilling.POST("/invoices/:id/void", h.StaffVoidInvoice)

		// Antrean pembayaran dan tinjauan
		staffBilling.GET("/payments", h.StaffListPayments)
		staffBilling.POST("/payments/:id/confirm", h.StaffConfirmPayment)
		staffBilling.POST("/payments/:id/reject", h.StaffRejectPayment)
	}
}
