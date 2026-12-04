package core

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"net/mail"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gilabs.id/portal/api/internal/platform/httpx"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// StaffMemberView describes an internal staff/developer account along with session telemetry.
type StaffMemberView struct {
	ID                 string     `json:"id"`
	Email              string     `json:"email"`
	Name               string     `json:"name"`
	Whatsapp           string     `json:"whatsapp"`
	StaffRole          string     `json:"staff_role"`
	Status             string     `json:"status"`
	ActiveSessionCount int64      `json:"active_session_count"`
	LastSeenAt         *time.Time `json:"last_seen_at,omitempty"`
	CreatedAt          time.Time  `json:"created_at"`
	UpdatedAt          time.Time  `json:"updated_at"`
}

// StaffTeamSummary aggregates counts for the internal staff & developer directory.
type StaffTeamSummary struct {
	TotalStaff     int64 `json:"total_staff"`
	TotalEngineers int64 `json:"total_engineers"`
	TotalAdmins    int64 `json:"total_admins"`
	ActiveCount    int64 `json:"active_count"`
	SuspendedCount int64 `json:"suspended_count"`
}

// StaffTeamListResult holds paginated staff directory items and summary counters.
type StaffTeamListResult struct {
	Items   []StaffMemberView `json:"items"`
	Summary StaffTeamSummary  `json:"summary"`
}

// StaffTeamFilter defines query filters for listing internal staff accounts.
type StaffTeamFilter struct {
	Role   string
	Status string
	Query  string
	Offset int
	Limit  int
}

// CreateStaffMemberInput defines parameters for registering a new internal staff/developer account.
type CreateStaffMemberInput struct {
	Name             string
	Email            string
	Whatsapp         string
	StaffRole        string
	Password         string
	SendWelcomeEmail bool
	LoginURL         string
}

// UpdateStaffMemberInput defines editable fields for an internal staff/developer account.
type UpdateStaffMemberInput struct {
	Name      *string
	Whatsapp  *string
	StaffRole *string
	Status    *string
}

// --- Repository ---

func (r *Repository) ListStaffMembers(ctx context.Context, filter StaffTeamFilter) ([]StaffMemberView, int64, StaffTeamSummary, error) {
	var summary StaffTeamSummary
	now := time.Now().UTC()

	// Summary across all non-deleted staff accounts
	var allRows []struct {
		StaffRole string
		Status    string
	}
	if err := r.db.WithContext(ctx).
		Model(&User{}).
		Select("staff_role, status").
		Where("deleted_at IS NULL AND staff_role IN ?", []string{StaffRoleAdmin, StaffRoleEngineer}).
		Scan(&allRows).Error; err != nil {
		return nil, 0, summary, err
	}
	for _, row := range allRows {
		summary.TotalStaff++
		if row.StaffRole == StaffRoleEngineer {
			summary.TotalEngineers++
		} else if row.StaffRole == StaffRoleAdmin {
			summary.TotalAdmins++
		}
		if row.Status == UserStatusSuspended {
			summary.SuspendedCount++
		} else {
			summary.ActiveCount++
		}
	}

	q := r.db.WithContext(ctx).
		Model(&User{}).
		Where("deleted_at IS NULL AND staff_role IN ?", []string{StaffRoleAdmin, StaffRoleEngineer})

	if role := strings.TrimSpace(filter.Role); role == StaffRoleAdmin || role == StaffRoleEngineer {
		q = q.Where("staff_role = ?", role)
	}
	if st := strings.TrimSpace(filter.Status); st == UserStatusActive || st == UserStatusSuspended {
		q = q.Where("status = ?", st)
	}
	if search := strings.TrimSpace(filter.Query); search != "" {
		like := "%" + strings.ToLower(search) + "%"
		q = q.Where(
			"LOWER(name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(whatsapp) LIKE ?",
			like, like, like,
		)
	}

	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, summary, err
	}

	var users []User
	if err := q.Order("CASE WHEN staff_role = 'staff_admin' THEN 0 ELSE 1 END ASC, created_at DESC").
		Offset(filter.Offset).
		Limit(filter.Limit).
		Find(&users).Error; err != nil {
		return nil, 0, summary, err
	}

	userIDs := make([]string, 0, len(users))
	for _, u := range users {
		userIDs = append(userIDs, u.ID)
	}

	type sessionStats struct {
		UserID     string
		Count      int64
		LastSeenAt *time.Time
	}
	statsByUser := make(map[string]sessionStats, len(userIDs))
	if len(userIDs) > 0 {
		var rows []sessionStats
		if err := r.db.WithContext(ctx).
			Model(&Session{}).
			Select("user_id, COUNT(*) AS count, MAX(last_seen_at) AS last_seen_at").
			Where("user_id IN ? AND expires_at > ?", userIDs, now).
			Group("user_id").
			Scan(&rows).Error; err == nil {
			for _, row := range rows {
				statsByUser[row.UserID] = row
			}
		}
	}

	items := make([]StaffMemberView, 0, len(users))
	for _, u := range users {
		st := u.Status
		if st == "" {
			st = UserStatusActive
		}
		stat := statsByUser[u.ID]
		items = append(items, StaffMemberView{
			ID:                 u.ID,
			Email:              u.Email,
			Name:               u.Name,
			Whatsapp:           u.Whatsapp,
			StaffRole:          u.StaffRole,
			Status:             st,
			ActiveSessionCount: stat.Count,
			LastSeenAt:         stat.LastSeenAt,
			CreatedAt:          u.CreatedAt,
			UpdatedAt:          u.UpdatedAt,
		})
	}

	return items, total, summary, nil
}

