package core

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gilabs.id/portal/api/internal/platform/db"
	"gilabs.id/portal/api/internal/platform/httpx"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

const (
	NotifCategoryChat        = "chat"
	NotifCategoryRequest     = "request"
	NotifCategoryAsset       = "asset"
	NotifCategoryRelease     = "release"
	NotifCategoryBilling     = "billing"
	NotifCategoryFeedback    = "feedback"
	NotifCategoryMaintenance = "maintenance"
	NotifCategorySystem      = "system"
)

var ErrNotificationNotFound = errors.New("NOTIFICATION_NOT_FOUND")

// InAppNotification represents a persisted user notification in core_notifications.
type InAppNotification struct {
	ID              string     `gorm:"primaryKey" json:"id"`
	RecipientUserID string     `gorm:"index;not null" json:"recipient_user_id"`
	OrgID           string     `gorm:"not null;default:''" json:"org_id"`
	OrgNameSnapshot string     `gorm:"not null;default:''" json:"org_name_snapshot"`
	Category        string     `gorm:"not null;default:'system'" json:"category"`
	GroupKey        string     `gorm:"not null;default:''" json:"group_key"`
	UnreadCount     int        `gorm:"not null;default:1" json:"unread_count"`
	Title           string     `gorm:"not null" json:"title"`
	BodyPreview     string     `gorm:"not null;default:''" json:"body_preview"`
	TargetURL       string     `gorm:"not null;default:'/dashboard'" json:"target_url"`
	ActorName       string     `gorm:"not null;default:''" json:"actor_name"`
	ReadAt          *time.Time `json:"read_at,omitempty"`
	CreatedAt       time.Time  `json:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at"`
}

func (InAppNotification) TableName() string {
	return "core_notifications"
}

// NotificationSummary holds unread notification counts and per-group counters for sidebar & badges.
type NotificationSummary struct {
	UnreadCount         int64            `json:"unread_count"`
	UnreadMessagesCount int64            `json:"unread_messages_count"`
	ByCategory          map[string]int64 `json:"by_category"`
	UnreadByGroup       map[string]int   `json:"unread_by_group"`
}

// NotificationFilter defines query filters for listing notifications.
type NotificationFilter struct {
	Status            string
	Category          string
	OrgID             string
	Query             string
	AllowedCategories []string
	Offset            int
	Limit             int
}

var (
	adminNotifCategories = []string{
		NotifCategoryFeedback,
		NotifCategoryBilling,
		NotifCategorySystem,
	}
	engineerNotifCategories = []string{
		NotifCategoryChat,
		NotifCategoryRequest,
		NotifCategoryAsset,
		NotifCategoryRelease,
		NotifCategoryMaintenance,
		NotifCategorySystem,
	}
)

func allowedCategoriesForStaffRole(staffRole string) []string {
	switch staffRole {
	case StaffRoleAdmin:
		return adminNotifCategories
	case StaffRoleEngineer:
		return engineerNotifCategories
	default:
		return nil
	}
}

// EmitNotificationInput describes a notification payload to be persisted for recipients.
type EmitNotificationInput struct {
	OrgID           string
	OrgNameSnapshot string
	Category        string
	GroupKey        string
	Title           string
	BodyPreview     string
	TargetURL       string
	ActorName       string
	SkipEmail       bool
}

func normalizeNotificationCategory(cat string) string {
	switch strings.ToLower(strings.TrimSpace(cat)) {
	case NotifCategoryChat,
		NotifCategoryRequest,
		NotifCategoryAsset,
		NotifCategoryRelease,
		NotifCategoryBilling,
		NotifCategoryFeedback,
		NotifCategoryMaintenance:
		return strings.ToLower(strings.TrimSpace(cat))
	default:
		return NotifCategorySystem
	}
}

func truncateRunes(s string, maxLen int) string {
	s = strings.TrimSpace(s)
	if maxLen <= 0 || utf8.RuneCountInString(s) <= maxLen {
		return s
	}
	runes := []rune(s)
	if maxLen <= 3 {
		return string(runes[:maxLen])
	}
	return string(runes[:maxLen-3]) + "..."
}

