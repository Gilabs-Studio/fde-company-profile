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

	if errors.Is(err, ErrTransitionForbidden) || errors.Is(err, ErrStaffScopeMutationForbidden) {
		httpx.Error(c, http.StatusForbidden, httpx.ErrCodeForbidden,
			"Anda tidak memiliki izin untuk melakukan tindakan ini.",
			"You do not have permission to perform this action.",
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

	if errors.Is(err, ErrConsultationNotFound) {
		httpx.NotFound(c, httpx.ErrCodeNotFound, "Sesi konsultasi tidak ditemukan.", "Consultation not found.")
		return
	}

	if errors.Is(err, ErrConsultationQuotaFull) {
		httpx.BadRequest(c, "CONSULTATION_QUOTA_FULL",
			"Kuota sesi konsultasi bulan ini untuk paket aktif Anda sudah habis.",
			"Monthly consultation quota for your active plan is exhausted.",
			nil,
		)
		return
	}

	if errors.Is(err, ErrConsultationInvalidState) {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Data atau status sesi konsultasi tidak valid untuk tindakan ini.",
			"Invalid consultation state or payload for this action.",
			nil,
		)
		return
	}

	if errors.Is(err, ErrConsultationMaxClarifications) {
		httpx.BadRequest(c, "CONSULTATION_MAX_CLARIFICATIONS",
			"Batas maksimal 2 putaran klarifikasi tertulis telah tercapai.",
			"Maximum of 2 written clarification rounds reached.",
			nil,
		)
		return
	}

	if errors.Is(err, ErrChangeRequestNotFound) || errors.Is(err, ErrRoadmapItemNotFound) {
		httpx.NotFound(c, httpx.ErrCodeNotFound, "Item atau usulan perubahan tidak ditemukan.", "Item or change request not found.")
		return
	}

	if errors.Is(err, ErrChangeRequestRequired) {
		httpx.BadRequest(c, "CHANGE_REQUEST_REQUIRED",
			"Project sudah keluar dari inbox. Ajukan usulan perubahan agar tim developer meninjau.",
			"Project is past inbox; please submit a change request.",
			nil,
		)
		return
	}

	if errors.Is(err, ErrCompletedItemImmutable) {
		httpx.BadRequest(c, "COMPLETED_ITEM_IMMUTABLE",
			"Fitur atau project yang sudah selesai/dibatalkan tidak dapat diubah atau dihapus.",
			"Completed features or closed projects are immutable.",
			nil,
		)
		return
	}

	if errors.Is(err, ErrDuplicatePendingChange) {
		httpx.BadRequest(c, "DUPLICATE_PENDING_CHANGE",
			"Masih ada usulan perubahan yang menunggu tinjauan untuk item ini.",
			"A pending change request already exists for this target.",
			nil,
		)
		return
	}

	if errors.Is(err, ErrVersionConflict) {
		httpx.Error(c, http.StatusConflict, "VERSION_CONFLICT",
			"Data project telah diperbarui. Muat ulang halaman sebelum menyimpan perubahan.",
			"Project data has changed; reload before saving.",
			nil,
		)
		return
	}

	if errors.Is(err, ErrInvalidChangeRequest) {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Isi usulan perubahan tidak valid atau alasan terlalu singkat (minimal 5 karakter).",
			"Invalid change request payload or reason too short (min 5 chars).",
			nil,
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
	h.handleError(c, ErrStaffScopeMutationForbidden)
}

func (h *Handler) StaffCreateRequest(c *gin.Context) {
	h.handleError(c, ErrStaffScopeMutationForbidden)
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

	req, err := h.svc.AddRoadmapItem(c.Request.Context(), orgID, id, input, isStaff)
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
			"Nama fitur minimal 2 karakter.",
			"Feature title must be at least 2 characters.",
			nil,
		)
		return
	}

	req, err := h.svc.AddRoadmapItem(c.Request.Context(), existing.OrgID, id, input, true)
	if err != nil {
		h.handleError(c, err)
		return
	}

	httpx.Created(c, req)
}

func (h *Handler) MarkRoadmapRead(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")

	var input MarkRoadmapReadInput
	if c.Request.ContentLength > 0 {
		_ = c.ShouldBindJSON(&input)
	}

	req, err := h.svc.MarkRoadmapItemsRead(c.Request.Context(), orgID, id, input.ItemIDs)
	if err != nil {
		h.handleError(c, err)
		return
	}

	httpx.Ok(c, req, nil)
}

func (h *Handler) UpdateRoadmapItem(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	itemID := c.Param("itemId")
	_, _, _, isStaff := getActorInfo(c)

	var input UpdateRoadmapItemInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Format pembaruan fitur tidak valid.", "Invalid feature update payload.", nil)
		return
	}

	req, err := h.svc.UpdateRoadmapItem(c.Request.Context(), orgID, id, itemID, input, isStaff)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Ok(c, req, nil)
}

