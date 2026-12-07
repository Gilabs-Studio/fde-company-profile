package billing

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"

	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/platform/httpx"
	"gilabs.id/portal/api/internal/platform/storage"
	"github.com/gin-gonic/gin"
)

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

// --- Client Endpoints ---

// ClientGetSubscription returns active subscription for current org.
func (h *Handler) ClientGetSubscription(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	sub, err := h.service.GetClientSubscription(c.Request.Context(), orgID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			httpx.Ok[*Subscription](c, nil, nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal mengambil data langganan.", "Failed to fetch subscription.", nil)
		return
	}
	httpx.Ok(c, sub, nil)
}

// ClientListInvoices lists invoices visible to client (sent, paid, void).
func (h *Handler) ClientListInvoices(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	params := httpx.ParsePagination(c)

	invoices, total, err := h.service.ClientListInvoices(c.Request.Context(), orgID, params.PerPage, params.Offset())
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal mengambil daftar tagihan.", "Failed to fetch invoices.", nil)
		return
	}

	meta := httpx.Meta{Page: params.Page, PerPage: params.PerPage, Total: total}
	httpx.Ok(c, invoices, &meta)
}

// ClientGetInvoice returns detailed invoice view for client.
func (h *Handler) ClientGetInvoice(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	invID := c.Param("id")

	inv, err := h.service.ClientGetInvoice(c.Request.Context(), orgID, invID)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound,
				"Tagihan tidak ditemukan.", "Invoice not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal mengambil rincian tagihan.", "Failed to fetch invoice details.", nil)
		return
	}

	httpx.Ok(c, inv, nil)
}

// ClientUploadPayment handles multipart payment proof upload.
func (h *Handler) ClientUploadPayment(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	userID := c.GetString(core.ContextKeyUserID)
	invID := c.Param("id")

	amountStr := c.PostForm("amount")
	amount, err := strconv.ParseInt(amountStr, 10, 64)
	if err != nil || amount <= 0 {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Jumlah pembayaran tidak valid.", "Invalid payment amount.", map[string]string{"amount": "wajib angka positif"})
		return
	}

	fileHeader, err := c.FormFile("proof")
	if err != nil {
		fileHeader, err = c.FormFile("file")
	}
	if err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Berkas bukti pembayaran wajib diunggah.", "Payment proof file is required.", map[string]string{"file": "wajib diunggah"})
		return
	}

	if fileHeader.Size > storage.MaxFileSize {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Ukuran berkas melebihi batas maksimal 5 MB.", "File size exceeds 5 MB limit.", map[string]string{"file": "maksimal 5 MB"})
		return
	}

	file, err := fileHeader.Open()
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal membaca berkas unggahan.", "Failed to read uploaded file.", nil)
		return
	}
	defer file.Close()

	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	payment, err := h.service.UploadPaymentProof(c.Request.Context(), orgID, invID, amount, file, fileHeader.Filename, userID, ip, ua)
	if err != nil {
		if errors.Is(err, storage.ErrInvalidFileType) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Format berkas tidak diizinkan. Gunakan berkas asli PNG, JPG, atau PDF.",
				"Invalid file type. Only authentic PNG, JPG, or PDF files are allowed.",
				map[string]string{"file": "tipe berkas tidak valid"})
			return
		}
		if errors.Is(err, storage.ErrFileTooLarge) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Ukuran berkas melebihi batas 5 MB.", "File size exceeds 5 MB limit.", nil)
			return
		}
		if errors.Is(err, ErrInvalidAmount) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Jumlah pembayaran tidak valid atau melebihi batas maksimum.",
				"Payment amount is invalid or exceeds maximum allowed.", map[string]string{"amount": "jumlah tidak valid"})
			return
		}
		if errors.Is(err, ErrInvoiceExpired) {
			httpx.Error(c, http.StatusBadRequest, "INVOICE_EXPIRED",
				"Tagihan sudah melewati jatuh tempo (kedaluwarsa) dan tidak dapat dibayar.",
				"Invoice has expired and can no longer be paid.", nil)
			return
		}
		if errors.Is(err, ErrInvoiceNotSent) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeBadRequest,
				"Hanya tagihan berstatus sent yang dapat dibayar.",
				"Only sent invoices can receive payment uploads.", nil)
			return
		}
		if errors.Is(err, ErrNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound,
				"Tagihan tidak ditemukan.", "Invoice not found.", nil)
			return
		}

		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal mengunggah bukti pembayaran.", "Failed to upload payment proof.", nil)
		return
	}

	httpx.Created(c, payment)
}

