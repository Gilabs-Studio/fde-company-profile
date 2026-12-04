package workspace

import (
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/platform/httpx"
)

// Handler handles HTTP and SSE endpoints for workspace.
type Handler struct {
	svc Service
}

// NewHandler creates a new workspace Handler.
func NewHandler(svc Service) *Handler {
	return &Handler{svc: svc}
}

func getSenderInfo(c *gin.Context) (userID, userName, senderRole string) {
	userID = c.GetString(core.ContextKeyUserID)
	staffRole := c.GetString(core.ContextKeyStaffRole)
	senderRole = SenderRoleClient
	if staffRole != "" {
		senderRole = SenderRoleStaff
	}

	if userObj, exists := c.Get(core.ContextKeyUser); exists && userObj != nil {
		if u, ok := userObj.(*core.User); ok && u != nil && u.Name != "" {
			userName = u.Name
		}
	}
	if userName == "" {
		if senderRole == SenderRoleStaff {
			userName = "Tim GiLabs"
		} else {
			userName = "Klien"
		}
	}
	return
}

func (h *Handler) handleError(c *gin.Context, err error) {
	if errors.Is(err, ErrBodyRequired) {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Pesan tidak boleh kosong.",
			"Message body is required.",
			map[string]string{"body": "Pesan wajib diisi"},
		)
		return
	}
	if errors.Is(err, ErrOrgIDRequired) {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Organisasi wajib dipilih.",
			"Organization ID is required.",
			nil,
		)
		return
	}
	httpx.InternalServerError(c, "Terjadi kesalahan pada layanan workspace.", "Internal workspace service error.")
}

func (h *Handler) ListThreads(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	threads, err := h.svc.ListThreads(c.Request.Context(), orgID)
	if err != nil {
		h.handleError(c, err)
		return
	}
	if threads == nil {
		threads = []ThreadSummary{}
	}
	httpx.Ok(c, threads, nil)
}

func (h *Handler) ListMessages(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	channel := c.Query("channel")
	afterID := c.Query("after_id")
	beforeID := c.Query("before_id")
	limit, _ := strconv.Atoi(c.Query("limit"))
	effectiveLimit := normalizeMessageLimit(limit)

	if afterID != "" {
		messages, err := h.svc.ListMessagesAfter(c.Request.Context(), orgID, channel, limit, afterID)
		if err != nil {
			h.handleError(c, err)
			return
		}
		if messages == nil {
			messages = []Message{}
		}
		httpx.Ok(c, messages, nil)
		return
	}

	messages, hasMore, err := h.svc.ListMessagesPage(c.Request.Context(), orgID, channel, limit, beforeID)
	if err != nil {
		h.handleError(c, err)
		return
	}
	if messages == nil {
		messages = []Message{}
	}
	httpx.Ok(c, messages, &httpx.Meta{PerPage: effectiveLimit, HasMore: &hasMore})
}

func (h *Handler) SendMessage(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	userID, userName, senderRole := getSenderInfo(c)

	var input CreateMessageInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Isi pesan wajib diisi (maksimal 4000 karakter).",
			"Message body is required (max 4000 chars).",
			map[string]string{"body": "Pesan wajib diisi"},
		)
		return
	}

	msg, err := h.svc.SendMessage(c.Request.Context(), orgID, userID, userName, senderRole, input)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Created(c, msg)
}

func (h *Handler) Stream(c *gin.Context) {
	orgID := c.GetString(core.ContextKeyOrgID)
	h.serveSSE(c, orgID)
}

func (h *Handler) StaffListOrgs(c *gin.Context) {
	orgs, err := h.svc.ListActiveOrgs(c.Request.Context())
	if err != nil {
		h.handleError(c, err)
		return
	}
	if orgs == nil {
		orgs = []OrgWorkspaceSummary{}
	}
	httpx.Ok(c, orgs, nil)
}

func (h *Handler) StaffListThreads(c *gin.Context) {
	orgID := c.Query("org_id")
	threads, err := h.svc.ListThreads(c.Request.Context(), orgID)
	if err != nil {
		h.handleError(c, err)
		return
	}
	if threads == nil {
		threads = []ThreadSummary{}
	}
	httpx.Ok(c, threads, nil)
}