func (r *Repository) FindStaffMemberByID(ctx context.Context, id string) (*User, error) {
	var user User
	err := r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL AND staff_role IN ?", id, []string{StaffRoleAdmin, StaffRoleEngineer}).
		First(&user).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &user, nil
}

func (r *Repository) CountActiveAdmins(ctx context.Context) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).
		Model(&User{}).
		Where("deleted_at IS NULL AND staff_role = ? AND (status = ? OR status = '')", StaffRoleAdmin, UserStatusActive).
		Count(&count).Error
	return count, err
}

func (r *Repository) LockActiveAdminIDsForUpdate(ctx context.Context, tx *gorm.DB) ([]string, error) {
	var ids []string
	err := tx.WithContext(ctx).
		Model(&User{}).
		Where("deleted_at IS NULL AND staff_role = ? AND (status = ? OR status = '')", StaffRoleAdmin, UserStatusActive).
		Order("id ASC").
		Clauses(clause.Locking{Strength: "UPDATE"}).
		Pluck("id", &ids).Error
	return ids, err
}

func (r *Repository) FindStaffMemberByIDTx(ctx context.Context, tx *gorm.DB, id string) (*User, error) {
	var user User
	target := r.db
	if tx != nil {
		target = tx
	}
	err := target.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL AND staff_role IN ?", id, []string{StaffRoleAdmin, StaffRoleEngineer}).
		Take(&user).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &user, nil
}

func (r *Repository) CountActiveUserSessions(ctx context.Context, userID string) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).
		Model(&Session{}).
		Where("user_id = ? AND expires_at > ?", userID, time.Now().UTC()).
		Count(&count).Error
	return count, err
}

// --- Service ---

func isValidStaffRoleValue(role string) bool {
	return role == StaffRoleAdmin || role == StaffRoleEngineer
}

// ListStaffTeam returns paginated staff members and summary metrics for admin management.
func (s *Service) ListStaffTeam(ctx context.Context, role, status, query string, page, perPage int) (*StaffTeamListResult, int64, error) {
	if page < 1 {
		page = 1
	}
	if perPage < 1 || perPage > 100 {
		perPage = 20
	}
	offset := (page - 1) * perPage
	items, total, summary, err := s.repo.ListStaffMembers(ctx, StaffTeamFilter{
		Role:   role,
		Status: status,
		Query:  query,
		Offset: offset,
		Limit:  perPage,
	})
	if err != nil {
		return nil, 0, err
	}
	return &StaffTeamListResult{
		Items:   items,
		Summary: summary,
	}, total, nil
}

