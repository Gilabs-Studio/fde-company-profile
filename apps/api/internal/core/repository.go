package core

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"gilabs.id/portal/api/internal/platform/db"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// Repository handles database interactions for the core system.
type Repository struct {
	db *gorm.DB
}

// NewRepository creates a new Repository.
func NewRepository(db *gorm.DB) *Repository {
	return &Repository{db: db}
}

// DB returns the underlying gorm.DB.
func (r *Repository) DB() *gorm.DB {
	return r.db
}

// --- Users ---

func (r *Repository) FindUserByEmail(ctx context.Context, email string) (*User, error) {
	return r.FindUserByEmailTx(ctx, nil, email)
}

func (r *Repository) FindUserByEmailTx(ctx context.Context, tx *gorm.DB, email string) (*User, error) {
	var user User
	email = strings.ToLower(strings.TrimSpace(email))
	target := r.db
	if tx != nil {
		target = tx
	}
	err := target.WithContext(ctx).Where("LOWER(email) = ?", email).Take(&user).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, fmt.Errorf("finding user by email: %w", err)
	}
	return &user, nil
}

func (r *Repository) FindUserByID(ctx context.Context, id string) (*User, error) {
	var user User
	err := r.db.WithContext(ctx).First(&user, "id = ?", id).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, fmt.Errorf("finding user by id: %w", err)
	}
	return &user, nil
}

func (r *Repository) CreateUser(ctx context.Context, tx *gorm.DB, user *User) error {
	user.Email = strings.ToLower(strings.TrimSpace(user.Email))
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Create(user).Error
}

func (r *Repository) UpdateUserPassword(ctx context.Context, tx *gorm.DB, userID, passwordHash string) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Model(&User{}).Where("id = ?", userID).Update("password_hash", passwordHash).Error
}

func (r *Repository) UpdateUserName(ctx context.Context, userID, name string) error {
	return r.db.WithContext(ctx).Model(&User{}).Where("id = ?", userID).Update("name", strings.TrimSpace(name)).Error
}

func (r *Repository) UpdateUserWhatsapp(ctx context.Context, tx *gorm.DB, userID, whatsapp string) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).
		Model(&User{}).
		Where("id = ?", userID).
		Updates(map[string]any{
			"whatsapp":   strings.TrimSpace(whatsapp),
			"updated_at": time.Now().UTC(),
		}).Error
}

func (r *Repository) UpdateUserProfile(ctx context.Context, userID, name, whatsapp string) (*User, error) {
	updates := map[string]any{
		"name":       strings.TrimSpace(name),
		"whatsapp":   strings.TrimSpace(whatsapp),
		"updated_at": time.Now().UTC(),
	}
	if err := r.db.WithContext(ctx).Model(&User{}).Where("id = ?", userID).Updates(updates).Error; err != nil {
		return nil, err
	}
	return r.FindUserByID(ctx, userID)
}

// FindActiveAdminWithWhatsApp returns the primary active staff_admin user who has configured a WhatsApp number.
func (r *Repository) FindActiveAdminWithWhatsApp(ctx context.Context) (*User, error) {
	var user User
	err := r.db.WithContext(ctx).
		Where("deleted_at IS NULL AND staff_role = ? AND status = ? AND whatsapp <> ''", StaffRoleAdmin, UserStatusActive).
		Order("created_at ASC").
		First(&user).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, fmt.Errorf("finding active admin whatsapp: %w", err)
	}
	return &user, nil
}

// --- Organizations ---

func (r *Repository) FindOrgByID(ctx context.Context, id string) (*Organization, error) {
	var org Organization
	err := r.db.WithContext(ctx).First(&org, "id = ?", id).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, fmt.Errorf("finding org by id: %w", err)
	}
	return &org, nil
}

func (r *Repository) FindOrgBySlug(ctx context.Context, slug string) (*Organization, error) {
	var org Organization
	err := r.db.WithContext(ctx).First(&org, "slug = ?", slug).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, fmt.Errorf("finding org by slug: %w", err)
	}
	return &org, nil
}

func (r *Repository) CreateOrg(ctx context.Context, tx *gorm.DB, org *Organization) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Create(org).Error
}

func (r *Repository) UpdateOrg(ctx context.Context, org *Organization) error {
	return r.db.WithContext(ctx).Save(org).Error
}

