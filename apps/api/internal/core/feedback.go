package core

import (
	"context"
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gilabs.id/portal/api/internal/platform/db"
	"gilabs.id/portal/api/internal/platform/httpx"
	"gorm.io/gorm"
)

const (
	FeedbackCategorySuggestion = "saran"
	FeedbackCategoryBug        = "bug"
	FeedbackCategoryExperience = "pengalaman"
	FeedbackCategoryOther      = "lainnya"

	FeedbackStatusUnread = "unread"
	FeedbackStatusRead   = "read"
)

var (
	ErrFeedbackNotFound        = errors.New("FEEDBACK_NOT_FOUND")
	ErrInvalidFeedbackCategory = errors.New("INVALID_FEEDBACK_CATEGORY")
	ErrInvalidFeedbackStatus   = errors.New("INVALID_FEEDBACK_STATUS")
	ErrInvalidFeedbackMessage  = errors.New("INVALID_FEEDBACK_MESSAGE")
)

// Feedback represents a user feedback submission stored in core_feedbacks.
type Feedback struct {
	ID                string     `gorm:"primaryKey" json:"id"`
	OrgID             string     `gorm:"index;not null;default:''" json:"org_id"`
	OrgNameSnapshot   string     `gorm:"not null;default:''" json:"org_name_snapshot"`
	UserID            string     `gorm:"index;not null" json:"user_id"`
	UserNameSnapshot  string     `gorm:"not null;default:''" json:"user_name_snapshot"`
	UserEmailSnapshot string     `gorm:"not null;default:''" json:"user_email_snapshot"`
	UserRoleSnapshot  string     `gorm:"not null;default:''" json:"user_role_snapshot"`
	Category          string     `gorm:"not null;default:'saran'" json:"category"`
	Message           string     `gorm:"not null" json:"message"`
	Status            string     `gorm:"not null;default:'unread'" json:"status"`
	ReadAt            *time.Time `json:"read_at,omitempty"`
	CreatedAt         time.Time  `json:"created_at"`
}

func (Feedback) TableName() string {
	return "core_feedbacks"
}

// FeedbackSummary holds unread and total counts for staff admin navigation badges.
type FeedbackSummary struct {
	UnreadCount int64 `json:"unread_count"`
	TotalCount  int64 `json:"total_count"`
}

// FeedbackFilter defines query filters for listing feedbacks.
type FeedbackFilter struct {
	Status   string
	Category string
	Query    string
	Offset   int
	Limit    int
}

// CreateFeedbackInput contains normalized fields required to persist feedback.
type CreateFeedbackInput struct {
	OrgID     string
	OrgName   string
	UserID    string
	UserName  string
	UserEmail string
	UserRole  string
	Category  string
	Message   string
	IPAddress string
	UserAgent string
}

func isValidFeedbackCategory(cat string) bool {
	switch cat {
	case FeedbackCategorySuggestion, FeedbackCategoryBug, FeedbackCategoryExperience, FeedbackCategoryOther:
		return true
	default:
		return false
	}
}

func isValidFeedbackStatus(status string) bool {
	return status == FeedbackStatusUnread || status == FeedbackStatusRead
}

// --- Repository ---

func (r *Repository) CreateFeedback(ctx context.Context, fb *Feedback) error {
	return r.db.WithContext(ctx).Create(fb).Error
}

func (r *Repository) FindFeedbackByID(ctx context.Context, id string) (*Feedback, error) {
	var fb Feedback
	err := r.db.WithContext(ctx).First(&fb, "id = ?", id).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &fb, nil
}