func (h *Handler) StaffUpdateRoadmapItem(c *gin.Context) {
	id := c.Param("id")
	itemID := c.Param("itemId")

	existing, err := h.svc.GetRequest(c.Request.Context(), "", id)
	if err != nil {
		h.handleError(c, err)
		return
	}

	var input UpdateRoadmapItemInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Format pembaruan fitur staf tidak valid.", "Invalid staff feature update payload.", nil)
		return
	}

	req, err := h.svc.UpdateRoadmapItem(c.Request.Context(), existing.OrgID, id, itemID, input, true)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Ok(c, req, nil)
}

func (h *Handler) DeleteRoadmapItem(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	itemID := c.Param("itemId")

	req, err := h.svc.DeleteRoadmapItem(c.Request.Context(), orgID, id, itemID)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Ok(c, req, nil)
}

func (h *Handler) ListRequestChangeRequests(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	p := httpx.ParsePagination(c)

	items, total, err := h.svc.ListChangeRequests(c.Request.Context(), ListChangeRequestsFilter{
		OrgID:     orgID,
		RequestID: id,
		Status:    c.Query("status"),
		Offset:    p.Offset(),
		Limit:     p.PerPage,
	})
	if err != nil {
		h.handleError(c, err)
		return
	}
	if items == nil {
		items = []ChangeRequest{}
	}
	httpx.Ok(c, items, &httpx.Meta{Page: p.Page, PerPage: p.PerPage, Total: total})
}

func (h *Handler) CreateChangeRequest(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	userID, userName, _, _ := getActorInfo(c)

	var input CreateChangeRequestInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Lengkapi jenis perubahan dan alasan (minimal 5 karakter).",
			"Change action and reason (min 5 chars) are required.",
			nil,
		)
		return
	}

	cr, err := h.svc.CreateChangeRequest(c.Request.Context(), orgID, id, userID, userName, input)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Created(c, cr)
}

func (h *Handler) WithdrawChangeRequest(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	crID := c.Param("crId")

	if err := h.svc.WithdrawChangeRequest(c.Request.Context(), orgID, id, crID); err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Ok(c, map[string]bool{"withdrawn": true}, nil)
}

func (h *Handler) StaffListChangeRequests(c *gin.Context) {
	p := httpx.ParsePagination(c)
	items, total, err := h.svc.ListChangeRequests(c.Request.Context(), ListChangeRequestsFilter{
		OrgID:        c.Query("org_id"),
		RequestID:    c.Query("request_id"),
		Status:       c.Query("status"),
		Query:        c.Query("q"),
		RealOrgsOnly: c.Query("real_orgs") == "true",
		Offset:       p.Offset(),
		Limit:        p.PerPage,
	})
	if err != nil {
		h.handleError(c, err)
		return
	}
	if items == nil {
		items = []ChangeRequest{}
	}
	httpx.Ok(c, items, &httpx.Meta{Page: p.Page, PerPage: p.PerPage, Total: total})
}

func (h *Handler) StaffReviewChangeRequest(c *gin.Context) {
	crID := c.Param("id")
	userID, userName, _, _ := getActorInfo(c)

	var input ReviewChangeRequestInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Keputusan tinjauan wajib dipilih.", "Review decision is required.", nil)
		return
	}

	cr, err := h.svc.ReviewChangeRequest(c.Request.Context(), crID, userID, userName, input)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Ok(c, cr, nil)
}

func (h *Handler) GetConsultationQuota(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	quota, err := h.svc.GetConsultationQuota(c.Request.Context(), orgID)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Ok(c, quota, nil)
}

func (h *Handler) ListConsultations(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	p := httpx.ParsePagination(c)
	items, total, err := h.svc.ListConsultations(c.Request.Context(), ListConsultationsFilter{
		OrgID:         orgID,
		Status:        c.Query("status"),
		Actionable:    c.Query("actionable") == "true",
		IncludeDrafts: c.Query("include_drafts") == "true",
		Query:         c.Query("q"),
		Offset:        p.Offset(),
		Limit:         p.PerPage,
	})
	if err != nil {
		h.handleError(c, err)
		return
	}
	if items == nil {
		items = []Consultation{}
	}
	httpx.Ok(c, items, &httpx.Meta{Page: p.Page, PerPage: p.PerPage, Total: total})
}

func (h *Handler) CreateConsultation(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	userID, userName, _, _ := getActorInfo(c)

	var input CreateConsultationInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Format data konsultasi tidak valid.",
			"Invalid consultation payload.",
			nil,
		)
		return
	}

	item, err := h.svc.CreateConsultation(c.Request.Context(), orgID, userID, userName, input)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Created(c, item)
}

