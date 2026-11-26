package backlog

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"
	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/platform/httpx"
)

// Handler handles HTTP requests for backlog endpoints.
type Handler struct {
	svc Service
}

// NewHandler creates a new backlog Handler instance.
func NewHandler(svc Service) *Handler {
	return &Handler{svc: svc}
}

func getActorInfo(c *gin.Context) (userID, userName, actorType string, isStaff bool) {
	userID = c.GetString(core.ContextKeyUserID)
	staffRole := c.GetString(core.ContextKeyStaffRole)
	isStaff = staffRole != ""

	actorType = ActorTypeClient
	if isStaff {
		actorType = ActorTypeStaff
	}

	userObj, exists := c.Get(core.ContextKeyUser)
	if exists && userObj != nil {
		if u, ok := userObj.(*core.User); ok && u != nil {
			userName = u.Name
		}
	}
	if userName == "" {
		userName = "Pengguna"
	}
	return
}

func (h *Handler) handleError(c *gin.Context, err error) {
	if errors.Is(err, ErrSlotFull) {
		httpx.Error(c, http.StatusBadRequest, "BACKLOG_SLOT_FULL",
			"Kapasitas task aktif organisasi Anda telah penuh. Selesaikan task aktif terlebih dahulu atau hubungi staf GiLabs untuk menaikkan kuota.",
			"Organization active task slot capacity is full. Please complete an active task or contact support to increase your slot limit.",
			nil,
		)
		return
	}

	if errors.Is(err, ErrRequestNotFound) {
		httpx.NotFound(c, httpx.ErrCodeNotFound, "Request tidak ditemukan.", "Request not found.")
		return
	}

	if errors.Is(err, ErrOnlyInboxEditable) {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Hanya request dengan status inbox yang dapat diubah oleh klien.",
			"Only requests with inbox status can be edited by clients.",
			nil,
		)
		return
	}

	if errors.Is(err, ErrRevisionNotesRequired) {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Catatan revisi wajib diisi saat meminta revisi.",
			"Revision notes are required when requesting a revision.",
			map[string]string{"notes": "Catatan revisi wajib diisi"},
		)
		return
	}

	if errors.Is(err, ErrTransitionForbidden) {
		httpx.Error(c, http.StatusForbidden, httpx.ErrCodeForbidden,
			"Anda tidak memiliki izin untuk melakukan transisi status ini.",
			"You do not have permission to perform this status transition.",
			nil,
		)
		return
	}

	if errors.Is(err, ErrInvalidTransition) {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Transisi status tidak valid untuk alur task.",
			"Invalid status transition for task lifecycle.",
			nil,
		)
		return
	}

	if errors.Is(err, ErrInvalidKind) || errors.Is(err, ErrInvalidPriority) || errors.Is(err, ErrInvalidUIStyle) || errors.Is(err, ErrInvalidColorTheme) {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Parameter jenis, prioritas, gaya UI, atau tema warna tidak valid.",
			"Invalid kind, priority, ui_style, or color_theme parameter.",
			nil,
		)
		return
	}

	if errors.Is(err, ErrInvalidScheduleDates) {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Rentang tanggal jadwal tidak valid. Tanggal selesai tidak boleh sebelum tanggal mulai.",
			"Invalid schedule date range.",
			map[string]string{"target_end_date": "Rentang tanggal tidak valid"},
		)
		return
	}

	httpx.InternalServerError(c, "Terjadi kesalahan internal pada layanan backlog.", "Internal backlog service error.")
}

// --- Client Handlers ---

func (h *Handler) CreateRequest(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	userID, userName, _, _ := getActorInfo(c)

	var input CreateRequestInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Data request tidak valid. Periksa kembali judul (min 3) dan deskripsi (min 10).",
			"Invalid request data. Please check title (min 3) and description (min 10).",
			nil,
		)
		return
	}

	req, err := h.svc.CreateRequest(c.Request.Context(), orgID, userID, userName, input)
	if err != nil {
		h.handleError(c, err)
		return
	}

	httpx.Created(c, req)
}

func (h *Handler) GetRequest(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")

	req, err := h.svc.GetRequest(c.Request.Context(), orgID, id)
	if err != nil {
		h.handleError(c, err)
		return
	}

	httpx.Ok(c, req, nil)
}