func newNotificationUUID() string {
	id, err := uuid.NewV7()
	if err != nil {
		return uuid.NewString()
	}
	return id.String()
}

// --- Repository ---

// UpsertInAppNotification creates a notification or increments an existing unread grouped notification.
func (r *Repository) UpsertInAppNotification(ctx context.Context, notif *InAppNotification) (*InAppNotification, error) {
	res, _, err := r.upsertInAppNotificationWithState(ctx, notif)
	return res, err
}

func (r *Repository) upsertInAppNotificationWithState(ctx context.Context, notif *InAppNotification) (*InAppNotification, bool, error) {
	if notif == nil {
		return nil, false, nil
	}
	now := time.Now().UTC()
	notif.Category = normalizeNotificationCategory(notif.Category)
	notif.GroupKey = strings.TrimSpace(notif.GroupKey)
	notif.OrgID = strings.TrimSpace(notif.OrgID)
	notif.OrgNameSnapshot = strings.TrimSpace(notif.OrgNameSnapshot)
	notif.Title = strings.TrimSpace(notif.Title)
	notif.BodyPreview = truncateRunes(notif.BodyPreview, 180)
	notif.TargetURL = strings.TrimSpace(notif.TargetURL)
	if notif.TargetURL == "" {
		notif.TargetURL = "/dashboard"
	}
	notif.ActorName = strings.TrimSpace(notif.ActorName)

	var result *InAppNotification
	createdNewUnread := false
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if notif.GroupKey != "" {
			var existing InAppNotification
			findErr := tx.Where("recipient_user_id = ? AND group_key = ? AND read_at IS NULL", notif.RecipientUserID, notif.GroupKey).
				Order("updated_at DESC").
				Clauses(clause.Locking{Strength: "UPDATE"}).
				Take(&existing).Error
			if findErr == nil {
				nextCount := existing.UnreadCount + 1
				if nextCount < 1 {
					nextCount = 1
				}
				updates := map[string]any{
					"unread_count": gorm.Expr("unread_count + 1"),
					"title":        notif.Title,
					"body_preview": notif.BodyPreview,
					"target_url":   notif.TargetURL,
					"actor_name":   notif.ActorName,
					"updated_at":   now,
				}
				if notif.OrgNameSnapshot != "" {
					updates["org_name_snapshot"] = notif.OrgNameSnapshot
				}
				if err := tx.Model(&InAppNotification{}).Where("id = ?", existing.ID).Updates(updates).Error; err != nil {
					return err
				}
				existing.UnreadCount = nextCount
				existing.Title = notif.Title
				existing.BodyPreview = notif.BodyPreview
				existing.TargetURL = notif.TargetURL
				existing.ActorName = notif.ActorName
				if notif.OrgNameSnapshot != "" {
					existing.OrgNameSnapshot = notif.OrgNameSnapshot
				}
				existing.UpdatedAt = now
				result = &existing
				createdNewUnread = false
				return nil
			} else if !errors.Is(findErr, gorm.ErrRecordNotFound) {
				return findErr
			}
		}

		if strings.TrimSpace(notif.ID) == "" {
			notif.ID = newNotificationUUID()
		}
		if notif.UnreadCount < 1 {
			notif.UnreadCount = 1
		}
		notif.ReadAt = nil
		notif.CreatedAt = now
		notif.UpdatedAt = now
		if err := tx.Create(notif).Error; err != nil {
			return err
		}
		created := *notif
		result = &created
		createdNewUnread = true
		return nil
	})
	if err != nil {
		return nil, false, err
	}
	return result, createdNewUnread, nil
}