func (h *Handler) StaffListMessages(c *gin.Context) {
	orgID := c.Query("org_id")
	channel := c.Query("channel")
	afterID := c.Query("after_id")
	beforeID := c.Query("before_id")
	limit, _ := strconv.Atoi(c.Query("limit"))
	effectiveLimit := normalizeMessageLimit(limit)

	if afterID != "" {
		messages, err := h.svc.ListMessagesAfter(c.Request.Context(), orgID, channel, limit, afterID)
		if err != nil {
			h.handleError(c, err)
			return
		}
		if messages == nil {
			messages = []Message{}
		}
		httpx.Ok(c, messages, nil)
		return
	}

	messages, hasMore, err := h.svc.ListMessagesPage(c.Request.Context(), orgID, channel, limit, beforeID)
	if err != nil {
		h.handleError(c, err)
		return
	}
	if messages == nil {
		messages = []Message{}
	}
	httpx.Ok(c, messages, &httpx.Meta{PerPage: effectiveLimit, HasMore: &hasMore})
}

func (h *Handler) StaffSendMessage(c *gin.Context) {
	orgID := c.Query("org_id")
	userID, userName, _ := getSenderInfo(c)

	var input CreateMessageInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Isi pesan wajib diisi (maksimal 4000 karakter).",
			"Message body is required (max 4000 chars).",
			map[string]string{"body": "Pesan wajib diisi"},
		)
		return
	}

	msg, err := h.svc.SendMessage(c.Request.Context(), orgID, userID, userName, SenderRoleStaff, input)
	if err != nil {
		h.handleError(c, err)
		return
	}
	httpx.Created(c, msg)
}

func (h *Handler) StaffStream(c *gin.Context) {
	orgID := c.Query("org_id")
	if orgID == "" {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Parameter org_id wajib diisi.", "org_id is required.", nil)
		return
	}
	h.serveSSE(c, orgID)
}

func writeWorkspaceSSEFrame(c *gin.Context, rc *http.ResponseController, frame string) bool {
	timeout := core.CurrentSSEWriteTimeout()
	if timeout <= 0 {
		timeout = 10 * time.Second
	}
	_ = rc.SetWriteDeadline(time.Now().Add(timeout))
	if _, err := c.Writer.WriteString(frame); err != nil {
		return false
	}
	c.Writer.Flush()
	return true
}

func (h *Handler) serveSSE(c *gin.Context, orgID string) {
	hub := h.svc.Hub()
	ch, err := hub.TrySubscribe(orgID)
	if err != nil {
		if errors.Is(err, core.ErrSSECapacityReached) {
			httpx.Error(c, http.StatusTooManyRequests, httpx.ErrCodeRateLimited,
				"Koneksi chat realtime mencapai batas kapasitas. Silakan coba lagi sebentar.",
				"Realtime chat connection limit reached. Please retry shortly.",
				nil,
			)
			return
		}
		httpx.Error(c, http.StatusServiceUnavailable, httpx.ErrCodeServiceUnavailable,
			"Layanan chat realtime sedang berhenti.",
			"Realtime chat service unavailable.",
			nil,
		)
		return
	}
	defer hub.Unsubscribe(orgID, ch)

	rc := http.NewResponseController(c.Writer)

	c.Header("Content-Type", "text/event-stream")
	c.Header("Cache-Control", "no-cache, no-transform")
	c.Header("Connection", "keep-alive")
	c.Header("X-Accel-Buffering", "no")

	if !writeWorkspaceSSEFrame(c, rc, "event: ready\ndata: {\"status\":\"connected\"}\n\n") {
		return
	}

	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

	ctx := c.Request.Context()
	for {
		select {
		case <-ctx.Done():
			return
		case msg, ok := <-ch:
			if !ok {
				return
			}
			payload, err := json.Marshal(msg)
			if err != nil {
				continue
			}
			if !writeWorkspaceSSEFrame(c, rc, "id: "+msg.ID+"\nevent: message\ndata: "+string(payload)+"\n\n") {
				return
			}
		case <-ticker.C:
			if !writeWorkspaceSSEFrame(c, rc, ": ping\n\n") {
				return
			}
		}
	}
}