func (h *Handler) ListRequests(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	p := httpx.ParsePagination(c)

	filter := ListRequestsFilter{
		OrgID:            orgID,
		Status:           c.Query("status"),
		Kind:             c.Query("kind"),
		Priority:         c.Query("priority"),
		Query:            c.Query("q"),
		Sort:             c.Query("sort"),
		RealOrgsOnly:     c.Query("real_orgs") == "true",
		UnconfirmedOnly:  c.Query("unconfirmed") == "true",
		ExcludeCancelled: c.Query("exclude_cancelled") == "true",
		ScheduledOnly:    c.Query("scheduled") == "true",
		FromDate:         c.Query("from"),
		ToDate:           c.Query("to"),
		Offset:           p.Offset(),
		Limit:            p.PerPage,
	}

	items, total, err := h.svc.ListRequests(c.Request.Context(), filter)
	if err != nil {
		h.handleError(c, err)
		return
	}
	if items == nil {
		items = []Request{}
	}

	meta := &httpx.Meta{
		Page:    p.Page,
		PerPage: p.PerPage,
		Total:   total,
	}
	httpx.Ok(c, items, meta)
}

func (h *Handler) UpdateRequest(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	_, _, _, isStaff := getActorInfo(c)

	var input UpdateRequestInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Format data pembaruan tidak valid.", "Invalid update payload.", nil)
		return
	}

	req, err := h.svc.UpdateRequest(c.Request.Context(), orgID, id, input, isStaff)
	if err != nil {
		h.handleError(c, err)
		return
	}

	httpx.Ok(c, req, nil)
}

func (h *Handler) TransitionRequest(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	userID, userName, actorType, _ := getActorInfo(c)

	var input TransitionInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Status tujuan wajib diisi.", "Target status is required.", nil)
		return
	}

	req, err := h.svc.TransitionStatus(c.Request.Context(), orgID, id, input, userID, userName, actorType)
	if err != nil {
		h.handleError(c, err)
		return
	}

	httpx.Ok(c, req, nil)
}

func (h *Handler) GetCapacity(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	capInfo, err := h.svc.GetCapacity(c.Request.Context(), orgID)
	if err != nil {
		h.handleError(c, err)
		return
	}

	httpx.Ok(c, capInfo, nil)
}

func (h *Handler) CreateComment(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	userID, userName, _, isStaff := getActorInfo(c)

	var input CreateCommentInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Isi komentar wajib diisi.", "Comment body is required.", nil)
		return
	}

	comment, err := h.svc.CreateComment(c.Request.Context(), orgID, id, userID, userName, input, isStaff)
	if err != nil {
		h.handleError(c, err)
		return
	}

	httpx.Created(c, comment)
}

func (h *Handler) ListComments(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	_, _, _, isStaff := getActorInfo(c)

	comments, err := h.svc.ListComments(c.Request.Context(), orgID, id, isStaff)
	if err != nil {
		h.handleError(c, err)
		return
	}
	if comments == nil {
		comments = []Comment{}
	}

	httpx.Ok(c, comments, nil)
}

func (h *Handler) ListStatusHistory(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")

	history, err := h.svc.ListStatusHistory(c.Request.Context(), orgID, id)
	if err != nil {
		h.handleError(c, err)
		return
	}
	if history == nil {
		history = []StatusHistory{}
	}

	httpx.Ok(c, history, nil)
}

// --- Staff Handlers ---

func (h *Handler) StaffListRequests(c *gin.Context) {
	p := httpx.ParsePagination(c)
	orgID := c.Query("org_id")

	filter := ListRequestsFilter{
		OrgID:            orgID,
		Status:           c.Query("status"),
		Kind:             c.Query("kind"),
		Priority:         c.Query("priority"),
		Query:            c.Query("q"),
		Sort:             c.Query("sort"),
		RealOrgsOnly:     c.Query("real_orgs") == "true",
		UnconfirmedOnly:  c.Query("unconfirmed") == "true",
		ExcludeCancelled: c.Query("exclude_cancelled") == "true",
		ScheduledOnly:    c.Query("scheduled") == "true",
		FromDate:         c.Query("from"),
		ToDate:           c.Query("to"),
		Offset:           p.Offset(),
		Limit:            p.PerPage,
	}

	items, total, err := h.svc.ListRequests(c.Request.Context(), filter)
	if err != nil {
		h.handleError(c, err)
		return
	}
	if items == nil {
		items = []Request{}
	}

	meta := &httpx.Meta{
		Page:    p.Page,
		PerPage: p.PerPage,
		Total:   total,
	}
	httpx.Ok(c, items, meta)
}

