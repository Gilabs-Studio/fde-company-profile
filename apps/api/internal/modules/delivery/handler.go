package delivery

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"
	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/platform/httpx"
)

type Handler struct {
	svc Service
}

func NewHandler(svc Service) *Handler {
	return &Handler{svc: svc}
}

func getStaffName(c *gin.Context) string {
	if uVal, exists := c.Get(core.ContextKeyUser); exists && uVal != nil {
		if user, ok := uVal.(*core.User); ok {
			return user.Name
		}
	}
	return "Staf GiLabs"
}

// List handles GET /releases for clients.
func (h *Handler) List(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	if orgID == "" {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeBadRequest,
			"Konteks organisasi aktif diperlukan.",
			"Active organization context required.",
			nil,
		)
		return
	}

	pagination := httpx.ParsePagination(c)
	releases, total, err := h.svc.ListReleases(c.Request.Context(), orgID, false, pagination.Offset(), pagination.PerPage)
	if err != nil {
		httpx.InternalServerError(c, "Gagal mengambil daftar catatan rilis.", "Failed to fetch release notes.")
		return
	}

	meta := &httpx.Meta{
		Page:    pagination.Page,
		PerPage: pagination.PerPage,
		Total:   total,
	}

	httpx.Ok(c, releases, meta)
}

// Get handles GET /releases/:id for clients.
func (h *Handler) Get(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")

	release, err := h.svc.GetRelease(c.Request.Context(), orgID, id, false)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			httpx.NotFound(c, httpx.ErrCodeNotFound,
				"Catatan rilis tidak ditemukan.",
				"Release note not found.",
			)
			return
		}
		httpx.InternalServerError(c, "Gagal mengambil detail catatan rilis.", "Failed to fetch release note.")
		return
	}

	httpx.Ok(c, release, nil)
}

// StaffList handles GET /staff/orgs/:orgId/releases.
func (h *Handler) StaffList(c *gin.Context) {
	orgID := c.Param("id")
	if orgID == "" {
		orgID = c.Param("orgId")
	}
	pagination := httpx.ParsePagination(c)

	releases, total, err := h.svc.ListReleases(c.Request.Context(), orgID, true, pagination.Offset(), pagination.PerPage)
	if err != nil {
		httpx.InternalServerError(c, "Gagal mengambil daftar catatan rilis staf.", "Failed to fetch staff release notes.")
		return
	}

	meta := &httpx.Meta{
		Page:    pagination.Page,
		PerPage: pagination.PerPage,
		Total:   total,
	}

	httpx.Ok(c, releases, meta)
}

// StaffCreate handles POST /staff/orgs/:id/releases.
func (h *Handler) StaffCreate(c *gin.Context) {
	orgID := c.Param("id")
	if orgID == "" {
		orgID = c.Param("orgId")
	}
	var input CreateReleaseInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Payload pembuatan catatan rilis tidak valid.",
			"Invalid release creation payload.",
			nil,
		)
		return
	}

	staffUserID := c.GetString(core.ContextKeyUserID)
	staffName := getStaffName(c)

	release, err := h.svc.CreateDraft(c.Request.Context(), staffUserID, staffName, orgID, input)
	if err != nil {
		if errors.Is(err, ErrTitleRequired) || errors.Is(err, ErrInvalidPeriod) || errors.Is(err, ErrItemTitleRequired) {
			httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
				"Validasi catatan rilis gagal: periksa judul dan rentang periode.",
				"Release validation failed.",
				nil,
			)
			return
		}
		httpx.InternalServerError(c, "Gagal membuat draft catatan rilis.", "Failed to create draft release.")
		return
	}

	httpx.Created(c, release)
}

// StaffGet handles GET /staff/releases/:id.
func (h *Handler) StaffGet(c *gin.Context) {
	id := c.Param("id")
	release, err := h.svc.GetRelease(c.Request.Context(), "", id, true)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			httpx.NotFound(c, httpx.ErrCodeNotFound,
				"Catatan rilis tidak ditemukan.",
				"Release note not found.",
			)
			return
		}
		httpx.InternalServerError(c, "Gagal mengambil detail catatan rilis staf.", "Failed to fetch staff release note.")
		return
	}

	httpx.Ok(c, release, nil)
}

// StaffUpdate handles PATCH /staff/releases/:id.
func (h *Handler) StaffUpdate(c *gin.Context) {
	id := c.Param("id")
	var input UpdateReleaseInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Payload pembaruan catatan rilis tidak valid.",
			"Invalid release update payload.",
			nil,
		)
		return
	}

	staffUserID := c.GetString(core.ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	release, err := h.svc.UpdateRelease(c.Request.Context(), staffUserID, "", id, input, ip, ua)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			httpx.NotFound(c, httpx.ErrCodeNotFound,
				"Catatan rilis tidak ditemukan.",
				"Release note not found.",
			)
			return
		}
		if errors.Is(err, ErrLockedFieldModified) {
			httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
				"Rilis yang telah terbit tidak dapat diubah judul, periode, atau itemnya. Hanya ringkasan dan catatan item yang dapat diperbarui.",
				"Locked fields cannot be modified on a published release.",
				nil,
			)
			return
		}
		if errors.Is(err, ErrTitleRequired) || errors.Is(err, ErrInvalidPeriod) || errors.Is(err, ErrItemTitleRequired) {
			httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
				"Validasi rilis gagal: periksa judul dan rentang periode.",
				"Release validation failed.",
				nil,
			)
			return
		}
		httpx.InternalServerError(c, "Gagal memperbarui catatan rilis.", "Failed to update release note.")
		return
	}

	httpx.Ok(c, release, nil)
}

// StaffPublish handles POST /staff/releases/:id/publish.
func (h *Handler) StaffPublish(c *gin.Context) {
	id := c.Param("id")
	staffUserID := c.GetString(core.ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	release, err := h.svc.PublishRelease(c.Request.Context(), staffUserID, "", id, ip, ua)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			httpx.NotFound(c, httpx.ErrCodeNotFound,
				"Catatan rilis tidak ditemukan.",
				"Release note not found.",
			)
			return
		}
		httpx.InternalServerError(c, "Gagal menerbitkan catatan rilis.", "Failed to publish release note.")
		return
	}

	httpx.Ok(c, release, nil)
}