// GetPaymentProof streams payment proof file safely with tenant isolation.
func (h *Handler) GetPaymentProof(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	staffRole := c.GetString(core.ContextKeyStaffRole)
	isStaff := staffRole != ""
	paymentID := c.Param("id")

	rc, mimeType, err := h.service.GetPaymentProof(c.Request.Context(), orgID, paymentID, isStaff)
	if err != nil {
		if errors.Is(err, ErrNotFound) || errors.Is(err, storage.ErrFileNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound,
				"Bukti pembayaran tidak ditemukan.", "Payment proof not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal membaca bukti pembayaran.", "Failed to read payment proof.", nil)
		return
	}
	defer rc.Close()

	c.Header("Content-Type", mimeType)
	c.Header("Content-Disposition", "inline")
	c.Header("X-Content-Type-Options", "nosniff")
	c.Status(http.StatusOK)
	_, _ = io.Copy(c.Writer, rc)
}

// --- Staff Endpoints ---

// StaffListPlans returns all catalog plans.
func (h *Handler) StaffListPlans(c *gin.Context) {
	plans, err := h.service.ListPlans(c.Request.Context(), false)
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal mengambil katalog paket.", "Failed to fetch plans catalog.", nil)
		return
	}
	httpx.Ok(c, plans, nil)
}

// StaffUpdatePlan updates an existing plan.
func (h *Handler) StaffUpdatePlan(c *gin.Context) {
	planID := c.Param("id")
	if planID == "" {
		planID = c.Query("id")
	}

	var input UpdatePlanInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Format data paket tidak valid.", "Invalid plan data format.", nil)
		return
	}

	staffID := c.GetString(core.ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	plan, err := h.service.UpdatePlan(c.Request.Context(), planID, input, staffID, ip, ua)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound,
				"Paket tidak ditemukan.", "Plan not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal memperbarui paket.", "Failed to update plan.", nil)
		return
	}

	httpx.Ok(c, plan, nil)
}

// StaffAssignSubscription sets plan & slots for an organization.
func (h *Handler) StaffAssignSubscription(c *gin.Context) {
	orgID := c.Param("id")
	if orgID == "" {
		orgID = c.Param("orgId")
	}
	var input AssignSubscriptionInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Data langganan tidak valid.", "Invalid subscription payload.", nil)
		return
	}

	staffID := c.GetString(core.ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	sub, err := h.service.AssignSubscription(c.Request.Context(), orgID, input, staffID, ip, ua)
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			fmt.Sprintf("Gagal memasang paket: %v", err), "Failed to assign subscription.", nil)
		return
	}

	httpx.Ok(c, sub, nil)
}

// StaffListInvoices lists all invoices for a specific org or all orgs.
func (h *Handler) StaffListInvoices(c *gin.Context) {
	orgID := c.Param("id")
	if orgID == "" {
		orgID = c.Param("orgId")
	}
	if orgID == "" {
		orgID = c.Query("org_id")
	}

	params := httpx.ParsePagination(c)
	invoices, total, err := h.service.StaffListInvoices(c.Request.Context(), orgID, params.PerPage, params.Offset())
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal mengambil tagihan.", "Failed to fetch invoices.", nil)
		return
	}

	meta := httpx.Meta{Page: params.Page, PerPage: params.PerPage, Total: total}
	httpx.Ok(c, invoices, &meta)
}