func (h *Handler) StaffListOrgRequests(c *gin.Context) {
	orgID := c.Param("id")
	if orgID == "" {
		orgID = c.Param("orgId")
	}
	p := httpx.ParsePagination(c)

	filter := ListRequestsFilter{
		OrgID:            orgID,
		Status:           c.Query("status"),
		Kind:             c.Query("kind"),
		Priority:         c.Query("priority"),
		Query:            c.Query("q"),
		Sort:             c.Query("sort"),
		RealOrgsOnly:     c.Query("real_orgs") == "true",
		UnconfirmedOnly:  c.Query("unconfirmed") == "true",
		ExcludeCancelled: c.Query("exclude_cancelled") == "true",
		ScheduledOnly:    c.Query("scheduled") == "true",
		FromDate:         c.Query("from"),
		ToDate:           c.Query("to"),
		Offset:           p.Offset(),
		Limit:            p.PerPage,
	}

	items, total, err := h.svc.ListRequests(c.Request.Context(), filter)
	if err != nil {
		h.handleError(c, err)
		return
	}
	if items == nil {
		items = []Request{}
	}

	meta := &httpx.Meta{
		Page:    p.Page,
		PerPage: p.PerPage,
		Total:   total,
	}
	httpx.Ok(c, items, meta)
}

func (h *Handler) StaffUpdateRequest(c *gin.Context) {
	id := c.Param("id")

	// Staff does cross-org lookup by ID first to identify org
	existing, err := h.svc.GetRequest(c.Request.Context(), "", id)
	if err != nil {
		h.handleError(c, err)
		return
	}

	var input UpdateRequestInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Format data pembaruan staf tidak valid.", "Invalid staff update payload.", nil)
		return
	}

	req, err := h.svc.UpdateRequest(c.Request.Context(), existing.OrgID, id, input, true)
	if err != nil {
		h.handleError(c, err)
		return
	}

	httpx.Ok(c, req, nil)
}

func (h *Handler) StaffTransitionRequest(c *gin.Context) {
	id := c.Param("id")
	userID, userName, _, _ := getActorInfo(c)

	existing, err := h.svc.GetRequest(c.Request.Context(), "", id)
	if err != nil {
		h.handleError(c, err)
		return
	}

	var input TransitionInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Status tujuan wajib diisi.", "Target status is required.", nil)
		return
	}

	req, err := h.svc.TransitionStatus(c.Request.Context(), existing.OrgID, id, input, userID, userName, ActorTypeStaff)
	if err != nil {
		h.handleError(c, err)
		return
	}

	httpx.Ok(c, req, nil)
}

func (h *Handler) StaffCreateComment(c *gin.Context) {
	id := c.Param("id")
	userID, userName, _, _ := getActorInfo(c)

	existing, err := h.svc.GetRequest(c.Request.Context(), "", id)
	if err != nil {
		h.handleError(c, err)
		return
	}

	var input CreateCommentInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Isi komentar wajib diisi.", "Comment body is required.", nil)
		return
	}

	comment, err := h.svc.CreateComment(c.Request.Context(), existing.OrgID, id, userID, userName, input, true)
	if err != nil {
		h.handleError(c, err)
		return
	}

	httpx.Created(c, comment)
}

func (h *Handler) StaffListComments(c *gin.Context) {
	id := c.Param("id")

	existing, err := h.svc.GetRequest(c.Request.Context(), "", id)
	if err != nil {
		h.handleError(c, err)
		return
	}

	comments, err := h.svc.ListComments(c.Request.Context(), existing.OrgID, id, true)
	if err != nil {
		h.handleError(c, err)
		return
	}
	if comments == nil {
		comments = []Comment{}
	}

	httpx.Ok(c, comments, nil)
}

func (h *Handler) UpdateRoadmap(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	_, _, _, isStaff := getActorInfo(c)

	var input UpdateRoadmapInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Daftar prioritas fitur tidak valid.", "Invalid roadmap payload.", nil)
		return
	}

	req, err := h.svc.UpdateRoadmap(c.Request.Context(), orgID, id, input.RoadmapItems, isStaff)
	if err != nil {
		h.handleError(c, err)
		return
	}

	httpx.Ok(c, req, nil)
}