func (r *Repository) ListNotifications(ctx context.Context, recipientUserID string, filter NotificationFilter) ([]InAppNotification, int64, error) {
	var items []InAppNotification
	var total int64

	q := r.db.WithContext(ctx).Model(&InAppNotification{}).Where("recipient_user_id = ?", recipientUserID)

	if strings.EqualFold(strings.TrimSpace(filter.Status), "unread") {
		q = q.Where("read_at IS NULL")
	}
	if cat := strings.TrimSpace(filter.Category); cat != "" && cat != "all" {
		q = q.Where("category = ?", normalizeNotificationCategory(cat))
	}
	if len(filter.AllowedCategories) > 0 {
		q = q.Where("category IN ?", filter.AllowedCategories)
	}
	if orgID := strings.TrimSpace(filter.OrgID); orgID != "" && orgID != "all" {
		q = q.Where("org_id = ?", orgID)
	}
	if search := strings.TrimSpace(filter.Query); search != "" {
		like := "%" + strings.ToLower(search) + "%"
		q = q.Where(
			"LOWER(title) LIKE ? OR LOWER(body_preview) LIKE ? OR LOWER(org_name_snapshot) LIKE ? OR LOWER(actor_name) LIKE ?",
			like, like, like, like,
		)
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	err := q.Order("CASE WHEN read_at IS NULL THEN 0 ELSE 1 END ASC, updated_at DESC").
		Offset(filter.Offset).
		Limit(filter.Limit).
		Find(&items).Error
	return items, total, err
}

func (r *Repository) GetNotificationSummary(ctx context.Context, recipientUserID string, allowedCategories []string) (*NotificationSummary, error) {
	var unreadRows []InAppNotification
	q := r.db.WithContext(ctx).
		Select("category", "group_key", "unread_count").
		Where("recipient_user_id = ? AND read_at IS NULL", recipientUserID)
	if len(allowedCategories) > 0 {
		q = q.Where("category IN ?", allowedCategories)
	}
	if err := q.Find(&unreadRows).Error; err != nil {
		return nil, err
	}

	summary := &NotificationSummary{
		UnreadCount:         int64(len(unreadRows)),
		UnreadMessagesCount: 0,
		ByCategory:          make(map[string]int64),
		UnreadByGroup:       make(map[string]int),
	}

	for _, row := range unreadRows {
		count := row.UnreadCount
		if count < 1 {
			count = 1
		}
		summary.UnreadMessagesCount += int64(count)
		summary.ByCategory[row.Category] += 1
		if row.GroupKey != "" {
			summary.UnreadByGroup[row.GroupKey] += count
		}
	}

	return summary, nil
}

func (r *Repository) MarkNotificationRead(ctx context.Context, recipientUserID, id string) (*InAppNotification, error) {
	var notif InAppNotification
	err := r.db.WithContext(ctx).
		Where("id = ? AND recipient_user_id = ?", id, recipientUserID).
		First(&notif).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}

	if notif.ReadAt == nil {
		now := time.Now().UTC()
		if err := r.db.WithContext(ctx).
			Model(&InAppNotification{}).
			Where("id = ? AND recipient_user_id = ?", id, recipientUserID).
			Updates(map[string]any{
				"read_at":    now,
				"updated_at": now,
			}).Error; err != nil {
			return nil, err
		}
		notif.ReadAt = &now
		notif.UpdatedAt = now
	}

	return &notif, nil
}

func (r *Repository) MarkAllNotificationsRead(ctx context.Context, recipientUserID, category, orgID string, allowedCategories []string) (int64, error) {
	now := time.Now().UTC()
	q := r.db.WithContext(ctx).
		Model(&InAppNotification{}).
		Where("recipient_user_id = ? AND read_at IS NULL", recipientUserID)

	if cat := strings.TrimSpace(category); cat != "" && cat != "all" {
		q = q.Where("category = ?", normalizeNotificationCategory(cat))
	}
	if len(allowedCategories) > 0 {
		q = q.Where("category IN ?", allowedCategories)
	}
	if oid := strings.TrimSpace(orgID); oid != "" && oid != "all" {
		q = q.Where("org_id = ?", oid)
	}

	res := q.Updates(map[string]any{
		"read_at":    now,
		"updated_at": now,
	})
	return res.RowsAffected, res.Error
}