func (r *Repository) ListUserFeedbacks(ctx context.Context, userID, orgID string, offset, limit int) ([]Feedback, int64, error) {
	var items []Feedback
	var total int64

	q := r.db.WithContext(ctx).Model(&Feedback{}).Where("user_id = ?", userID)
	if orgID != "" {
		q = q.Scopes(db.TenantScope(orgID))
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	err := q.Order("created_at DESC").Offset(offset).Limit(limit).Find(&items).Error
	return items, total, err
}

func (r *Repository) GetFeedbackSummary(ctx context.Context) (*FeedbackSummary, error) {
	var totalCount int64
	var unreadCount int64

	if err := r.db.WithContext(ctx).Model(&Feedback{}).Count(&totalCount).Error; err != nil {
		return nil, err
	}
	if err := r.db.WithContext(ctx).Model(&Feedback{}).Where("status = ?", FeedbackStatusUnread).Count(&unreadCount).Error; err != nil {
		return nil, err
	}

	return &FeedbackSummary{
		UnreadCount: unreadCount,
		TotalCount:  totalCount,
	}, nil
}

func (r *Repository) ListFeedbacks(ctx context.Context, filter FeedbackFilter) ([]Feedback, int64, error) {
	var items []Feedback
	var total int64

	q := r.db.WithContext(ctx).Model(&Feedback{})
	if filter.Status != "" && filter.Status != "all" {
		q = q.Where("status = ?", filter.Status)
	}
	if filter.Category != "" && filter.Category != "all" {
		q = q.Where("category = ?", filter.Category)
	}
	if trimmed := strings.TrimSpace(filter.Query); trimmed != "" {
		like := "%" + strings.ToLower(trimmed) + "%"
		q = q.Where(
			"LOWER(message) LIKE ? OR LOWER(user_name_snapshot) LIKE ? OR LOWER(user_email_snapshot) LIKE ? OR LOWER(org_name_snapshot) LIKE ?",
			like, like, like, like,
		)
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	err := q.Order("created_at DESC").Offset(filter.Offset).Limit(filter.Limit).Find(&items).Error
	return items, total, err
}

func (r *Repository) UpdateFeedbackStatus(ctx context.Context, id, status string, readAt *time.Time) (*Feedback, error) {
	updates := map[string]any{
		"status":  status,
		"read_at": readAt,
	}
	res := r.db.WithContext(ctx).Model(&Feedback{}).Where("id = ?", id).Updates(updates)
	if res.Error != nil {
		return nil, res.Error
	}
	if res.RowsAffected == 0 {
		return nil, ErrFeedbackNotFound
	}
	return r.FindFeedbackByID(ctx, id)
}

// --- Service ---

func (s *Service) SubmitFeedback(ctx context.Context, input CreateFeedbackInput) (*Feedback, error) {
	category := strings.ToLower(strings.TrimSpace(input.Category))
	if category == "" {
		category = FeedbackCategorySuggestion
	}
	if !isValidFeedbackCategory(category) {
		return nil, ErrInvalidFeedbackCategory
	}

	msg := strings.TrimSpace(input.Message)
	msgLen := utf8.RuneCountInString(msg)
	if msgLen < 5 || msgLen > 2000 {
		return nil, ErrInvalidFeedbackMessage
	}

	id, err := uuid.NewV7()
	if err != nil {
		return nil, err
	}

	fb := &Feedback{
		ID:                id.String(),
		OrgID:             strings.TrimSpace(input.OrgID),
		OrgNameSnapshot:   strings.TrimSpace(input.OrgName),
		UserID:            input.UserID,
		UserNameSnapshot:  strings.TrimSpace(input.UserName),
		UserEmailSnapshot: strings.TrimSpace(input.UserEmail),
		UserRoleSnapshot:  strings.TrimSpace(input.UserRole),
		Category:          category,
		Message:           msg,
		Status:            FeedbackStatusUnread,
		CreatedAt:         time.Now().UTC(),
	}

	if err := s.repo.CreateFeedback(ctx, fb); err != nil {
		return nil, err
	}

	if s.audit != nil {
		var orgPtr *string
		if fb.OrgID != "" {
			o := fb.OrgID
			orgPtr = &o
		}
		uid := fb.UserID
		_ = s.audit.Log(ctx, nil, orgPtr, &uid, "feedback.create", "feedback", fb.ID, map[string]any{
			"category": fb.Category,
		}, input.IPAddress, input.UserAgent)
	}

	DefaultEventHub().PublishStaff("feedback.created", fb.OrgID, gin.H{
		"feedback_id": fb.ID,
		"status":      fb.Status,
	})

	EmitNotificationToStaff(ctx, s.repo.DB(), fb.OrgID, fb.UserID, true, EmitNotificationInput{
		OrgID:           fb.OrgID,
		OrgNameSnapshot: fb.OrgNameSnapshot,
		Category:        NotifCategoryFeedback,
		GroupKey:        "feedback:" + fb.ID,
		Title:           "Masukan baru (" + fb.Category + ")",
		BodyPreview:     fb.Message,
		TargetURL:       "/admin/feedback",
		ActorName:       fb.UserNameSnapshot,
	})

	return fb, nil
}

func (s *Service) ListMyFeedbacks(ctx context.Context, userID, orgID string, page, perPage int) ([]Feedback, int64, error) {
	if page < 1 {
		page = 1
	}
	if perPage < 1 || perPage > 50 {
		perPage = 10
	}
	offset := (page - 1) * perPage
	return s.repo.ListUserFeedbacks(ctx, userID, orgID, offset, perPage)
}

func (s *Service) GetFeedbackSummary(ctx context.Context) (*FeedbackSummary, error) {
	return s.repo.GetFeedbackSummary(ctx)
}

func (s *Service) ListStaffFeedbacks(ctx context.Context, status, category, q string, page, perPage int) ([]Feedback, int64, error) {
	if page < 1 {
		page = 1
	}
	if perPage < 1 || perPage > 100 {
		perPage = 20
	}
	return s.repo.ListFeedbacks(ctx, FeedbackFilter{
		Status:   strings.TrimSpace(status),
		Category: strings.TrimSpace(category),
		Query:    q,
		Offset:   (page - 1) * perPage,
		Limit:    perPage,
	})
}

func (s *Service) UpdateFeedbackStatus(ctx context.Context, actorUserID, id, status, ip, ua string) (*Feedback, error) {
	normalized := strings.ToLower(strings.TrimSpace(status))
	if !isValidFeedbackStatus(normalized) {
		return nil, ErrInvalidFeedbackStatus
	}

	var readAt *time.Time
	if normalized == FeedbackStatusRead {
		now := time.Now().UTC()
		readAt = &now
	}

	updated, err := s.repo.UpdateFeedbackStatus(ctx, id, normalized, readAt)
	if err != nil {
		return nil, err
	}

	if s.audit != nil {
		var orgPtr *string
		if updated.OrgID != "" {
			o := updated.OrgID
			orgPtr = &o
		}
		uid := actorUserID
		_ = s.audit.Log(ctx, nil, orgPtr, &uid, "feedback.status_update", "feedback", updated.ID, map[string]any{
			"status": updated.Status,
		}, ip, ua)
	}

	DefaultEventHub().PublishStaff("feedback.updated", updated.OrgID, gin.H{
		"feedback_id": updated.ID,
		"status":      updated.Status,
	})

	return updated, nil
}

// --- HTTP Handlers ---

type createFeedbackRequest struct {
	Category string `json:"category"`
	Message  string `json:"message" binding:"required"`
}

func (h *Handler) SubmitFeedback(c *gin.Context) {
	var req createFeedbackRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Isi masukan wajib diisi (minimal 5 karakter).",
			"Feedback message is required (minimum 5 characters).",
			map[string]string{"message": "minimal 5 karakter"},
		)
		return
	}

	userVal, exists := c.Get(ContextKeyUser)
	if !exists {
		httpx.Error(c, http.StatusUnauthorized, httpx.ErrCodeUnauthorized,
			"Autentikasi diperlukan.",
			"Authentication required.",
			nil,
		)
		return
	}
	user, _ := userVal.(*User)
	if user == nil {
		httpx.Error(c, http.StatusUnauthorized, httpx.ErrCodeUnauthorized,
			"Autentikasi diperlukan.",
			"Authentication required.",
			nil,
		)
		return
	}

	var orgID, orgName string
	if orgVal, ok := c.Get(ContextKeyOrg); ok {
		if org, okOrg := orgVal.(*Organization); okOrg && org != nil {
			orgID = org.ID
			orgName = org.Name
		}
	}

	roleSnapshot := user.StaffRole
	if roleSnapshot == "" {
		roleSnapshot = c.GetString(ContextKeyClientRole)
	}

	fb, err := h.service.SubmitFeedback(c.Request.Context(), CreateFeedbackInput{
		OrgID:     orgID,
		OrgName:   orgName,
		UserID:    user.ID,
		UserName:  user.Name,
		UserEmail: user.Email,
		UserRole:  roleSnapshot,
		Category:  req.Category,
		Message:   req.Message,
		IPAddress: c.ClientIP(),
		UserAgent: c.Request.UserAgent(),
	})
	if err != nil {
		if errors.Is(err, ErrInvalidFeedbackCategory) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Kategori masukan tidak valid.",
				"Invalid feedback category.",
				map[string]string{"category": "pilih kategori yang tersedia"},
			)
			return
		}
		if errors.Is(err, ErrInvalidFeedbackMessage) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Pesan masukan harus terdiri dari 5 hingga 2000 karakter.",
				"Feedback message must be between 5 and 2000 characters.",
				map[string]string{"message": "harus 5 hingga 2000 karakter"},
			)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal menyimpan masukan Anda.",
			"Failed to save feedback.",
			nil,
		)
		return
	}

	httpx.Created(c, fb)
}

