package maintenance

import (
	"errors"
	"net/http"
	"strconv"

	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/platform/httpx"
	"github.com/gin-gonic/gin"
)

type Handler struct {
	svc *Service
}

func NewHandler(svc *Service) *Handler {
	return &Handler{svc: svc}
}

func getActorInfo(c *gin.Context) (userID, email, name string) {
	userID = c.GetString(core.ContextKeyUserID)
	name = "Pengguna GiLabs"
	if uVal, exists := c.Get(core.ContextKeyUser); exists && uVal != nil {
		if u, ok := uVal.(*core.User); ok {
			email = u.Email
			if u.Name != "" {
				name = u.Name
			}
		}
	}
	return userID, email, name
}

func (h *Handler) handleServiceError(c *gin.Context, err error, fallbackID, fallbackEN string) {
	switch {
	case errors.Is(err, ErrNotFound):
		httpx.NotFound(c, httpx.ErrCodeNotFound, "Data tidak ditemukan.", "Record not found.")
	case errors.Is(err, ErrOwnerRequired):
		httpx.Error(c, http.StatusForbidden, httpx.ErrCodeForbidden,
			"Hanya pemilik organisasi yang dapat menyetujui penawaran dan menerbitkan tagihan.",
			"Only the organization owner can approve quotes and issue invoices.", nil)
	case errors.Is(err, ErrDuplicateDeployReq):
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Pengajuan deploy untuk project ini sudah ada.",
			"A deploy request for this project already exists.", nil)
	case errors.Is(err, ErrInvalidTransition):
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Status pengajuan tidak mendukung tindakan ini.",
			"Current request status does not allow this action.", nil)
	case errors.Is(err, ErrReadinessIncomplete):
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Checklist kesiapan produksi belum lengkap (4/4 wajib tercentang).",
			"Production readiness checklist is incomplete.", nil)
	case errors.Is(err, ErrInvoiceUnpaid):
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Tagihan belum lunas. Selesaikan pembayaran sebelum mengaktifkan aplikasi.",
			"Invoice is not paid yet.", nil)
	case errors.Is(err, ErrServerInUse):
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Masih ada aplikasi aktif di VPS ini. Pindahkan aplikasi terlebih dahulu.",
			"Active applications are still assigned to this VPS.", nil)
	case errors.Is(err, ErrInvalidInput):
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Data yang dikirim tidak lengkap atau tidak valid.",
			"Invalid or incomplete request payload.", nil)
	default:
		httpx.InternalServerError(c, fallbackID, fallbackEN)
	}
}

// --- Catalog ---

func (h *Handler) ListTiers(c *gin.Context) {
	c.Header("Cache-Control", "public, max-age=300, stale-while-revalidate=600")
	httpx.Ok(c, GetTierCatalog(), nil)
}

// --- Client Endpoints ---

func (h *Handler) ClientSummary(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	summary, err := h.svc.GetClientSummary(c.Request.Context(), orgID)
	if err != nil {
		httpx.InternalServerError(c, "Gagal memuat ringkasan aplikasi.", "Failed to load maintenance summary.")
		return
	}
	httpx.Ok(c, summary, nil)
}

func (h *Handler) ClientListApps(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	p := httpx.ParsePagination(c)
	items, total, err := h.svc.ListClientApps(c.Request.Context(), orgID, p.Offset(), p.PerPage)
	if err != nil {
		httpx.InternalServerError(c, "Gagal memuat daftar aplikasi.", "Failed to load applications.")
		return
	}
	httpx.Ok(c, items, &httpx.Meta{Page: p.Page, PerPage: p.PerPage, Total: total})
}

func (h *Handler) ClientGetApp(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	item, err := h.svc.GetClientApp(c.Request.Context(), orgID, id)
	if err != nil {
		h.handleServiceError(c, err, "Gagal memuat detail aplikasi.", "Failed to load application detail.")
		return
	}
	httpx.Ok(c, item, nil)
}

func (h *Handler) ClientListDeployRequests(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	p := httpx.ParsePagination(c)
	items, total, err := h.svc.ListClientDeployRequests(c.Request.Context(), orgID, p.Offset(), p.PerPage)
	if err != nil {
		httpx.InternalServerError(c, "Gagal memuat daftar pengajuan deploy.", "Failed to load deploy requests.")
		return
	}
	httpx.Ok(c, items, &httpx.Meta{Page: p.Page, PerPage: p.PerPage, Total: total})
}