func (r *Repository) MarkNotificationGroupRead(ctx context.Context, recipientUserID, groupKey string) (int64, error) {
	groupKey = strings.TrimSpace(groupKey)
	if groupKey == "" {
		return 0, nil
	}
	now := time.Now().UTC()
	res := r.db.WithContext(ctx).
		Model(&InAppNotification{}).
		Where("recipient_user_id = ? AND group_key = ? AND read_at IS NULL", recipientUserID, groupKey).
		Updates(map[string]any{
			"read_at":    now,
			"updated_at": now,
		})
	return res.RowsAffected, res.Error
}

func (r *Repository) ListStaffUserIDsByRoles(ctx context.Context, roles []string) ([]string, error) {
	if len(roles) == 0 {
		return nil, nil
	}
	var ids []string
	err := r.db.WithContext(ctx).
		Model(&User{}).
		Where("deleted_at IS NULL AND status = ? AND staff_role IN ?", UserStatusActive, roles).
		Pluck("id", &ids).Error
	if err != nil {
		return nil, err
	}
	return ids, nil
}

func (r *Repository) ListStaffUserIDs(ctx context.Context, adminOnly bool) ([]string, error) {
	if adminOnly {
		return r.ListStaffUserIDsByRoles(ctx, []string{StaffRoleAdmin})
	}
	return r.ListStaffUserIDsByRoles(ctx, []string{StaffRoleAdmin, StaffRoleEngineer})
}

func (r *Repository) ListOrgMemberUserIDs(ctx context.Context, orgID string) ([]string, error) {
	if strings.TrimSpace(orgID) == "" {
		return nil, nil
	}
	var ids []string
	err := r.db.WithContext(ctx).
		Model(&Membership{}).
		Scopes(db.TenantScope(orgID)).
		Pluck("user_id", &ids).Error
	if err != nil {
		return nil, err
	}
	return ids, nil
}

func resolveOrgNameSnapshot(ctx context.Context, gormDB *gorm.DB, orgID, provided string) string {
	if s := strings.TrimSpace(provided); s != "" {
		return s
	}
	if gormDB == nil || strings.TrimSpace(orgID) == "" {
		return ""
	}
	var name string
	_ = gormDB.WithContext(ctx).Table("core_orgs").Select("name").Where("id = ?", orgID).Scan(&name).Error
	return strings.TrimSpace(name)
}

func (r *Repository) findActiveUsersByIDs(ctx context.Context, ids []string) map[string]User {
	out := make(map[string]User, len(ids))
	if len(ids) == 0 {
		return out
	}
	var users []User
	if err := r.db.WithContext(ctx).
		Where("id IN ? AND deleted_at IS NULL", ids).
		Find(&users).Error; err != nil {
		return out
	}
	for _, u := range users {
		out[u.ID] = u
	}
	return out
}

const chatEmailBurstCooldown = 2 * time.Minute

var (
	emailCooldownMu  sync.Mutex
	recentEmailByKey = make(map[string]time.Time)
)

// ResetEmailCooldownsForTest clears the in-memory burst cooldown cache between tests.
func ResetEmailCooldownsForTest() {
	emailCooldownMu.Lock()
	defer emailCooldownMu.Unlock()
	recentEmailByKey = make(map[string]time.Time)
}

func cooldownKey(recipientUserID, orgID string) string {
	return recipientUserID + "|" + orgID
}