// CreateStaffMember registers a new internal staff/developer account.
func (s *Service) CreateStaffMember(ctx context.Context, actorUserID string, input CreateStaffMemberInput, ip, ua string) (*StaffMemberView, error) {
	name := strings.TrimSpace(input.Name)
	if len(name) < 2 {
		return nil, fmt.Errorf("name too short")
	}

	email := strings.ToLower(strings.TrimSpace(input.Email))
	if _, err := mail.ParseAddress(email); err != nil {
		return nil, fmt.Errorf("invalid email")
	}

	if !isValidStaffRoleValue(input.StaffRole) {
		return nil, ErrInvalidStaffRole
	}

	if len(input.Password) < 10 {
		return nil, ErrPasswordTooShort
	}

	normalizedWA := ""
	if strings.TrimSpace(input.Whatsapp) != "" {
		var err error
		normalizedWA, err = NormalizeWhatsApp(input.Whatsapp)
		if err != nil {
			return nil, ErrInvalidWhatsApp
		}
	}

	existing, err := s.repo.FindUserByEmail(ctx, email)
	if err != nil {
		return nil, err
	}
	if existing != nil {
		return nil, ErrUserAlreadyExists
	}

	hash, err := HashPasswordContext(ctx, input.Password)
	if err != nil {
		return nil, err
	}

	id, _ := uuid.NewV7()
	now := time.Now().UTC()
	user := &User{
		ID:           id.String(),
		Email:        email,
		Name:         name,
		Whatsapp:     normalizedWA,
		PasswordHash: hash,
		StaffRole:    input.StaffRole,
		Status:       UserStatusActive,
		CreatedAt:    now,
		UpdatedAt:    now,
	}

	if err := s.repo.CreateUser(ctx, nil, user); err != nil {
		return nil, err
	}

	if input.SendWelcomeEmail && s.notifier != nil {
		s.notifier.SendStaffWelcomeEmail(ctx, user.Email, user.Name, user.StaffRole, input.LoginURL)
	}

	_ = s.audit.Log(ctx, nil, nil, &actorUserID, "STAFF_MEMBER_CREATE", "user", user.ID, map[string]any{
		"email":      user.Email,
		"staff_role": user.StaffRole,
	}, ip, ua)

	DefaultEventHub().PublishAdmin("staff.updated", "", map[string]any{
		"user_id": user.ID,
		"action":  "created",
	})

	return &StaffMemberView{
		ID:        user.ID,
		Email:     user.Email,
		Name:      user.Name,
		Whatsapp:  user.Whatsapp,
		StaffRole: user.StaffRole,
		Status:    user.Status,
		CreatedAt: user.CreatedAt,
		UpdatedAt: user.UpdatedAt,
	}, nil
}