func (r *Repository) ListOrgs(ctx context.Context, page, perPage int, q, status string, realOrgsOnly bool) ([]Organization, int64, error) {
	var orgs []Organization
	var total int64

	query := r.db.WithContext(ctx).Model(&Organization{})
	if q != "" {
		like := "%" + strings.ToLower(q) + "%"
		query = query.Where("LOWER(name) LIKE ? OR LOWER(slug) LIKE ?", like, like)
	}
	if status != "" && status != "all" {
		query = query.Where("status = ?", status)
	}
	if realOrgsOnly {
		query = query.Where("EXISTS (SELECT 1 FROM core_memberships m WHERE m.org_id = core_orgs.id) OR EXISTS (SELECT 1 FROM core_invites inv WHERE inv.org_id = core_orgs.id)")
	}

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	offset := (page - 1) * perPage
	err := query.Order("created_at DESC").Offset(offset).Limit(perPage).Find(&orgs).Error
	return orgs, total, err
}

// --- Memberships ---

func (r *Repository) FindMembershipsByUserID(ctx context.Context, userID string) ([]Membership, error) {
	var memberships []Membership
	err := r.db.WithContext(ctx).
		Joins("Org").
		Where("core_memberships.user_id = ?", userID).
		Find(&memberships).Error
	return memberships, err
}

func (r *Repository) FindMembership(ctx context.Context, orgID, userID string) (*Membership, error) {
	return r.FindMembershipTx(ctx, nil, orgID, userID)
}

func (r *Repository) FindMembershipTx(ctx context.Context, tx *gorm.DB, orgID, userID string) (*Membership, error) {
	var m Membership
	target := r.db
	if tx != nil {
		target = tx
	}
	err := target.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Preload("Org").
		Preload("User").
		Where("user_id = ?", userID).
		Take(&m).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &m, nil
}

func (r *Repository) FindMembershipByID(ctx context.Context, orgID, membershipID string) (*Membership, error) {
	return r.FindMembershipByIDTx(ctx, nil, orgID, membershipID)
}

func (r *Repository) FindMembershipByIDTx(ctx context.Context, tx *gorm.DB, orgID, membershipID string) (*Membership, error) {
	var m Membership
	target := r.db
	if tx != nil {
		target = tx
	}
	err := target.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Preload("User").
		Take(&m, "id = ?", membershipID).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &m, nil
}

func (r *Repository) ListMembers(ctx context.Context, orgID string) ([]Membership, error) {
	var members []Membership
	err := r.db.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Preload("User").
		Order("created_at ASC").
		Find(&members).Error
	return members, err
}

func (r *Repository) CreateMembership(ctx context.Context, tx *gorm.DB, m *Membership) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Create(m).Error
}

func (r *Repository) UpdateMembershipRole(ctx context.Context, orgID, membershipID, newRole string) error {
	return r.UpdateMembershipRoleTx(ctx, nil, orgID, membershipID, newRole)
}

func (r *Repository) UpdateMembershipRoleTx(ctx context.Context, tx *gorm.DB, orgID, membershipID, newRole string) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	res := target.WithContext(ctx).
		Model(&Membership{}).
		Scopes(db.TenantScope(orgID)).
		Where("id = ?", membershipID).
		Update("role", newRole)
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return gorm.ErrRecordNotFound
	}
	return nil
}

func (r *Repository) DeleteMembership(ctx context.Context, orgID, membershipID string) error {
	return r.DeleteMembershipTx(ctx, nil, orgID, membershipID)
}

func (r *Repository) DeleteMembershipTx(ctx context.Context, tx *gorm.DB, orgID, membershipID string) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	res := target.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Delete(&Membership{}, "id = ?", membershipID)
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return gorm.ErrRecordNotFound
	}
	return nil
}

func (r *Repository) LockOrgOwnerIDsForUpdate(ctx context.Context, tx *gorm.DB, orgID string) ([]string, error) {
	var ids []string
	err := tx.WithContext(ctx).
		Model(&Membership{}).
		Scopes(db.TenantScope(orgID)).
		Where("role = ?", RoleClientOwner).
		Order("id ASC").
		Clauses(clause.Locking{Strength: "UPDATE"}).
		Pluck("id", &ids).Error
	return ids, err
}

func (r *Repository) CountOwners(ctx context.Context, orgID string) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).
		Model(&Membership{}).
		Scopes(db.TenantScope(orgID)).
		Where("role = ?", RoleClientOwner).
		Count(&count).Error
	return count, err
}

// --- Sessions ---

func (r *Repository) CreateSession(ctx context.Context, session *Session) error {
	return r.db.WithContext(ctx).Create(session).Error
}

func (r *Repository) FindSessionByTokenHash(ctx context.Context, tokenHash string) (*Session, error) {
	var session Session
	err := r.db.WithContext(ctx).
		Joins("User").
		Where("core_sessions.token_hash = ?", tokenHash).
		Take(&session).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &session, nil
}

func (r *Repository) UpdateSessionLastSeen(ctx context.Context, sessionID string) error {
	return r.db.WithContext(ctx).
		Model(&Session{}).
		Where("id = ?", sessionID).
		Update("last_seen_at", time.Now().UTC()).Error
}

