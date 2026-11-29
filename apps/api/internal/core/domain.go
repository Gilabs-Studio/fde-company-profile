package core

import (
	"time"

	"gorm.io/gorm"
)

// User staff roles
const (
	StaffRoleAdmin    = "staff_admin"
	StaffRoleEngineer = "staff_engineer"
)

// Client organization membership roles
const (
	RoleClientOwner  = "client_owner"
	RoleClientMember = "client_member"
)

// Organization statuses
const (
	OrgStatusActive    = "active"
	OrgStatusSuspended = "suspended"
)

// User statuses
const (
	UserStatusActive    = "active"
	UserStatusSuspended = "suspended"
)

// Permission identifiers
const (
	PermOrgRead           = "org:read"
	PermOrgUpdate         = "org:update"
	PermTeamRead          = "team:read"
	PermTeamInvite        = "team:invite"
	PermTeamManage        = "team:manage"
	PermStaffAccess         = "staff:access"
	PermStaffOrgsManage     = "staff:orgs:manage"
	PermStaffAuditRead      = "staff:audit:read"
	PermStaffFeedbackManage = "staff:feedback:manage"
	PermStaffTeamManage     = "staff:team:manage"
	PermBacklogRead       = "backlog:read"
	PermBacklogCreate     = "backlog:create"
	PermBacklogPrioritize = "backlog:prioritize"
	PermBacklogReview     = "backlog:review"
	PermBacklogApprove    = "backlog:approve"
	PermBacklogSchedule   = "backlog:schedule"
	PermBillingManage     = "billing:manage"
	PermMaintenanceRead    = "maintenance:read"
	PermMaintenanceRequest = "maintenance:request"
	PermMaintenanceManage  = "maintenance:manage"
)

// PermissionsForRole returns the list of permissions granted to a given staff role and client role.
func PermissionsForRole(staffRole string, clientRole string) []string {
	permsMap := make(map[string]bool)

	switch staffRole {
	case StaffRoleAdmin:
		permsMap[PermStaffAccess] = true
		permsMap[PermStaffOrgsManage] = true
		permsMap[PermStaffAuditRead] = true
		permsMap[PermStaffFeedbackManage] = true
		permsMap[PermStaffTeamManage] = true
		permsMap[PermOrgRead] = true
		permsMap[PermOrgUpdate] = true
		permsMap[PermTeamRead] = true
		permsMap[PermTeamInvite] = true
		permsMap[PermTeamManage] = true
		permsMap[PermBillingManage] = true
	case StaffRoleEngineer:
		permsMap[PermStaffAccess] = true
		permsMap[PermStaffAuditRead] = true
		permsMap[PermOrgRead] = true
		permsMap[PermTeamRead] = true
		permsMap[PermBacklogRead] = true
		permsMap[PermBacklogApprove] = true
		permsMap[PermBacklogSchedule] = true
		permsMap[PermMaintenanceRead] = true
		permsMap[PermMaintenanceManage] = true
	}

	switch clientRole {
	case RoleClientOwner:
		permsMap[PermOrgRead] = true
		permsMap[PermOrgUpdate] = true
		permsMap[PermTeamRead] = true
		permsMap[PermTeamInvite] = true
		permsMap[PermTeamManage] = true
		permsMap[PermBacklogRead] = true
		permsMap[PermBacklogCreate] = true
		permsMap[PermBacklogPrioritize] = true
		permsMap[PermBacklogReview] = true
		permsMap[PermBillingManage] = true
		permsMap[PermMaintenanceRead] = true
		permsMap[PermMaintenanceRequest] = true
	case RoleClientMember:
		permsMap[PermOrgRead] = true
		permsMap[PermTeamRead] = true
		permsMap[PermBacklogRead] = true
		permsMap[PermBacklogCreate] = true
		permsMap[PermBacklogPrioritize] = true
		permsMap[PermBacklogReview] = true
		permsMap[PermMaintenanceRead] = true
		permsMap[PermMaintenanceRequest] = true
	}

	res := make([]string, 0, len(permsMap))
	for p := range permsMap {
		res = append(res, p)
	}
	return res
}

// User represents a system user (either staff or client member).
type User struct {
	ID           string         `gorm:"primaryKey" json:"id"`
	Email        string         `gorm:"uniqueIndex;not null" json:"email"`
	Name         string         `gorm:"not null" json:"name"`
	Whatsapp     string         `gorm:"column:whatsapp;not null;default:''" json:"whatsapp"`
	PasswordHash string         `gorm:"not null" json:"-"`
	StaffRole    string         `gorm:"default:''" json:"staff_role"`
	Status       string         `gorm:"not null;default:'active'" json:"status"`
	CreatedAt    time.Time      `json:"created_at"`
	UpdatedAt    time.Time      `json:"updated_at"`
	DeletedAt    gorm.DeletedAt `gorm:"index" json:"-"`
}

func (User) TableName() string {
	return "core_users"
}

// Organization represents a client tenant organization.
type Organization struct {
	ID              string         `gorm:"primaryKey" json:"id"`
	Name            string         `gorm:"not null" json:"name"`
	Slug            string         `gorm:"uniqueIndex;not null" json:"slug"`
	Status          string         `gorm:"default:'active'" json:"status"`
	ActiveSlotLimit int            `gorm:"default:1" json:"active_slot_limit"`
	CreatedAt       time.Time      `json:"created_at"`
	UpdatedAt       time.Time      `json:"updated_at"`
	DeletedAt       gorm.DeletedAt `gorm:"index" json:"-"`
}