func (h *Handler) ClientCreateDeployRequest(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	userID, _, actorName := getActorInfo(c)

	var input CreateDeployRequestInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Nama aplikasi wajib diisi.", "Application name is required.", nil)
		return
	}

	res, err := h.svc.CreateDeployRequest(c.Request.Context(), orgID, userID, actorName, input, c.ClientIP(), c.Request.UserAgent())
	if err != nil {
		h.handleServiceError(c, err, "Gagal mengirim pengajuan deploy.", "Failed to create deploy request.")
		return
	}
	httpx.Created(c, res)
}

func (h *Handler) ClientApproveDeployRequest(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	userID, email, actorName := getActorInfo(c)
	clientRole := c.GetString(core.ContextKeyClientRole)
	staffRole := c.GetString(core.ContextKeyStaffRole)

	res, err := h.svc.ApproveDeployQuote(c.Request.Context(), orgID, id, userID, email, actorName, clientRole, staffRole, c.ClientIP(), c.Request.UserAgent())
	if err != nil {
		h.handleServiceError(c, err, "Gagal menyetujui penawaran deploy.", "Failed to approve deploy quote.")
		return
	}
	httpx.Ok(c, res, nil)
}

func (h *Handler) ClientCancelDeployRequest(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	userID, _, _ := getActorInfo(c)

	res, err := h.svc.CancelDeployRequest(c.Request.Context(), orgID, id, userID, c.ClientIP(), c.Request.UserAgent())
	if err != nil {
		h.handleServiceError(c, err, "Gagal membatalkan pengajuan deploy.", "Failed to cancel deploy request.")
		return
	}
	httpx.Ok(c, res, nil)
}

// --- Staff Endpoints ---

func (h *Handler) StaffSummary(c *gin.Context) {
	summary, err := h.svc.GetStaffSummary(c.Request.Context())
	if err != nil {
		httpx.InternalServerError(c, "Gagal memuat ringkasan maintenance.", "Failed to load staff maintenance summary.")
		return
	}
	httpx.Ok(c, summary, nil)
}

func (h *Handler) StaffListApps(c *gin.Context) {
	p := httpx.ParsePagination(c)
	expiringDays, _ := strconv.Atoi(c.Query("expiring_days"))
	items, total, err := h.svc.ListStaffApps(c.Request.Context(), AppFilter{
		OrgID:        c.Query("org_id"),
		Query:        c.Query("q"),
		HealthStatus: c.Query("health"),
		ExpiringDays: expiringDays,
		Offset:       p.Offset(),
		Limit:        p.PerPage,
	})
	if err != nil {
		httpx.InternalServerError(c, "Gagal memuat inventaris aplikasi.", "Failed to load app inventory.")
		return
	}
	httpx.Ok(c, items, &httpx.Meta{Page: p.Page, PerPage: p.PerPage, Total: total})
}

func (h *Handler) StaffGetApp(c *gin.Context) {
	id := c.Param("id")
	item, err := h.svc.GetStaffApp(c.Request.Context(), id)
	if err != nil {
		h.handleServiceError(c, err, "Aplikasi tidak ditemukan.", "Application not found.")
		return
	}
	httpx.Ok(c, item, nil)
}

func (h *Handler) StaffCreateApp(c *gin.Context) {
	staffID, _, _ := getActorInfo(c)
	var input CreateAppInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Organisasi dan nama aplikasi wajib diisi.", "Organization and application name are required.", nil)
		return
	}
	item, err := h.svc.CreateStaffApp(c.Request.Context(), staffID, input, c.ClientIP(), c.Request.UserAgent())
	if err != nil {
		h.handleServiceError(c, err, "Gagal menambah aplikasi.", "Failed to create application.")
		return
	}
	httpx.Created(c, item)
}

func (h *Handler) StaffUpdateApp(c *gin.Context) {
	staffID, _, _ := getActorInfo(c)
	id := c.Param("id")
	var input UpdateAppInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Payload pembaruan aplikasi tidak valid.", "Invalid app update payload.", nil)
		return
	}
	item, err := h.svc.UpdateStaffApp(c.Request.Context(), id, staffID, input, c.ClientIP(), c.Request.UserAgent())
	if err != nil {
		h.handleServiceError(c, err, "Gagal memperbarui aplikasi.", "Failed to update application.")
		return
	}
	httpx.Ok(c, item, nil)
}

func (h *Handler) StaffLogAppUpdate(c *gin.Context) {
	staffID, _, actorName := getActorInfo(c)
	appID := c.Param("id")
	var input CreateUpdateLogInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Jenis pembaruan dan ringkasan wajib diisi.", "Update kind and summary are required.", nil)
		return
	}
	item, err := h.svc.LogAppUpdate(c.Request.Context(), appID, staffID, actorName, input, c.ClientIP(), c.Request.UserAgent())
	if err != nil {
		h.handleServiceError(c, err, "Gagal mencatat log pembaruan.", "Failed to create update log.")
		return
	}
	httpx.Created(c, item)
}