func (r *Repository) DeleteSession(ctx context.Context, sessionID string) error {
	return r.db.WithContext(ctx).Delete(&Session{}, "id = ?", sessionID).Error
}

func (r *Repository) RevokeAllUserSessions(ctx context.Context, userID string) error {
	return r.RevokeAllUserSessionsTx(ctx, nil, userID)
}

func (r *Repository) RevokeAllUserSessionsTx(ctx context.Context, tx *gorm.DB, userID string) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Where("user_id = ?", userID).Delete(&Session{}).Error
}

func (r *Repository) RevokeOtherUserSessions(ctx context.Context, userID, currentSessionID string) error {
	return r.RevokeOtherUserSessionsTx(ctx, nil, userID, currentSessionID)
}

func (r *Repository) RevokeOtherUserSessionsTx(ctx context.Context, tx *gorm.DB, userID, currentSessionID string) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Where("user_id = ? AND id != ?", userID, currentSessionID).Delete(&Session{}).Error
}

// PurgeExpiredAuthArtifacts removes stale expired sessions, password resets, and unaccepted invites in bounded batches.
func (r *Repository) PurgeExpiredAuthArtifacts(ctx context.Context) (int64, error) {
	now := time.Now().UTC()
	var totalDeleted int64

	// 1. Expired sessions (older than 1 hour past expiry)
	var sessIDs []string
	if err := r.db.WithContext(ctx).
		Model(&Session{}).
		Where("expires_at < ?", now.Add(-1*time.Hour)).
		Limit(1000).
		Pluck("id", &sessIDs).Error; err != nil {
		return totalDeleted, err
	}
	if len(sessIDs) > 0 {
		res := r.db.WithContext(ctx).Where("id IN ?", sessIDs).Delete(&Session{})
		if res.Error != nil {
			return totalDeleted, res.Error
		}
		totalDeleted += res.RowsAffected
	}

	// 2. Expired or used password resets older than 7 days
	var resetIDs []string
	if err := r.db.WithContext(ctx).
		Model(&PasswordReset{}).
		Where("expires_at < ? OR (used_at IS NOT NULL AND used_at < ?)", now.Add(-24*time.Hour), now.Add(-7*24*time.Hour)).
		Limit(1000).
		Pluck("id", &resetIDs).Error; err != nil {
		return totalDeleted, err
	}
	if len(resetIDs) > 0 {
		res := r.db.WithContext(ctx).Where("id IN ?", resetIDs).Delete(&PasswordReset{})
		if res.Error != nil {
			return totalDeleted, res.Error
		}
		totalDeleted += res.RowsAffected
	}

	// 3. Unaccepted invites expired more than 7 days ago
	var inviteIDs []string
	if err := r.db.WithContext(ctx).
		Model(&Invite{}).
		Where("accepted_at IS NULL AND expires_at < ?", now.Add(-7*24*time.Hour)).
		Limit(1000).
		Pluck("id", &inviteIDs).Error; err != nil {
		return totalDeleted, err
	}
	if len(inviteIDs) > 0 {
		res := r.db.WithContext(ctx).Where("id IN ?", inviteIDs).Delete(&Invite{})
		if res.Error != nil {
			return totalDeleted, res.Error
		}
		totalDeleted += res.RowsAffected
	}

	return totalDeleted, nil
}

// --- Invites ---

func (r *Repository) CreateInvite(ctx context.Context, tx *gorm.DB, invite *Invite) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Create(invite).Error
}

func (r *Repository) FindInviteByTokenHash(ctx context.Context, tokenHash string) (*Invite, error) {
	var invite Invite
	err := r.db.WithContext(ctx).
		Preload("Org").
		Where("token_hash = ?", tokenHash).
		First(&invite).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &invite, nil
}

func (r *Repository) FindInviteByID(ctx context.Context, orgID, inviteID string) (*Invite, error) {
	var invite Invite
	err := r.db.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		First(&invite, "id = ?", inviteID).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &invite, nil
}

func (r *Repository) ListInvites(ctx context.Context, orgID string) ([]Invite, error) {
	var invites []Invite
	err := r.db.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Where("accepted_at IS NULL AND expires_at > ?", time.Now().UTC()).
		Order("created_at DESC").
		Find(&invites).Error
	return invites, err
}

func (r *Repository) DeleteInvite(ctx context.Context, orgID, inviteID string) error {
	res := r.db.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Delete(&Invite{}, "id = ?", inviteID)
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return gorm.ErrRecordNotFound
	}
	return nil
}

func (r *Repository) LockInviteByTokenHashForUpdate(ctx context.Context, tx *gorm.DB, tokenHash string) (*Invite, error) {
	var invite Invite
	err := tx.WithContext(ctx).
		Preload("Org").
		Where("token_hash = ?", tokenHash).
		Clauses(clause.Locking{Strength: "UPDATE"}).
		Take(&invite).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &invite, nil
}