// UpdateStaffMember updates profile, role, or activation status of an internal staff account atomically.
func (s *Service) UpdateStaffMember(ctx context.Context, actorUserID, targetUserID string, input UpdateStaffMemberInput, ip, ua string) (*StaffMemberView, error) {
	var (
		target     *User
		nextName   string
		nextWA     string
		nextRole   string
		nextStatus string
		now        = time.Now().UTC()
	)

	err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		adminIDs, lErr := s.repo.LockActiveAdminIDsForUpdate(ctx, tx)
		if lErr != nil {
			return lErr
		}

		var fErr error
		target, fErr = s.repo.FindStaffMemberByIDTx(ctx, tx, targetUserID)
		if fErr != nil {
			return fErr
		}
		if target == nil {
			return ErrStaffNotFound
		}

		nextName = target.Name
		if input.Name != nil {
			trimmed := strings.TrimSpace(*input.Name)
			if len(trimmed) < 2 {
				return fmt.Errorf("name too short")
			}
			nextName = trimmed
		}

		nextWA = target.Whatsapp
		if input.Whatsapp != nil {
			if strings.TrimSpace(*input.Whatsapp) == "" {
				nextWA = ""
			} else {
				normalizedWA, wErr := NormalizeWhatsApp(*input.Whatsapp)
				if wErr != nil {
					return ErrInvalidWhatsApp
				}
				nextWA = normalizedWA
			}
		}

		nextRole = target.StaffRole
		if input.StaffRole != nil {
			roleVal := strings.TrimSpace(*input.StaffRole)
			if !isValidStaffRoleValue(roleVal) {
				return ErrInvalidStaffRole
			}
			nextRole = roleVal
		}

		nextStatus = target.Status
		if nextStatus == "" {
			nextStatus = UserStatusActive
		}
		if input.Status != nil {
			stVal := strings.TrimSpace(*input.Status)
			if stVal != UserStatusActive && stVal != UserStatusSuspended {
				return fmt.Errorf("invalid status")
			}
			nextStatus = stVal
		}

		// Self-protection: admin cannot suspend themselves or demote themselves out of staff_admin.
		if target.ID == actorUserID {
			if nextStatus == UserStatusSuspended || (target.StaffRole == StaffRoleAdmin && nextRole != StaffRoleAdmin) {
				return ErrCannotModifySelf
			}
		}

		// Last-admin protection: serialized via FOR UPDATE lock on active staff_admin rows.
		wasActiveAdmin := target.StaffRole == StaffRoleAdmin && (target.Status == "" || target.Status == UserStatusActive)
		willBeActiveAdmin := nextRole == StaffRoleAdmin && nextStatus == UserStatusActive
		if wasActiveAdmin && !willBeActiveAdmin && len(adminIDs) <= 1 {
			return ErrLastAdminProtected
		}

		updates := map[string]any{
			"name":       nextName,
			"whatsapp":   nextWA,
			"staff_role": nextRole,
			"status":     nextStatus,
			"updated_at": now,
		}
		if err := tx.WithContext(ctx).Model(&User{}).Where("id = ?", target.ID).Updates(updates).Error; err != nil {
			return err
		}

		if nextStatus == UserStatusSuspended {
			if err := s.repo.RevokeAllUserSessionsTx(ctx, tx, target.ID); err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		return nil, err
	}

	s.InvalidateUserSessions(target.ID)
	_ = s.audit.Log(ctx, nil, nil, &actorUserID, "STAFF_MEMBER_UPDATE", "user", target.ID, map[string]any{
		"name":       nextName,
		"staff_role": nextRole,
		"status":     nextStatus,
	}, ip, ua)

	DefaultEventHub().PublishAdmin("staff.updated", "", map[string]any{
		"user_id": target.ID,
		"action":  "updated",
	})

	sessCount, _ := s.repo.CountActiveUserSessions(ctx, target.ID)
	return &StaffMemberView{
		ID:                 target.ID,
		Email:              target.Email,
		Name:               nextName,
		Whatsapp:           nextWA,
		StaffRole:          nextRole,
		Status:             nextStatus,
		ActiveSessionCount: sessCount,
		CreatedAt:          target.CreatedAt,
		UpdatedAt:          now,
	}, nil
}

// ResetStaffMemberPassword sets a new password directly or emails a reset token to the staff member.
func (s *Service) ResetStaffMemberPassword(ctx context.Context, actorUserID, targetUserID, mode, newPassword, resetBaseURL, ip, ua string) error {
	target, err := s.repo.FindStaffMemberByID(ctx, targetUserID)
	if err != nil {
		return err
	}
	if target == nil {
		return ErrStaffNotFound
	}

	mode = strings.ToLower(strings.TrimSpace(mode))
	if mode == "email" {
		rawToken, err := GenerateRandomToken(32)
		if err != nil {
			return err
		}
		resetID, _ := uuid.NewV7()
		now := time.Now().UTC()
		pr := PasswordReset{
			ID:        resetID.String(),
			UserID:    target.ID,
			TokenHash: HashToken(rawToken),
			ExpiresAt: now.Add(1 * time.Hour),
			CreatedAt: now,
		}
		if err := s.repo.CreatePasswordReset(ctx, nil, &pr); err != nil {
			return err
		}
		resetURL := fmt.Sprintf("%s?token=%s", resetBaseURL, rawToken)
		if s.notifier != nil {
			s.notifier.SendPasswordReset(ctx, target.Email, target.Name, resetURL)
		}
		_ = s.audit.Log(ctx, nil, nil, &actorUserID, "STAFF_MEMBER_PASSWORD_RESET_EMAIL", "user", target.ID, map[string]string{
			"email": target.Email,
		}, ip, ua)
		return nil
	}

	if len(newPassword) < 10 {
		return ErrPasswordTooShort
	}
	hash, err := HashPasswordContext(ctx, newPassword)
	if err != nil {
		return err
	}
	err = s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := s.repo.UpdateUserPassword(ctx, tx, target.ID, hash); err != nil {
			return err
		}
		return s.repo.RevokeAllUserSessionsTx(ctx, tx, target.ID)
	})
	if err != nil {
		return err
	}
	s.InvalidateUserSessions(target.ID)

	_ = s.audit.Log(ctx, nil, nil, &actorUserID, "STAFF_MEMBER_PASSWORD_RESET", "user", target.ID, map[string]string{
		"email": target.Email,
	}, ip, ua)
	return nil
}