func shouldDispatchEmailForNotification(input EmitNotificationInput, persisted *InAppNotification, createdNewUnread bool) bool {
	if input.SkipEmail || persisted == nil {
		return false
	}

	now := time.Now().UTC()
	key := cooldownKey(persisted.RecipientUserID, persisted.OrgID)

	emailCooldownMu.Lock()
	defer emailCooldownMu.Unlock()

	// Anti-spam edge trigger + burst coalescing for live chat:
	// 1. Only dispatch when transitioning 0 -> 1 unread in that chat group.
	// 2. Suppress chat emails if the same recipient already received an activity email for this org
	//    within the last 2 minutes (e.g. feature completion + proof chat message in one flow).
	if persisted.Category == NotifCategoryChat {
		if !createdNewUnread {
			return false
		}
		if last, ok := recentEmailByKey[key]; ok && now.Sub(last) < chatEmailBurstCooldown {
			return false
		}
	}

	// Prune stale cooldown entries when map grows large to prevent unbounded memory growth
	if len(recentEmailByKey) > 2048 {
		cutoff := now.Add(-2 * chatEmailBurstCooldown)
		for k, ts := range recentEmailByKey {
			if ts.Before(cutoff) {
				delete(recentEmailByKey, k)
			}
		}
	}

	recentEmailByKey[key] = now
	return true
}

// EmitNotificationToOrgMembers persists an in-app notification for every member of orgID (except excludeUserID),
// broadcasts a compact SSE event to the organization stream, and dispatches an email via Notifier/Resend.
func EmitNotificationToOrgMembers(ctx context.Context, gormDB *gorm.DB, orgID, excludeUserID string, input EmitNotificationInput) {
	orgID = strings.TrimSpace(orgID)
	if gormDB == nil || orgID == "" {
		return
	}

	repo := NewRepository(gormDB)
	userIDs, err := repo.ListOrgMemberUserIDs(ctx, orgID)
	if err != nil {
		slog.Warn("Failed to list org members for notification", slog.String("org_id", orgID), slog.Any("error", err))
		return
	}
	if len(userIDs) == 0 {
		return
	}

	usersByID := repo.findActiveUsersByIDs(ctx, userIDs)
	notifier := GetDefaultNotifier(gormDB)
	orgName := resolveOrgNameSnapshot(ctx, gormDB, orgID, input.OrgNameSnapshot)
	delivered := 0
	for _, uid := range userIDs {
		if uid == "" || uid == excludeUserID {
			continue
		}
		persisted, createdNewUnread, upsertErr := repo.upsertInAppNotificationWithState(ctx, &InAppNotification{
			RecipientUserID: uid,
			OrgID:           orgID,
			OrgNameSnapshot: orgName,
			Category:        input.Category,
			GroupKey:        input.GroupKey,
			Title:           input.Title,
			BodyPreview:     input.BodyPreview,
			TargetURL:       input.TargetURL,
			ActorName:       input.ActorName,
		})
		if upsertErr != nil {
			slog.Warn("Failed to persist org member notification",
				slog.String("org_id", orgID),
				slog.String("recipient_user_id", uid),
				slog.Any("error", upsertErr),
			)
			continue
		}
		delivered++
		if notifier != nil && shouldDispatchEmailForNotification(input, persisted, createdNewUnread) {
			if recipient, ok := usersByID[uid]; ok {
				notifier.SendPortalNotificationEmail(ctx, recipient, persisted)
			}
		}
	}

	if delivered > 0 {
		DefaultEventHub().PublishOrg(orgID, "notification.created", map[string]any{
			"org_id":          orgID,
			"category":        normalizeNotificationCategory(input.Category),
			"group_key":       input.GroupKey,
			"exclude_user_id": excludeUserID,
		})
	}
}