func (h *Handler) StaffConfirmEstimate(c *gin.Context) {
	id := c.Param("id")
	userID, userName, _, _ := getActorInfo(c)

	existing, err := h.svc.GetRequest(c.Request.Context(), "", id)
	if err != nil {
		h.handleError(c, err)
		return
	}

	var input ConfirmEstimateInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Estimasi waktu pengerjaan wajib diisi (minimal 2 karakter).",
			"Estimated duration is required (min 2 chars).",
			map[string]string{"estimated_duration": "Estimasi waktu wajib diisi"},
		)
		return
	}

	req, err := h.svc.ConfirmEstimate(c.Request.Context(), existing.OrgID, id, userID, userName, input)
	if err != nil {
		h.handleError(c, err)
		return
	}

	httpx.Ok(c, req, nil)
}

func (h *Handler) StaffUpdateRoadmap(c *gin.Context) {
	id := c.Param("id")

	existing, err := h.svc.GetRequest(c.Request.Context(), "", id)
	if err != nil {
		h.handleError(c, err)
		return
	}

	var input UpdateRoadmapInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Daftar prioritas fitur tidak valid.", "Invalid roadmap payload.", nil)
		return
	}

	req, err := h.svc.UpdateRoadmap(c.Request.Context(), existing.OrgID, id, input.RoadmapItems, true)
	if err != nil {
		h.handleError(c, err)
		return
	}

	httpx.Ok(c, req, nil)
}

func (h *Handler) ReorderRequests(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)

	var input ReorderRequestsInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Urutan request wajib diisi.", "ordered_ids is required.", nil)
		return
	}

	items, err := h.svc.ReorderRequests(c.Request.Context(), orgID, input.OrderedIDs, false)
	if err != nil {
		h.handleError(c, err)
		return
	}
	if items == nil {
		items = []Request{}
	}

	httpx.Ok(c, items, nil)
}

func (h *Handler) StaffReorderRequests(c *gin.Context) {
	orgID := c.Param("id")
	if orgID == "" {
		orgID = c.Param("orgId")
	}

	var input ReorderRequestsInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Urutan request wajib diisi.", "ordered_ids is required.", nil)
		return
	}

	items, err := h.svc.ReorderRequests(c.Request.Context(), orgID, input.OrderedIDs, true)
	if err != nil {
		h.handleError(c, err)
		return
	}
	if items == nil {
		items = []Request{}
	}

	httpx.Ok(c, items, nil)
}

func (h *Handler) StaffCreateRequest(c *gin.Context) {
	orgID := c.Param("id")
	if orgID == "" {
		orgID = c.Param("orgId")
	}
	userID, userName, _, _ := getActorInfo(c)

	var input CreateRequestInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Data request tidak valid. Periksa kembali judul (min 3) dan deskripsi (min 10).",
			"Invalid request data. Please check title (min 3) and description (min 10).",
			nil,
		)
		return
	}

	req, err := h.svc.CreateRequest(c.Request.Context(), orgID, userID, userName, input)
	if err != nil {
		h.handleError(c, err)
		return
	}

	httpx.Created(c, req)
}

func (h *Handler) AddRoadmapItem(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	_, _, _, isStaff := getActorInfo(c)

	var input AddRoadmapItemInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Nama fitur/request minimal 2 karakter.",
			"Feature title must be at least 2 characters.",
			nil,
		)
		return
	}

	req, err := h.svc.AddRoadmapItem(c.Request.Context(), orgID, id, input.Title, isStaff)
	if err != nil {
		h.handleError(c, err)
		return
	}

	httpx.Created(c, req)
}

func (h *Handler) StaffAddRoadmapItem(c *gin.Context) {
	id := c.Param("id")

	existing, err := h.svc.GetRequest(c.Request.Context(), "", id)
	if err != nil {
		h.handleError(c, err)
		return
	}

	var input AddRoadmapItemInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Nama fitur/request minimal 2 karakter.",
			"Feature title must be at least 2 characters.",
			nil,
		)
		return
	}

	req, err := h.svc.AddRoadmapItem(c.Request.Context(), existing.OrgID, id, input.Title, true)
	if err != nil {
		h.handleError(c, err)
		return
	}

	httpx.Created(c, req)
}