// RevokeStaffMemberSessions terminates all active sessions for a staff account.
func (s *Service) RevokeStaffMemberSessions(ctx context.Context, actorUserID, targetUserID, ip, ua string) (int64, error) {
	target, err := s.repo.FindStaffMemberByID(ctx, targetUserID)
	if err != nil {
		return 0, err
	}
	if target == nil {
		return 0, ErrStaffNotFound
	}

	res := s.repo.DB().WithContext(ctx).Where("user_id = ?", target.ID).Delete(&Session{})
	if res.Error != nil {
		return 0, res.Error
	}

	s.InvalidateUserSessions(target.ID)
	_ = s.audit.Log(ctx, nil, nil, &actorUserID, "STAFF_MEMBER_SESSIONS_REVOKED", "user", target.ID, map[string]any{
		"revoked_count": res.RowsAffected,
	}, ip, ua)

	DefaultEventHub().PublishAdmin("staff.updated", "", map[string]any{
		"user_id": target.ID,
		"action":  "sessions_revoked",
	})

	return res.RowsAffected, nil
}

// DeleteStaffMember soft-deletes a staff member and revokes all active sessions atomically.
func (s *Service) DeleteStaffMember(ctx context.Context, actorUserID, targetUserID, ip, ua string) error {
	var target *User
	err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		adminIDs, lErr := s.repo.LockActiveAdminIDsForUpdate(ctx, tx)
		if lErr != nil {
			return lErr
		}

		var fErr error
		target, fErr = s.repo.FindStaffMemberByIDTx(ctx, tx, targetUserID)
		if fErr != nil {
			return fErr
		}
		if target == nil {
			return ErrStaffNotFound
		}

		if target.ID == actorUserID {
			return ErrCannotModifySelf
		}

		if target.StaffRole == StaffRoleAdmin && (target.Status == "" || target.Status == UserStatusActive) && len(adminIDs) <= 1 {
			return ErrLastAdminProtected
		}

		if err := s.repo.RevokeAllUserSessionsTx(ctx, tx, target.ID); err != nil {
			return err
		}
		return tx.WithContext(ctx).Delete(&User{}, "id = ?", target.ID).Error
	})
	if err != nil {
		return err
	}

	s.InvalidateUserSessions(target.ID)
	_ = s.audit.Log(ctx, nil, nil, &actorUserID, "STAFF_MEMBER_DELETE", "user", target.ID, map[string]string{
		"email":      target.Email,
		"staff_role": target.StaffRole,
	}, ip, ua)

	DefaultEventHub().PublishAdmin("staff.updated", "", map[string]any{
		"user_id": target.ID,
		"action":  "deleted",
	})

	return nil
}

// --- HTTP Handlers ---

func (h *Handler) StaffListTeam(c *gin.Context) {
	role := c.DefaultQuery("role", "all")
	status := c.DefaultQuery("status", "all")
	q := c.Query("q")
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ := strconv.Atoi(c.DefaultQuery("per_page", "20"))
	if page < 1 {
		page = 1
	}
	if perPage < 1 || perPage > 100 {
		perPage = 20
	}

	res, total, err := h.service.ListStaffTeam(c.Request.Context(), role, status, q, page, perPage)
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal memuat daftar tim developer & staf.",
			"Failed to load staff team list.",
			nil,
		)
		return
	}

	httpx.Ok(c, res, &httpx.Meta{
		Page:    page,
		PerPage: perPage,
		Total:   total,
	})
}