func (Organization) TableName() string {
	return "core_orgs"
}

// Membership maps a user to an organization with a specific role.
type Membership struct {
	ID        string    `gorm:"primaryKey" json:"id"`
	UserID    string    `gorm:"not null;index" json:"user_id"`
	OrgID     string    `gorm:"not null;index" json:"org_id"`
	Role      string    `gorm:"not null" json:"role"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`

	User *User         `gorm:"foreignKey:UserID" json:"user,omitempty"`
	Org  *Organization `gorm:"foreignKey:OrgID" json:"org,omitempty"`
}

func (Membership) TableName() string {
	return "core_memberships"
}

// Session represents an active login session.
type Session struct {
	ID         string    `gorm:"primaryKey" json:"id"`
	UserID     string    `gorm:"not null;index" json:"user_id"`
	TokenHash  string    `gorm:"uniqueIndex;not null" json:"-"`
	IPAddress  string    `json:"ip_address"`
	UserAgent  string    `json:"user_agent"`
	ExpiresAt  time.Time `gorm:"index;not null" json:"expires_at"`
	LastSeenAt time.Time `gorm:"not null" json:"last_seen_at"`
	CreatedAt  time.Time `json:"created_at"`

	User *User `gorm:"foreignKey:UserID" json:"user,omitempty"`
}

func (Session) TableName() string {
	return "core_sessions"
}

// Invite represents an invitation to join an organization.
type Invite struct {
	ID         string     `gorm:"primaryKey" json:"id"`
	OrgID      string     `gorm:"not null;index" json:"org_id"`
	Email      string     `gorm:"not null" json:"email"`
	Role       string     `gorm:"not null" json:"role"`
	TokenHash  string     `gorm:"uniqueIndex;not null" json:"-"`
	InvitedBy  string     `gorm:"not null" json:"invited_by"`
	ExpiresAt  time.Time  `gorm:"not null" json:"expires_at"`
	AcceptedAt *time.Time `json:"accepted_at"`
	CreatedAt  time.Time  `json:"created_at"`

	Org *Organization `gorm:"foreignKey:OrgID" json:"org,omitempty"`
}

func (Invite) TableName() string {
	return "core_invites"
}

// PasswordReset represents a pending password reset request.
type PasswordReset struct {
	ID        string     `gorm:"primaryKey" json:"id"`
	UserID    string     `gorm:"not null;index" json:"user_id"`
	TokenHash string     `gorm:"uniqueIndex;not null" json:"-"`
	ExpiresAt time.Time  `gorm:"not null" json:"expires_at"`
	UsedAt    *time.Time `json:"used_at"`
	CreatedAt time.Time  `json:"created_at"`

	User *User `gorm:"foreignKey:UserID" json:"user,omitempty"`
}

func (PasswordReset) TableName() string {
	return "core_password_resets"
}

// AuditLog tracks mutation actions in the system.
type AuditLog struct {
	ID         string    `gorm:"primaryKey" json:"id"`
	OrgID      *string   `gorm:"index" json:"org_id"`
	UserID     *string   `gorm:"index" json:"user_id"`
	Action     string    `gorm:"not null" json:"action"`
	TargetType string    `gorm:"not null" json:"target_type"`
	TargetID   string    `gorm:"not null" json:"target_id"`
	Details    string    `gorm:"type:jsonb" json:"details"`
	IPAddress  string    `json:"ip_address"`
	UserAgent  string    `json:"user_agent"`
	CreatedAt  time.Time `gorm:"index" json:"created_at"`
}

func (AuditLog) TableName() string {
	return "core_audit_logs"
}

// Counter represents an atomic sequential counter per organization and key.
type Counter struct {
	OrgID      string    `gorm:"primaryKey" json:"org_id"`
	Key        string    `gorm:"primaryKey" json:"key"`
	CurrentVal int64     `gorm:"not null;default:0" json:"current_val"`
	UpdatedAt  time.Time `gorm:"not null" json:"updated_at"`
}

func (Counter) TableName() string {
	return "core_counters"
}

// NotificationPref represents a user's notification preferences for a specific notification type.
type NotificationPref struct {
	UserID    string    `gorm:"primaryKey;column:user_id" json:"user_id"`
	Key       string    `gorm:"primaryKey;column:key" json:"key"`
	Enabled   bool      `gorm:"column:enabled;not null" json:"enabled"`
	CreatedAt time.Time `gorm:"column:created_at" json:"created_at"`
	UpdatedAt time.Time `gorm:"column:updated_at" json:"updated_at"`
}

func (NotificationPref) TableName() string {
	return "core_notification_prefs"
}

// NotificationPreferenceDTO is sent to the client with descriptive metadata.
type NotificationPreferenceDTO struct {
	Key         string `json:"key"`
	Label       string `json:"label"`
	Description string `json:"description"`
	Category    string `json:"category"`
	Enabled     bool   `json:"enabled"`
	IsSecurity  bool   `json:"is_security"`
}