// StaffCreateInvoice creates a new draft invoice with line items.
func (h *Handler) StaffCreateInvoice(c *gin.Context) {
	orgID := c.Param("id")
	if orgID == "" {
		orgID = c.Param("orgId")
	}
	var input CreateInvoiceInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Format rincian tagihan tidak valid.", "Invalid invoice payload.", nil)
		return
	}

	staffID := c.GetString(core.ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	inv, err := h.service.CreateInvoice(c.Request.Context(), orgID, input, staffID, ip, ua)
	if err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeBadRequest,
			err.Error(), err.Error(), nil)
		return
	}

	httpx.Created(c, inv)
}

// StaffUpdateInvoice updates a draft invoice.
func (h *Handler) StaffUpdateInvoice(c *gin.Context) {
	invID := c.Param("id")
	var input UpdateInvoiceInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Format data pembaruan tidak valid.", "Invalid update payload.", nil)
		return
	}

	staffID := c.GetString(core.ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	inv, err := h.service.UpdateInvoice(c.Request.Context(), invID, input, staffID, ip, ua)
	if err != nil {
		if errors.Is(err, ErrInvoiceNotDraft) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeBadRequest,
				"Hanya draf tagihan yang dapat diubah.", "Only draft invoices can be edited.", nil)
			return
		}
		if errors.Is(err, ErrNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound,
				"Tagihan tidak ditemukan.", "Invoice not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal memperbarui tagihan.", "Failed to update invoice.", nil)
		return
	}

	httpx.Ok(c, inv, nil)
}

// StaffSendInvoice transitions draft invoice to sent and emails owners.
func (h *Handler) StaffSendInvoice(c *gin.Context) {
	invID := c.Param("id")
	staffID := c.GetString(core.ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	inv, err := h.service.SendInvoice(c.Request.Context(), invID, staffID, ip, ua)
	if err != nil {
		if errors.Is(err, ErrInvoiceNotDraft) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeBadRequest,
				"Hanya draf yang dapat diterbitkan.", "Only draft invoices can be sent.", nil)
			return
		}
		if errors.Is(err, ErrNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound,
				"Tagihan tidak ditemukan.", "Invoice not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal menerbitkan tagihan.", "Failed to send invoice.", nil)
		return
	}

	httpx.Ok(c, inv, nil)
}

// StaffVoidInvoice marks invoice as void.
func (h *Handler) StaffVoidInvoice(c *gin.Context) {
	invID := c.Param("id")
	staffID := c.GetString(core.ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	inv, err := h.service.VoidInvoice(c.Request.Context(), invID, staffID, ip, ua)
	if err != nil {
		if errors.Is(err, ErrCannotVoidPaid) || errors.Is(err, ErrCannotVoidActive) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeBadRequest,
				"Tagihan yang sudah dibayar atau memiliki pembayaran terkonfirmasi tidak dapat dibatalkan.",
				"Invoices with confirmed payments cannot be voided.", nil)
			return
		}
		if errors.Is(err, ErrNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound,
				"Tagihan tidak ditemukan.", "Invoice not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal membatalkan tagihan.", "Failed to void invoice.", nil)
		return
	}

	httpx.Ok(c, inv, nil)
}

// StaffListPayments returns payments review queue.
func (h *Handler) StaffListPayments(c *gin.Context) {
	status := c.Query("status")
	if status == "" {
		status = PaymentStatusPending
	}

	params := httpx.ParsePagination(c)
	payments, total, err := h.service.StaffListPayments(c.Request.Context(), status, params.PerPage, params.Offset())
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal mengambil antrean pembayaran.", "Failed to fetch payments review queue.", nil)
		return
	}

	meta := httpx.Meta{Page: params.Page, PerPage: params.PerPage, Total: total}
	httpx.Ok(c, payments, &meta)
}