func (h *Handler) StaffListDeployRequests(c *gin.Context) {
	p := httpx.ParsePagination(c)
	items, total, err := h.svc.ListStaffDeployRequests(c.Request.Context(), DeployRequestFilter{
		OrgID:  c.Query("org_id"),
		Status: c.Query("status"),
		Offset: p.Offset(),
		Limit:  p.PerPage,
	})
	if err != nil {
		httpx.InternalServerError(c, "Gagal memuat daftar pengajuan deploy.", "Failed to load deploy requests.")
		return
	}
	httpx.Ok(c, items, &httpx.Meta{Page: p.Page, PerPage: p.PerPage, Total: total})
}

func (h *Handler) StaffUpdateDeployReadiness(c *gin.Context) {
	staffID, _, _ := getActorInfo(c)
	id := c.Param("id")
	var input UpdateReadinessInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Payload checklist kesiapan tidak valid.", "Invalid readiness checklist payload.", nil)
		return
	}
	item, err := h.svc.UpdateDeployReadiness(c.Request.Context(), id, staffID, input, c.ClientIP(), c.Request.UserAgent())
	if err != nil {
		h.handleServiceError(c, err, "Gagal memperbarui checklist kesiapan.", "Failed to update readiness checklist.")
		return
	}
	httpx.Ok(c, item, nil)
}

func (h *Handler) StaffSubmitDeployQuote(c *gin.Context) {
	staffID, _, staffName := getActorInfo(c)
	id := c.Param("id")
	var input SubmitDeployQuoteInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Paket penawaran maintenance wajib dipilih.", "Quoted maintenance tier is required.", nil)
		return
	}
	item, err := h.svc.SubmitDeployQuote(c.Request.Context(), id, staffID, staffName, input, c.ClientIP(), c.Request.UserAgent())
	if err != nil {
		h.handleServiceError(c, err, "Gagal mengirim penawaran deploy.", "Failed to submit deploy quote.")
		return
	}
	httpx.Ok(c, item, nil)
}

func (h *Handler) StaffRejectDeployRequest(c *gin.Context) {
	staffID, _, staffName := getActorInfo(c)
	id := c.Param("id")
	var input RejectDeployRequestInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Alasan penolakan wajib diisi.", "Rejection reason is required.", nil)
		return
	}
	item, err := h.svc.RejectDeployRequest(c.Request.Context(), id, staffID, staffName, input, c.ClientIP(), c.Request.UserAgent())
	if err != nil {
		h.handleServiceError(c, err, "Gagal menolak pengajuan deploy.", "Failed to reject deploy request.")
		return
	}
	httpx.Ok(c, item, nil)
}

func (h *Handler) StaffActivateDeployRequest(c *gin.Context) {
	staffID, _, staffName := getActorInfo(c)
	id := c.Param("id")
	var input ActivateDeployRequestInput
	if c.Request.ContentLength > 0 {
		if err := c.ShouldBindJSON(&input); err != nil {
			httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
				"Payload aktivasi aplikasi tidak valid.", "Invalid activation payload.", nil)
			return
		}
	}
	appView, err := h.svc.ActivateDeployRequest(c.Request.Context(), id, staffID, staffName, input, c.ClientIP(), c.Request.UserAgent())
	if err != nil {
		h.handleServiceError(c, err, "Gagal mengaktifkan aplikasi.", "Failed to activate application.")
		return
	}
	httpx.Ok(c, appView, nil)
}

// --- Engineer VPS Endpoints ---

func (h *Handler) StaffListServers(c *gin.Context) {
	items, err := h.svc.ListServers(c.Request.Context())
	if err != nil {
		httpx.InternalServerError(c, "Gagal memuat daftar VPS.", "Failed to load VPS list.")
		return
	}
	httpx.Ok(c, items, nil)
}

func (h *Handler) StaffCreateServer(c *gin.Context) {
	staffID, _, _ := getActorInfo(c)
	var input CreateServerInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Nama VPS wajib diisi.", "Server name is required.", nil)
		return
	}
	srv, err := h.svc.CreateServer(c.Request.Context(), staffID, input, c.ClientIP(), c.Request.UserAgent())
	if err != nil {
		h.handleServiceError(c, err, "Gagal menambah VPS.", "Failed to create VPS.")
		return
	}
	httpx.Created(c, srv)
}

