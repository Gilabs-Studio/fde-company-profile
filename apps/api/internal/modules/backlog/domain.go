package backlog

import (
	"errors"
	"fmt"
	"time"

	"gorm.io/gorm"
)

// Status constants
const (
	StatusInbox     = "inbox"
	StatusPlanned   = "planned"
	StatusActive    = "active"
	StatusInReview  = "in_review"
	StatusDone      = "done"
	StatusParked    = "parked"
	StatusCancelled = "cancelled"
)

// Kind constants
const (
	KindFeature     = "feature"
	KindBug         = "bug"
	KindImprovement = "improvement"
	KindIntegration = "integration"
	KindQuestion    = "question"
)

// Priority constants
const (
	PriorityLow    = "low"
	PriorityNormal = "normal"
	PriorityHigh   = "high"
	PriorityUrgent = "urgent"
)

// Actor type constants
const (
	ActorTypeClient = "client"
	ActorTypeStaff  = "staff"
)

// Error definitions
var (
	ErrSlotFull              = errors.New("BACKLOG_SLOT_FULL")
	ErrRequestNotFound       = errors.New("NOT_FOUND")
	ErrInvalidTransition     = errors.New("INVALID_STATUS_TRANSITION")
	ErrTransitionForbidden   = errors.New("TRANSITION_FORBIDDEN")
	ErrOnlyInboxEditable     = errors.New("ONLY_INBOX_EDITABLE")
	ErrRevisionNotesRequired = errors.New("REVISION_NOTES_REQUIRED")
	ErrInvalidKind           = errors.New("INVALID_KIND")
	ErrInvalidPriority       = errors.New("INVALID_PRIORITY")
)

// IsValidKind validates request kind.
func IsValidKind(k string) bool {
	switch k {
	case KindFeature, KindBug, KindImprovement, KindIntegration, KindQuestion:
		return true
	default:
		return false
	}
}

// IsValidPriority validates request priority.
func IsValidPriority(p string) bool {
	switch p {
	case PriorityLow, PriorityNormal, PriorityHigh, PriorityUrgent:
		return true
	default:
		return false
	}
}

// IsValidStatus validates request status.
func IsValidStatus(s string) bool {
	switch s {
	case StatusInbox, StatusPlanned, StatusActive, StatusInReview, StatusDone, StatusParked, StatusCancelled:
		return true
	default:
		return false
	}
}

// Request represents a backlog request item.
type Request struct {
	ID                 string     `gorm:"primaryKey" json:"id"`
	OrgID              string     `gorm:"index;not null" json:"org_id"`
	RequestNumber      int64      `gorm:"not null" json:"request_number"`
	FormattedNumber    string     `gorm:"-" json:"formatted_number"`
	Title              string     `gorm:"not null" json:"title"`
	Description        string     `gorm:"not null" json:"description"`
	AcceptanceCriteria string     `gorm:"not null;default:''" json:"acceptance_criteria"`
	Kind               string     `gorm:"not null" json:"kind"`
	Priority           string     `gorm:"default:'normal'" json:"priority"`
	Status             string     `gorm:"default:'inbox'" json:"status"`
	Position           float64    `gorm:"default:0" json:"position"`
	RequestedBy        string     `gorm:"not null" json:"requested_by"`
	RequestedByName    string     `gorm:"not null" json:"requested_by_name"`
	StartedAt          *time.Time `json:"started_at"`
	DoneAt             *time.Time `json:"done_at"`
	CreatedAt          time.Time  `json:"created_at"`
	UpdatedAt          time.Time  `json:"updated_at"`
}

func (r *Request) AfterFind(tx *gorm.DB) error {
	if r.FormattedNumber == "" && r.RequestNumber > 0 {
		r.FormattedNumber = fmt.Sprintf("REQ-%d", r.RequestNumber)
	}
	return nil
}

func (Request) TableName() string {
	return "bl_requests"
}

// Comment represents a discussion comment or internal staff note.
type Comment struct {
	ID         string    `gorm:"primaryKey" json:"id"`
	OrgID      string    `gorm:"index;not null" json:"org_id"`
	RequestID  string    `gorm:"index;not null" json:"request_id"`
	Body       string    `gorm:"not null" json:"body"`
	AuthorID   string    `gorm:"not null" json:"author_id"`
	AuthorName string    `gorm:"not null" json:"author_name"`
	IsInternal bool      `gorm:"default:false" json:"is_internal"`
	CreatedAt  time.Time `json:"created_at"`
}

func (Comment) TableName() string {
	return "bl_comments"
}

// StatusHistory records each status transition on a request.
type StatusHistory struct {
	ID         string    `gorm:"primaryKey" json:"id"`
	OrgID      string    `gorm:"index;not null" json:"org_id"`
	RequestID  string    `gorm:"index;not null" json:"request_id"`
	FromStatus string    `gorm:"not null" json:"from_status"`
	ToStatus   string    `gorm:"not null" json:"to_status"`
	ActorID    string    `gorm:"not null" json:"actor_id"`
	ActorName  string    `gorm:"not null" json:"actor_name"`
	ActorType  string    `gorm:"not null" json:"actor_type"`
	Notes      string    `gorm:"default:''" json:"notes"`
	CreatedAt  time.Time `json:"created_at"`
}

func (StatusHistory) TableName() string {
	return "bl_status_history"
}

// CapacityInfo represents active slot limit and status counts.
type CapacityInfo struct {
	ActiveSlotsUsed int            `json:"active_slots_used"`
	ActiveSlotLimit int            `json:"active_slot_limit"`
	StatusCounts    map[string]int `json:"status_counts"`
}

// CreateRequestInput defines payload for creating a request.
type CreateRequestInput struct {
	Title              string `json:"title" binding:"required,min=3,max=120"`
	Description        string `json:"description" binding:"required,min=10"`
	AcceptanceCriteria string `json:"acceptance_criteria"`
	Kind               string `json:"kind" binding:"required"`
	Priority           string `json:"priority"`
}

// UpdateRequestInput defines payload for updating a request.
type UpdateRequestInput struct {
	Title              *string  `json:"title"`
	Description        *string  `json:"description"`
	AcceptanceCriteria *string  `json:"acceptance_criteria"`
	Kind               *string  `json:"kind"`
	Priority           *string  `json:"priority"`
	Position           *float64 `json:"position"`
}

// TransitionInput defines payload for status transition.
type TransitionInput struct {
	ToStatus string `json:"to_status" binding:"required"`
	Notes    string `json:"notes"`
}

// CreateCommentInput defines payload for adding a comment.
type CreateCommentInput struct {
	Body       string `json:"body" binding:"required"`
	IsInternal bool   `json:"is_internal"`
}

// ListRequestsFilter defines filtering, search, and pagination parameters.
type ListRequestsFilter struct {
	OrgID    string
	Status   string
	Kind     string
	Priority string
	Query    string
	Sort     string
	Offset   int
	Limit    int
}