// StaffConfirmPayment confirms payment and extends subscription.
func (h *Handler) StaffConfirmPayment(c *gin.Context) {
	paymentID := c.Param("id")
	staffUserVal, _ := c.Get(core.ContextKeyUser)
	reviewerSnapshot := "Staf Internal"
	if staffUser, ok := staffUserVal.(*core.User); ok && staffUser != nil {
		reviewerSnapshot = fmt.Sprintf("%s (%s)", staffUser.Name, staffUser.Email)
	}

	staffID := c.GetString(core.ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	payment, err := h.service.ConfirmPayment(c.Request.Context(), paymentID, reviewerSnapshot, staffID, ip, ua)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound,
				"Pembayaran tidak ditemukan.", "Payment not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal mengonfirmasi pembayaran.", "Failed to confirm payment.", nil)
		return
	}

	httpx.Ok(c, payment, nil)
}

// StaffRejectPayment rejects payment with mandatory review note.
func (h *Handler) StaffRejectPayment(c *gin.Context) {
	paymentID := c.Param("id")
	var input RejectPaymentInput
	if err := c.ShouldBindJSON(&input); err != nil || strings.TrimSpace(input.ReviewNote) == "" {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Catatan alasan penolakan wajib diisi.", "Review note is required.", map[string]string{"review_note": "wajib diisi"})
		return
	}

	staffUserVal, _ := c.Get(core.ContextKeyUser)
	reviewerSnapshot := "Staf Internal"
	if staffUser, ok := staffUserVal.(*core.User); ok && staffUser != nil {
		reviewerSnapshot = fmt.Sprintf("%s (%s)", staffUser.Name, staffUser.Email)
	}

	staffID := c.GetString(core.ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	payment, err := h.service.RejectPayment(c.Request.Context(), paymentID, input.ReviewNote, reviewerSnapshot, staffID, ip, ua)
	if err != nil {
		if errors.Is(err, ErrNoteRequired) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Catatan penolakan wajib diisi.", "Review note is required.", map[string]string{"review_note": "wajib diisi"})
			return
		}
		if errors.Is(err, ErrNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound,
				"Pembayaran tidak ditemukan.", "Payment not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal menolak pembayaran.", "Failed to reject payment.", nil)
		return
	}

	httpx.Ok(c, payment, nil)
}

// PublicListPlans returns active subscription plans for the public landing page.
func (h *Handler) PublicListPlans(c *gin.Context) {
	plans, err := h.service.ListPlans(c.Request.Context(), true)
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal mengambil katalog paket.", "Failed to fetch plans catalog.", nil)
		return
	}
	c.Header("Cache-Control", "public, max-age=60, stale-while-revalidate=300")
	httpx.Ok(c, plans, nil)
}

// ClientSubscribe initiates a client subscription checkout and optional Xendit invoice link.
func (h *Handler) ClientSubscribe(c *gin.Context) {
	var input ClientSubscribeInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Kode paket wajib dipilih.", "Plan code is required.", map[string]string{"plan_code": "wajib diisi"})
		return
	}

	orgID := c.GetString(core.ContextKeyOrgID)
	userID := c.GetString(core.ContextKeyUserID)
	payerEmail := ""
	if userVal, ok := c.Get(core.ContextKeyUser); ok {
		if u, ok := userVal.(*core.User); ok && u != nil {
			payerEmail = u.Email
		}
	}

	result, err := h.service.SubscribeAndCheckout(
		c.Request.Context(), orgID, input.PlanCode, payerEmail, userID, c.ClientIP(), c.Request.UserAgent(),
	)
	if err != nil {
		if errors.Is(err, ErrSamePlan) {
			httpx.Error(c, http.StatusBadRequest, "SAME_PLAN",
				"Anda sudah berlangganan paket ini.", "You are already subscribed to this plan.", nil)
			return
		}
		if errors.Is(err, ErrNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound,
				"Paket langganan tidak ditemukan.", "Subscription plan not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal memproses langganan.", "Failed to initiate subscription checkout.", nil)
		return
	}

	httpx.Created(c, result)
}