func (h *Handler) ListMyFeedbacks(c *gin.Context) {
	userID := c.GetString(ContextKeyUserID)
	orgID := c.GetString(ContextKeyOrgID)
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ := strconv.Atoi(c.DefaultQuery("per_page", "10"))
	if page < 1 {
		page = 1
	}
	if perPage < 1 || perPage > 50 {
		perPage = 10
	}

	items, total, err := h.service.ListMyFeedbacks(c.Request.Context(), userID, orgID, page, perPage)
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal memuat riwayat masukan.",
			"Failed to load feedback history.",
			nil,
		)
		return
	}

	httpx.Ok(c, items, &httpx.Meta{
		Page:    page,
		PerPage: perPage,
		Total:   total,
	})
}

func (h *Handler) StaffFeedbackSummary(c *gin.Context) {
	summary, err := h.service.GetFeedbackSummary(c.Request.Context())
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal memuat ringkasan masukan.",
			"Failed to load feedback summary.",
			nil,
		)
		return
	}
	httpx.Ok(c, summary, nil)
}

func (h *Handler) StaffListFeedbacks(c *gin.Context) {
	status := c.Query("status")
	category := c.Query("category")
	q := c.Query("q")
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ := strconv.Atoi(c.DefaultQuery("per_page", "20"))
	if page < 1 {
		page = 1
	}
	if perPage < 1 || perPage > 100 {
		perPage = 20
	}

	items, total, err := h.service.ListStaffFeedbacks(c.Request.Context(), status, category, q, page, perPage)
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal memuat daftar masukan.",
			"Failed to load feedbacks.",
			nil,
		)
		return
	}

	httpx.Ok(c, items, &httpx.Meta{
		Page:    page,
		PerPage: perPage,
		Total:   total,
	})
}

type updateFeedbackStatusRequest struct {
	Status string `json:"status" binding:"required"`
}

func (h *Handler) StaffUpdateFeedbackStatus(c *gin.Context) {
	id := c.Param("id")
	var req updateFeedbackStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Status masukan wajib diisi.",
			"Feedback status is required.",
			map[string]string{"status": "wajib diisi"},
		)
		return
	}

	actorID := c.GetString(ContextKeyUserID)
	updated, err := h.service.UpdateFeedbackStatus(c.Request.Context(), actorID, id, req.Status, c.ClientIP(), c.Request.UserAgent())
	if err != nil {
		if errors.Is(err, ErrInvalidFeedbackStatus) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Status masukan harus read atau unread.",
				"Status must be read or unread.",
				map[string]string{"status": "harus read atau unread"},
			)
			return
		}
		if errors.Is(err, ErrFeedbackNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound,
				"Masukan tidak ditemukan.",
				"Feedback not found.",
				nil,
			)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal memperbarui status masukan.",
			"Failed to update feedback status.",
			nil,
		)
		return
	}

	httpx.Ok(c, updated, nil)
}