// EmitNotificationToStaff persists an in-app notification for the relevant staff role audience except excludeUserID,
// broadcasts a compact SSE event to role-scoped staff streams, and dispatches an email via Notifier/Resend.
func EmitNotificationToStaff(ctx context.Context, gormDB *gorm.DB, orgID, excludeUserID string, adminOnly bool, input EmitNotificationInput) {
	if gormDB == nil {
		return
	}

	orgID = strings.TrimSpace(orgID)
	cat := normalizeNotificationCategory(input.Category)
	var targetRoles []string
	if adminOnly || cat == NotifCategoryFeedback || cat == NotifCategoryBilling {
		targetRoles = []string{StaffRoleAdmin}
	} else if cat == NotifCategoryChat || cat == NotifCategoryRequest || cat == NotifCategoryAsset || cat == NotifCategoryRelease || cat == NotifCategoryMaintenance {
		targetRoles = []string{StaffRoleEngineer}
	} else {
		targetRoles = []string{StaffRoleAdmin, StaffRoleEngineer}
	}

	repo := NewRepository(gormDB)
	staffIDs, err := repo.ListStaffUserIDsByRoles(ctx, targetRoles)
	if err != nil {
		slog.Warn("Failed to list staff users for notification", slog.Any("error", err))
		return
	}
	if len(staffIDs) == 0 {
		return
	}

	usersByID := repo.findActiveUsersByIDs(ctx, staffIDs)
	notifier := GetDefaultNotifier(gormDB)
	orgName := resolveOrgNameSnapshot(ctx, gormDB, orgID, input.OrgNameSnapshot)
	delivered := 0
	for _, uid := range staffIDs {
		if uid == "" || uid == excludeUserID {
			continue
		}
		persisted, createdNewUnread, upsertErr := repo.upsertInAppNotificationWithState(ctx, &InAppNotification{
			RecipientUserID: uid,
			OrgID:           orgID,
			OrgNameSnapshot: orgName,
			Category:        input.Category,
			GroupKey:        input.GroupKey,
			Title:           input.Title,
			BodyPreview:     input.BodyPreview,
			TargetURL:       input.TargetURL,
			ActorName:       input.ActorName,
		})
		if upsertErr != nil {
			slog.Warn("Failed to persist staff notification",
				slog.String("recipient_user_id", uid),
				slog.Any("error", upsertErr),
			)
			continue
		}
		delivered++
		if notifier != nil && shouldDispatchEmailForNotification(input, persisted, createdNewUnread) {
			if recipient, ok := usersByID[uid]; ok {
				notifier.SendPortalNotificationEmail(ctx, recipient, persisted)
			}
		}
	}

	if delivered > 0 {
		payload := map[string]any{
			"org_id":          orgID,
			"category":        cat,
			"group_key":       input.GroupKey,
			"exclude_user_id": excludeUserID,
		}
		hasAdmin := false
		hasEngineer := false
		for _, r := range targetRoles {
			if r == StaffRoleAdmin {
				hasAdmin = true
			} else if r == StaffRoleEngineer {
				hasEngineer = true
			}
		}
		if hasAdmin && hasEngineer {
			DefaultEventHub().PublishAdmin("notification.created", orgID, payload)
			DefaultEventHub().PublishEngineer("notification.created", orgID, payload)
		} else if hasAdmin {
			DefaultEventHub().PublishAdmin("notification.created", orgID, payload)
		} else {
			DefaultEventHub().PublishEngineer("notification.created", orgID, payload)
		}
	}
}

// --- Service ---

func (s *Service) ListNotifications(ctx context.Context, recipientUserID, staffRole, status, category, orgID, query string, page, perPage int) ([]InAppNotification, int64, error) {
	if page < 1 {
		page = 1
	}
	if perPage < 1 || perPage > 50 {
		perPage = 20
	}
	offset := (page - 1) * perPage
	return s.repo.ListNotifications(ctx, recipientUserID, NotificationFilter{
		Status:            status,
		Category:          category,
		OrgID:             orgID,
		Query:             query,
		AllowedCategories: allowedCategoriesForStaffRole(staffRole),
		Offset:            offset,
		Limit:             perPage,
	})
}

func (s *Service) GetNotificationSummary(ctx context.Context, recipientUserID, staffRole string) (*NotificationSummary, error) {
	return s.repo.GetNotificationSummary(ctx, recipientUserID, allowedCategoriesForStaffRole(staffRole))
}

func (s *Service) MarkNotificationRead(ctx context.Context, recipientUserID, id string) (*InAppNotification, error) {
	item, err := s.repo.MarkNotificationRead(ctx, recipientUserID, id)
	if err != nil {
		return nil, err
	}
	if item == nil {
		return nil, ErrNotificationNotFound
	}
	return item, nil
}