// ClientCancelSubscription schedules cancellation of an active subscription at the end of the current period.
func (h *Handler) ClientCancelSubscription(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	userID := c.GetString(core.ContextKeyUserID)

	sub, err := h.service.ScheduleCancelSubscription(
		c.Request.Context(), orgID, userID, c.ClientIP(), c.Request.UserAgent(),
	)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound,
				"Langganan tidak ditemukan.", "Subscription not found.", nil)
			return
		}
		if errors.Is(err, ErrNoActiveSubscription) {
			httpx.Error(c, http.StatusBadRequest, "NO_ACTIVE_SUBSCRIPTION",
				"Hanya langganan aktif yang dapat dijadwalkan pembatalannya.", "Only active subscriptions can be scheduled for cancellation.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal menjadwalkan pembatalan langganan.", "Failed to schedule subscription cancellation.", nil)
		return
	}

	httpx.Ok(c, sub, nil)
}

// ClientClearScheduledChange clears any pending scheduled downgrade or cancellation at period end.
func (h *Handler) ClientClearScheduledChange(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	userID := c.GetString(core.ContextKeyUserID)

	sub, err := h.service.ClearScheduledSubscriptionChange(
		c.Request.Context(), orgID, userID, c.ClientIP(), c.Request.UserAgent(),
	)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound,
				"Langganan tidak ditemukan.", "Subscription not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal membatalkan jadwal perubahan langganan.", "Failed to clear scheduled subscription change.", nil)
		return
	}

	httpx.Ok(c, sub, nil)
}

// ClientCreateXenditPayment creates or returns a hosted Xendit checkout URL for a sent invoice.
func (h *Handler) ClientCreateXenditPayment(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	userID := c.GetString(core.ContextKeyUserID)
	invID := c.Param("id")

	payerEmail := ""
	if userVal, ok := c.Get(core.ContextKeyUser); ok {
		if u, ok := userVal.(*core.User); ok && u != nil {
			payerEmail = u.Email
		}
	}

	xenditID, paymentURL, err := h.service.CreateXenditPaymentLink(
		c.Request.Context(), orgID, invID, payerEmail, userID, c.ClientIP(), c.Request.UserAgent(),
	)
	if err != nil {
		if errors.Is(err, ErrXenditNotConfigured) {
			httpx.Error(c, http.StatusServiceUnavailable, "XENDIT_NOT_CONFIGURED",
				"Pembayaran otomatis Xendit belum dikonfigurasi. Silakan unggah bukti transfer manual.",
				"Xendit payment gateway is not configured.", nil)
			return
		}
		if errors.Is(err, ErrInvalidAmount) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Jumlah pembayaran tidak valid atau melebihi batas maksimum.",
				"Payment amount is invalid or exceeds maximum allowed.", map[string]string{"amount": "jumlah tidak valid"})
			return
		}
		if errors.Is(err, ErrInvoiceExpired) {
			httpx.Error(c, http.StatusBadRequest, "INVOICE_EXPIRED",
				"Tagihan sudah melewati jatuh tempo (kedaluwarsa) dan tidak dapat dibayar.",
				"Invoice has expired and can no longer be paid.", nil)
			return
		}
		if errors.Is(err, ErrInvoiceNotSent) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeBadRequest,
				"Hanya tagihan berstatus sent yang dapat dibayar.",
				"Only sent invoices can be paid.", nil)
			return
		}
		if errors.Is(err, ErrNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound,
				"Tagihan tidak ditemukan.", "Invoice not found.", nil)
			return
		}
		httpx.Error(c, http.StatusBadGateway, httpx.ErrCodeInternal,
			"Gagal membuat tautan pembayaran Xendit.", "Failed to create Xendit payment link.", nil)
		return
	}

	httpx.Ok(c, gin.H{
		"xendit_invoice_id": xenditID,
		"payment_url":       paymentURL,
	}, nil)
}

type xenditWebhookPayload struct {
	ID         string `json:"id"`
	EventID    string `json:"event_id"`
	ExternalID string `json:"external_id"`
	Status     string `json:"status"`
	Amount     int64  `json:"amount"`
}