func (r *Repository) MarkInviteAccepted(ctx context.Context, tx *gorm.DB, inviteID string) error {
	now := time.Now().UTC()
	target := r.db
	if tx != nil {
		target = tx
	}
	res := target.WithContext(ctx).
		Model(&Invite{}).
		Where("id = ? AND accepted_at IS NULL", inviteID).
		Update("accepted_at", now)
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return ErrInviteNotFound
	}
	return nil
}

// --- Password Resets ---

func (r *Repository) CreatePasswordReset(ctx context.Context, tx *gorm.DB, pr *PasswordReset) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Create(pr).Error
}

func (r *Repository) FindPasswordResetByTokenHash(ctx context.Context, tokenHash string) (*PasswordReset, error) {
	var pr PasswordReset
	err := r.db.WithContext(ctx).
		Preload("User").
		Where("token_hash = ?", tokenHash).
		First(&pr).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &pr, nil
}

func (r *Repository) LockPasswordResetByTokenHashForUpdate(ctx context.Context, tx *gorm.DB, tokenHash string) (*PasswordReset, error) {
	var pr PasswordReset
	err := tx.WithContext(ctx).
		Where("token_hash = ? AND used_at IS NULL", tokenHash).
		Clauses(clause.Locking{Strength: "UPDATE"}).
		Take(&pr).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &pr, nil
}

func (r *Repository) MarkPasswordResetUsed(ctx context.Context, tx *gorm.DB, id string) error {
	now := time.Now().UTC()
	target := r.db
	if tx != nil {
		target = tx
	}
	res := target.WithContext(ctx).
		Model(&PasswordReset{}).
		Where("id = ? AND used_at IS NULL", id).
		Update("used_at", now)
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return ErrInvalidResetToken
	}
	return nil
}

// --- Audit Logs ---

func (r *Repository) ListAuditLogs(ctx context.Context, orgID *string, action, from, to string, page, perPage int) ([]AuditLog, int64, error) {
	var logs []AuditLog
	var total int64

	query := r.db.WithContext(ctx).Model(&AuditLog{})
	if orgID != nil && *orgID != "" {
		query = query.Where("org_id = ?", *orgID)
	}
	if action != "" && action != "all" {
		query = query.Where("action = ?", action)
	}
	if from != "" {
		if t, err := time.Parse(time.RFC3339, from); err == nil {
			query = query.Where("created_at >= ?", t)
		} else if t, err := time.Parse("2006-01-02", from); err == nil {
			query = query.Where("created_at >= ?", t)
		}
	}
	if to != "" {
		if t, err := time.Parse(time.RFC3339, to); err == nil {
			query = query.Where("created_at <= ?", t)
		} else if t, err := time.Parse("2006-01-02", to); err == nil {
			query = query.Where("created_at <= ?", t.Add(24*time.Hour-time.Nanosecond))
		}
	}

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	offset := (page - 1) * perPage
	err := query.Order("created_at DESC").Offset(offset).Limit(perPage).Find(&logs).Error
	return logs, total, err
}

// --- Notification Preferences ---

func (r *Repository) GetNotificationPrefs(ctx context.Context, userID string) ([]NotificationPref, error) {
	var prefs []NotificationPref
	err := r.db.WithContext(ctx).Where("user_id = ?", userID).Find(&prefs).Error
	return prefs, err
}

func (r *Repository) SetNotificationPref(ctx context.Context, userID, key string, enabled bool) error {
	now := time.Now().UTC()
	pref := NotificationPref{
		UserID:    userID,
		Key:       key,
		Enabled:   enabled,
		CreatedAt: now,
		UpdatedAt: now,
	}
	return r.db.WithContext(ctx).
		Clauses(clause.OnConflict{
			Columns: []clause.Column{{Name: "user_id"}, {Name: "key"}},
			DoUpdates: clause.Assignments(map[string]interface{}{
				"enabled":    enabled,
				"updated_at": now,
			}),
		}).
		Create(&pref).Error
}

func (r *Repository) IsNotificationEnabled(ctx context.Context, userEmailOrID, key string) (bool, error) {
	var pref NotificationPref
	// Match either by direct user_id or by email in core_users
	err := r.db.WithContext(ctx).
		Table("core_notification_prefs").
		Joins("LEFT JOIN core_users ON core_users.id = core_notification_prefs.user_id").
		Where("(core_notification_prefs.user_id = ? OR core_users.email = ?) AND core_notification_prefs.key = ?", userEmailOrID, userEmailOrID, key).
		First(&pref).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			// By default, notifications are enabled if not explicitly disabled
			return true, nil
		}
		return true, err
	}
	return pref.Enabled, nil
}