type staffCreateMemberRequest struct {
	Name             string `json:"name" binding:"required"`
	Email            string `json:"email" binding:"required,email"`
	Whatsapp         string `json:"whatsapp"`
	StaffRole        string `json:"staff_role" binding:"required"`
	Password         string `json:"password" binding:"required,min=10"`
	SendWelcomeEmail bool   `json:"send_welcome_email"`
}

func (h *Handler) StaffCreateMember(c *gin.Context) {
	var req staffCreateMemberRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Nama, email valid, peran, dan kata sandi minimal 10 karakter wajib diisi.",
			"Name, valid email, role, and password (min 10 chars) are required.",
			nil,
		)
		return
	}

	actorID := c.GetString(ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()
	loginURL := resolveAppBaseURL(c) + "/login"

	member, err := h.service.CreateStaffMember(c.Request.Context(), actorID, CreateStaffMemberInput{
		Name:             req.Name,
		Email:            req.Email,
		Whatsapp:         req.Whatsapp,
		StaffRole:        req.StaffRole,
		Password:         req.Password,
		SendWelcomeEmail: req.SendWelcomeEmail,
		LoginURL:         loginURL,
	}, ip, ua)
	if err != nil {
		switch {
		case errors.Is(err, ErrUserAlreadyExists):
			httpx.Error(c, http.StatusConflict, httpx.ErrCodeConflict,
				"Email tersebut sudah terdaftar di sistem.",
				"Email is already registered.",
				map[string]string{"email": "sudah terdaftar"},
			)
		case errors.Is(err, ErrInvalidWhatsApp):
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Format nomor WhatsApp tidak valid (contoh: 081234567890).",
				"Invalid WhatsApp number format.",
				map[string]string{"whatsapp": "format nomor tidak valid"},
			)
		case errors.Is(err, ErrInvalidStaffRole):
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Peran staf harus staff_engineer atau staff_admin.",
				"Staff role must be staff_engineer or staff_admin.",
				map[string]string{"staff_role": "peran tidak valid"},
			)
		case errors.Is(err, ErrPasswordTooShort):
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Kata sandi minimal 10 karakter.",
				"Password must be at least 10 characters.",
				map[string]string{"password": "minimal 10 karakter"},
			)
		default:
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Data pendaftaran staf tidak valid.",
				"Invalid staff registration data.",
				nil,
			)
		}
		return
	}

	httpx.Created(c, member)
}

type staffUpdateMemberRequest struct {
	Name      *string `json:"name"`
	Whatsapp  *string `json:"whatsapp"`
	StaffRole *string `json:"staff_role"`
	Status    *string `json:"status"`
}

func (h *Handler) StaffUpdateMember(c *gin.Context) {
	targetID := c.Param("id")
	var req staffUpdateMemberRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Format data pembaruan staf tidak valid.",
			"Invalid staff update payload.",
			nil,
		)
		return
	}

	actorID := c.GetString(ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	updated, err := h.service.UpdateStaffMember(c.Request.Context(), actorID, targetID, UpdateStaffMemberInput{
		Name:      req.Name,
		Whatsapp:  req.Whatsapp,
		StaffRole: req.StaffRole,
		Status:    req.Status,
	}, ip, ua)
	if err != nil {
		switch {
		case errors.Is(err, ErrStaffNotFound):
			httpx.NotFound(c, httpx.ErrCodeNotFound, "Anggota staf tidak ditemukan.", "Staff member not found.")
		case errors.Is(err, ErrCannotModifySelf):
			httpx.Error(c, http.StatusConflict, httpx.ErrCodeConflict,
				"Anda tidak dapat menonaktifkan atau menurunkan peran akun Anda sendiri.",
				"You cannot suspend or demote your own account.",
				nil,
			)
		case errors.Is(err, ErrLastAdminProtected):
			httpx.Error(c, http.StatusConflict, httpx.ErrCodeConflict,
				"Sistem wajib memiliki minimal satu administrator aktif.",
				"System must retain at least one active administrator.",
				nil,
			)
		case errors.Is(err, ErrInvalidWhatsApp):
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Format nomor WhatsApp tidak valid.",
				"Invalid WhatsApp number.",
				map[string]string{"whatsapp": "format nomor tidak valid"},
			)
		case errors.Is(err, ErrInvalidStaffRole):
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Peran staf tidak valid.",
				"Invalid staff role.",
				map[string]string{"staff_role": "peran tidak valid"},
			)
		default:
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Gagal memperbarui data anggota staf.",
				"Failed to update staff member.",
				nil,
			)
		}
		return
	}

	httpx.Ok(c, updated, nil)
}