// XenditWebhook handles payment callbacks from Xendit.
func (h *Handler) XenditWebhook(c *gin.Context) {
	token := c.GetHeader("x-callback-token")
	if !h.service.VerifyXenditWebhook(token) {
		httpx.Error(c, http.StatusForbidden, httpx.ErrCodeForbidden,
			"Token callback Xendit tidak valid.", "Invalid Xendit callback token.", nil)
		return
	}

	rawBody, err := io.ReadAll(io.LimitReader(c.Request.Body, 1<<20))
	if err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeBadRequest,
			"Gagal membaca payload webhook.", "Failed to read webhook body.", nil)
		return
	}

	var payload xenditWebhookPayload
	if err := json.Unmarshal(rawBody, &payload); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Format payload webhook tidak valid.", "Invalid JSON webhook payload.", nil)
		return
	}

	eventID := payload.EventID
	if eventID == "" {
		eventID = payload.ID
	}

	result, err := h.service.HandleXenditWebhook(
		c.Request.Context(),
		eventID,
		payload.ExternalID,
		payload.ID,
		payload.Status,
		payload.Amount,
		rawBody,
	)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			httpx.Ok(c, gin.H{"status": "invoice_not_found"}, nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal memproses webhook Xendit.", "Failed to process Xendit webhook.", nil)
		return
	}

	httpx.Ok(c, gin.H{"status": result}, nil)
}

func reviewerSnapshotFromContext(c *gin.Context) string {
	snapshot := "Staf Internal"
	if v, ok := c.Get(core.ContextKeyUser); ok {
		if u, ok := v.(*core.User); ok && u != nil {
			snapshot = fmt.Sprintf("%s (%s)", u.Name, u.Email)
		}
	}
	return snapshot
}

// StaffListClientOverviews returns clients sorted by paid status and remaining subscription time with pagination.
func (h *Handler) StaffListClientOverviews(c *gin.Context) {
	p := httpx.ParsePagination(c)
	statusFilter := c.Query("status")
	items, total, err := h.service.StaffListClientOverviewsPaginated(
		c.Request.Context(), statusFilter, p.Query, p.Page, p.PerPage,
	)
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal memuat daftar klien.", "Failed to load client overview.", nil)
		return
	}
	meta := httpx.Meta{Page: p.Page, PerPage: p.PerPage, Total: total}
	httpx.Ok(c, items, &meta)
}

// StaffGetBillingAnalytics returns admin-only billing metrics, purchase trend, and recent buyers.
func (h *Handler) StaffGetBillingAnalytics(c *gin.Context) {
	data, err := h.service.GetStaffBillingAnalytics(c.Request.Context())
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal memuat analitik pembelian.", "Failed to load billing analytics.", nil)
		return
	}
	httpx.Ok(c, data, nil)
}

// StaffApproveSubscription approves the pending payment or subscription of an org.
func (h *Handler) StaffApproveSubscription(c *gin.Context) {
	orgID := c.Param("id")
	sub, err := h.service.ApproveOrgSubscription(
		c.Request.Context(), orgID, reviewerSnapshotFromContext(c),
		c.GetString(core.ContextKeyUserID), c.ClientIP(), c.Request.UserAgent(),
	)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound,
				"Langganan tidak ditemukan.", "Subscription not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal menyetujui langganan.", "Failed to approve subscription.", nil)
		return
	}
	httpx.Ok(c, sub, nil)
}

// StaffRejectSubscription rejects the pending payment or subscription of an org.
func (h *Handler) StaffRejectSubscription(c *gin.Context) {
	orgID := c.Param("id")
	var input RejectPaymentInput
	if err := c.ShouldBindJSON(&input); err != nil || strings.TrimSpace(input.ReviewNote) == "" {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Catatan alasan penolakan wajib diisi.", "Review note is required.", map[string]string{"review_note": "wajib diisi"})
		return
	}
	err := h.service.RejectOrgSubscription(
		c.Request.Context(), orgID, input.ReviewNote, reviewerSnapshotFromContext(c),
		c.GetString(core.ContextKeyUserID), c.ClientIP(), c.Request.UserAgent(),
	)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound,
				"Langganan tidak ditemukan.", "Subscription not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal menolak langganan.", "Failed to reject subscription.", nil)
		return
	}
	httpx.Ok(c, gin.H{"message": "ok"}, nil)
}