func (h *Handler) StaffUpdateServer(c *gin.Context) {
	staffID, _, _ := getActorInfo(c)
	id := c.Param("id")
	var input UpdateServerInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Payload pembaruan VPS tidak valid.", "Invalid VPS update payload.", nil)
		return
	}
	srv, err := h.svc.UpdateServer(c.Request.Context(), id, staffID, input, c.ClientIP(), c.Request.UserAgent())
	if err != nil {
		h.handleServiceError(c, err, "Gagal memperbarui VPS.", "Failed to update VPS.")
		return
	}
	httpx.Ok(c, srv, nil)
}

func (h *Handler) StaffDeleteServer(c *gin.Context) {
	staffID, _, _ := getActorInfo(c)
	id := c.Param("id")
	if err := h.svc.DeleteServer(c.Request.Context(), id, staffID, c.ClientIP(), c.Request.UserAgent()); err != nil {
		h.handleServiceError(c, err, "Gagal menghapus VPS.", "Failed to delete VPS.")
		return
	}
	httpx.Ok(c, gin.H{"deleted": true}, nil)
}

func (h *Handler) ClientListAppUpdates(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	appID := c.Param("id")
	p := httpx.ParsePagination(c)
	items, total, err := h.svc.ListClientAppUpdates(c.Request.Context(), orgID, appID, p.Offset(), p.PerPage)
	if err != nil {
		h.handleServiceError(c, err, "Gagal memuat riwayat pembaruan.", "Failed to load update logs.")
		return
	}
	httpx.Ok(c, items, &httpx.Meta{Page: p.Page, PerPage: p.PerPage, Total: total})
}

func (h *Handler) StaffListAppUpdates(c *gin.Context) {
	appID := c.Param("id")
	p := httpx.ParsePagination(c)
	items, total, err := h.svc.ListStaffAppUpdates(c.Request.Context(), appID, p.Offset(), p.PerPage)
	if err != nil {
		h.handleServiceError(c, err, "Gagal memuat riwayat pembaruan.", "Failed to load update logs.")
		return
	}
	httpx.Ok(c, items, &httpx.Meta{Page: p.Page, PerPage: p.PerPage, Total: total})
}

func (h *Handler) ClientCreateAppTicket(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	userID, _, actorName := getActorInfo(c)
	appID := c.Param("id")
	var input CreateAppTicketInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Jenis laporan dan judul wajib diisi.", "Ticket kind and title are required.", nil)
		return
	}
	item, err := h.svc.CreateClientAppTicket(c.Request.Context(), orgID, appID, userID, actorName, input, c.ClientIP(), c.Request.UserAgent())
	if err != nil {
		h.handleServiceError(c, err, "Gagal mengirim laporan aplikasi.", "Failed to submit application ticket.")
		return
	}
	httpx.Created(c, item)
}

func (h *Handler) ClientListAppTickets(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	appID := c.Param("id")
	p := httpx.ParsePagination(c)
	items, total, err := h.svc.ListClientAppTickets(c.Request.Context(), orgID, appID, p.Offset(), p.PerPage)
	if err != nil {
		h.handleServiceError(c, err, "Gagal memuat daftar laporan.", "Failed to load application tickets.")
		return
	}
	httpx.Ok(c, items, &httpx.Meta{Page: p.Page, PerPage: p.PerPage, Total: total})
}

func (h *Handler) StaffListAppTickets(c *gin.Context) {
	p := httpx.ParsePagination(c)
	items, total, err := h.svc.ListStaffAppTickets(c.Request.Context(), AppTicketFilter{
		OrgID:  c.Query("org_id"),
		AppID:  c.Query("app_id"),
		Status: c.Query("status"),
		Offset: p.Offset(),
		Limit:  p.PerPage,
	})
	if err != nil {
		httpx.InternalServerError(c, "Gagal memuat inbox tiket aplikasi.", "Failed to load application tickets.")
		return
	}
	httpx.Ok(c, items, &httpx.Meta{Page: p.Page, PerPage: p.PerPage, Total: total})
}

func (h *Handler) StaffResolveAppTicket(c *gin.Context) {
	staffID, _, actorName := getActorInfo(c)
	ticketID := c.Param("id")
	var input ResolveAppTicketInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Catatan penyelesaian wajib diisi.", "Resolution summary is required.", nil)
		return
	}
	result, err := h.svc.ResolveStaffAppTicket(c.Request.Context(), ticketID, staffID, actorName, input, c.ClientIP(), c.Request.UserAgent())
	if err != nil {
		h.handleServiceError(c, err, "Gagal menyelesaikan tiket aplikasi.", "Failed to resolve application ticket.")
		return
	}
	httpx.Ok(c, result, nil)
}