func (h *Handler) CreateConsultationDraft(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	userID, userName, _, _ := getActorInfo(c)

	var input SaveConsultationDraftInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Format draf konsultasi tidak valid.", "Invalid draft payload.", nil)
		return
	}

	item, err := h.svc.CreateConsultationDraft(c.Request.Context(), orgID, userID, userName, input)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Created(c, item)
}

func (h *Handler) UpdateConsultationDraft(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")

	var input SaveConsultationDraftInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Format draf konsultasi tidak valid.", "Invalid draft payload.", nil)
		return
	}

	item, err := h.svc.UpdateConsultationDraft(c.Request.Context(), orgID, id, input)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Ok(c, item, nil)
}

func (h *Handler) SubmitConsultation(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	userID, userName, _, _ := getActorInfo(c)

	var input SaveConsultationDraftInput
	if c.Request.ContentLength > 0 {
		if err := c.ShouldBindJSON(&input); err != nil {
			httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Format formulir konsultasi tidak valid.", "Invalid consultation submit payload.", nil)
			return
		}
	}

	item, err := h.svc.SubmitConsultation(c.Request.Context(), orgID, id, userID, userName, input)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Ok(c, item, nil)
}

func (h *Handler) AnswerConsultationClarification(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	userID, userName, _, _ := getActorInfo(c)

	var input AnswerClarificationInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Isi jawaban klarifikasi terlebih dahulu.", "Clarification answers are required.", nil)
		return
	}

	item, err := h.svc.AnswerConsultationClarification(c.Request.Context(), orgID, id, userID, userName, input)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Ok(c, item, nil)
}

func (h *Handler) GetConsultation(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	item, err := h.svc.GetConsultation(c.Request.Context(), orgID, id)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Ok(c, item, nil)
}

func (h *Handler) ApproveConsultationBrief(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	userID, userName, _, _ := getActorInfo(c)

	res, err := h.svc.ApproveConsultationBrief(c.Request.Context(), orgID, id, userID, userName)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Created(c, res)
}

func (h *Handler) ReviseConsultationBrief(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")

	var input RequestBriefRevisionInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Catatan revisi brief wajib diisi (minimal 3 karakter).", "Brief revision note is required (min 3 chars).", nil)
		return
	}

	item, err := h.svc.ReviseConsultationBrief(c.Request.Context(), orgID, id, input.Note)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Ok(c, item, nil)
}

func (h *Handler) CancelConsultation(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	id := c.Param("id")
	item, err := h.svc.CancelConsultation(c.Request.Context(), orgID, id)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Ok(c, item, nil)
}

func (h *Handler) StaffListConsultations(c *gin.Context) {
	p := httpx.ParsePagination(c)
	items, total, err := h.svc.ListConsultations(c.Request.Context(), ListConsultationsFilter{
		OrgID:        c.Query("org_id"),
		Status:       c.Query("status"),
		Actionable:   c.Query("actionable") == "true",
		Query:        c.Query("q"),
		RealOrgsOnly: c.Query("real_orgs") == "true",
		Offset:       p.Offset(),
		Limit:        p.PerPage,
	})
	if err != nil {
		h.handleError(c, err)
		return
	}
	if items == nil {
		items = []Consultation{}
	}
	httpx.Ok(c, items, &httpx.Meta{Page: p.Page, PerPage: p.PerPage, Total: total})
}

func (h *Handler) StaffGetConsultation(c *gin.Context) {
	id := c.Param("id")
	item, err := h.svc.GetConsultation(c.Request.Context(), "", id)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Ok(c, item, nil)
}

func (h *Handler) StaffRequestConsultationClarification(c *gin.Context) {
	id := c.Param("id")
	userID, userName, _, _ := getActorInfo(c)

	var input RequestClarificationInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Tambahkan minimal 1 pertanyaan klarifikasi (maksimal 5 pertanyaan).",
			"Provide 1 to 5 clarification questions.",
			nil,
		)
		return
	}

	item, err := h.svc.RequestConsultationClarification(c.Request.Context(), id, userID, userName, input)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Ok(c, item, nil)
}

func (h *Handler) StaffScheduleConsultation(c *gin.Context) {
	id := c.Param("id")
	userID, userName, _, _ := getActorInfo(c)

	var input ScheduleConsultationInput
	_ = c.ShouldBindJSON(&input)

	item, err := h.svc.ScheduleConsultation(c.Request.Context(), id, userID, userName, input)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Ok(c, item, nil)
}

func (h *Handler) StaffSubmitConsultationBrief(c *gin.Context) {
	id := c.Param("id")
	userID, userName, _, _ := getActorInfo(c)

	var input SubmitBriefInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Lengkapi judul brief (min 3), ringkasan (min 10), dan perkiraan awal (min 2).",
			"Brief title (min 3), summary (min 10), and preliminary estimate (min 2) are required.",
			nil,
		)
		return
	}

	item, err := h.svc.SubmitConsultationBrief(c.Request.Context(), id, userID, userName, input)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Ok(c, item, nil)
}