func (s *Service) MarkAllNotificationsRead(ctx context.Context, recipientUserID, staffRole, category, orgID string) (int64, error) {
	return s.repo.MarkAllNotificationsRead(ctx, recipientUserID, category, orgID, allowedCategoriesForStaffRole(staffRole))
}

func (s *Service) MarkNotificationGroupRead(ctx context.Context, recipientUserID, groupKey string) (int64, error) {
	return s.repo.MarkNotificationGroupRead(ctx, recipientUserID, groupKey)
}

// --- HTTP Handlers ---

func (h *Handler) ListNotifications(c *gin.Context) {
	userID := c.GetString(ContextKeyUserID)
	staffRole := c.GetString(ContextKeyStaffRole)
	status := c.DefaultQuery("status", "all")
	category := c.Query("category")
	orgID := c.Query("org_id")
	q := c.Query("q")
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ := strconv.Atoi(c.DefaultQuery("per_page", "20"))
	if page < 1 {
		page = 1
	}
	if perPage < 1 || perPage > 50 {
		perPage = 20
	}

	items, total, err := h.service.ListNotifications(c.Request.Context(), userID, staffRole, status, category, orgID, q, page, perPage)
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal memuat daftar notifikasi.",
			"Failed to load notifications.",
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

func (h *Handler) GetNotificationSummary(c *gin.Context) {
	userID := c.GetString(ContextKeyUserID)
	staffRole := c.GetString(ContextKeyStaffRole)
	summary, err := h.service.GetNotificationSummary(c.Request.Context(), userID, staffRole)
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal memuat ringkasan notifikasi.",
			"Failed to load notification summary.",
			nil,
		)
		return
	}
	httpx.Ok(c, summary, nil)
}

func (h *Handler) MarkNotificationRead(c *gin.Context) {
	userID := c.GetString(ContextKeyUserID)
	id := c.Param("id")
	item, err := h.service.MarkNotificationRead(c.Request.Context(), userID, id)
	if err != nil {
		if errors.Is(err, ErrNotificationNotFound) {
			httpx.NotFound(c, httpx.ErrCodeNotFound,
				"Notifikasi tidak ditemukan.",
				"Notification not found.",
			)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal menandai notifikasi sebagai dibaca.",
			"Failed to mark notification as read.",
			nil,
		)
		return
	}
	httpx.Ok(c, item, nil)
}

type markAllNotificationsReadRequest struct {
	Category string `json:"category"`
	OrgID    string `json:"org_id"`
}

func (h *Handler) MarkAllNotificationsRead(c *gin.Context) {
	userID := c.GetString(ContextKeyUserID)
	staffRole := c.GetString(ContextKeyStaffRole)
	var req markAllNotificationsReadRequest
	if c.Request.ContentLength > 0 {
		_ = c.ShouldBindJSON(&req)
	}
	updated, err := h.service.MarkAllNotificationsRead(c.Request.Context(), userID, staffRole, req.Category, req.OrgID)
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal menandai semua notifikasi sebagai dibaca.",
			"Failed to mark all notifications as read.",
			nil,
		)
		return
	}
	httpx.Ok(c, gin.H{"updated": updated}, nil)
}

type markGroupNotificationsReadRequest struct {
	GroupKey string `json:"group_key" binding:"required"`
}

func (h *Handler) MarkNotificationGroupRead(c *gin.Context) {
	userID := c.GetString(ContextKeyUserID)
	var req markGroupNotificationsReadRequest
	if err := c.ShouldBindJSON(&req); err != nil || strings.TrimSpace(req.GroupKey) == "" {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Group key notifikasi wajib diisi.",
			"Notification group_key is required.",
			map[string]string{"group_key": "wajib diisi"},
		)
		return
	}
	updated, err := h.service.MarkNotificationGroupRead(c.Request.Context(), userID, req.GroupKey)
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal menandai grup notifikasi sebagai dibaca.",
			"Failed to mark notification group as read.",
			nil,
		)
		return
	}
	httpx.Ok(c, gin.H{"updated": updated}, nil)
}