type staffResetPasswordRequest struct {
	Mode        string `json:"mode" binding:"required"`
	NewPassword string `json:"new_password"`
}

func (h *Handler) StaffResetMemberPassword(c *gin.Context) {
	targetID := c.Param("id")
	var req staffResetPasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Mode pengaturan ulang kata sandi wajib diisi.",
			"Password reset mode is required.",
			nil,
		)
		return
	}

	actorID := c.GetString(ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()
	resetBaseURL := resolveAppBaseURL(c) + "/auth/reset-password"

	err := h.service.ResetStaffMemberPassword(c.Request.Context(), actorID, targetID, req.Mode, req.NewPassword, resetBaseURL, ip, ua)
	if err != nil {
		switch {
		case errors.Is(err, ErrStaffNotFound):
			httpx.NotFound(c, httpx.ErrCodeNotFound, "Anggota staf tidak ditemukan.", "Staff member not found.")
		case errors.Is(err, ErrPasswordTooShort):
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Kata sandi baru minimal 10 karakter.",
				"New password must be at least 10 characters.",
				map[string]string{"new_password": "minimal 10 karakter"},
			)
		default:
			httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
				"Gagal mengatur ulang kata sandi staf.",
				"Failed to reset staff password.",
				nil,
			)
		}
		return
	}

	msg := "Kata sandi anggota staf berhasil diperbarui dan semua sesi aktif telah dicabut."
	if strings.EqualFold(strings.TrimSpace(req.Mode), "email") {
		msg = "Tautan pengaturan ulang kata sandi telah dikirim ke email anggota staf."
	}
	httpx.Ok(c, gin.H{"message": msg}, nil)
}

func (h *Handler) StaffRevokeMemberSessions(c *gin.Context) {
	targetID := c.Param("id")
	actorID := c.GetString(ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	count, err := h.service.RevokeStaffMemberSessions(c.Request.Context(), actorID, targetID, ip, ua)
	if err != nil {
		if errors.Is(err, ErrStaffNotFound) {
			httpx.NotFound(c, httpx.ErrCodeNotFound, "Anggota staf tidak ditemukan.", "Staff member not found.")
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal mencabut sesi aktif anggota staf.",
			"Failed to revoke staff sessions.",
			nil,
		)
		return
	}

	httpx.Ok(c, gin.H{
		"revoked_count": count,
		"message":       "Seluruh sesi aktif anggota telah dicabut.",
	}, nil)
}

func (h *Handler) StaffDeleteMember(c *gin.Context) {
	targetID := c.Param("id")
	actorID := c.GetString(ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	err := h.service.DeleteStaffMember(c.Request.Context(), actorID, targetID, ip, ua)
	if err != nil {
		switch {
		case errors.Is(err, ErrStaffNotFound):
			httpx.NotFound(c, httpx.ErrCodeNotFound, "Anggota staf tidak ditemukan.", "Staff member not found.")
		case errors.Is(err, ErrCannotModifySelf):
			httpx.Error(c, http.StatusConflict, httpx.ErrCodeConflict,
				"Anda tidak dapat menghapus akun Anda sendiri.",
				"You cannot delete your own account.",
				nil,
			)
		case errors.Is(err, ErrLastAdminProtected):
			httpx.Error(c, http.StatusConflict, httpx.ErrCodeConflict,
				"Administrator aktif terakhir tidak dapat dihapus.",
				"The last active administrator cannot be deleted.",
				nil,
			)
		default:
			httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
				"Gagal menghapus anggota staf.",
				"Failed to delete staff member.",
				nil,
			)
		}
		return
	}

	httpx.Ok(c, gin.H{"message": "Anggota staf berhasil dihapus."}, nil)
}
