package backlog

import (
	"encoding/json"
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

// UI Style constants
const (
	UIStyleClean        = "clean"
	UIStyleModern       = "modern"
	UIStyleMaximal      = "maximal"
	UIStyleNormal       = "normal"
	UIStyleGlassmorphic = "glassmorphic"
	UIStyleClay         = "clay"
	UIStyleCustom       = "custom"
)

// Color Theme constants
const (
	ColorThemeObsidian = "obsidian"
	ColorThemeBlue     = "blue"
	ColorThemeEmerald  = "emerald"
	ColorThemeAmber    = "amber"
	ColorThemeRose     = "rose"
	ColorThemeViolet   = "violet"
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
	ErrInvalidUIStyle        = errors.New("INVALID_UI_STYLE")
	ErrInvalidColorTheme          = errors.New("INVALID_COLOR_THEME")
	ErrInvalidScheduleDates       = errors.New("INVALID_SCHEDULE_DATES")
	ErrStaffScopeMutationForbidden = errors.New("STAFF_SCOPE_MUTATION_FORBIDDEN")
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

// IsValidUIStyle validates request UI style preset.
func IsValidUIStyle(style string) bool {
	switch style {
	case UIStyleClean, UIStyleModern, UIStyleMaximal, UIStyleNormal, UIStyleGlassmorphic, UIStyleClay, UIStyleCustom:
		return true
	default:
		return false
	}
}

// IsValidOptionalHexColor validates an optional #RRGGBB hex string.
func IsValidOptionalHexColor(c string) bool {
	if c == "" {
		return true
	}
	if len(c) != 7 || c[0] != '#' {
		return false
	}
	for i := 1; i < len(c); i++ {
		ch := c[i]
		isHex := (ch >= '0' && ch <= '9') || (ch >= 'a' && ch <= 'f') || (ch >= 'A' && ch <= 'F')
		if !isHex {
			return false
		}
	}
	return true
}

// IsValidColorTheme validates request color theme preset or #RRGGBB hex code.
func IsValidColorTheme(theme string) bool {
	switch theme {
	case ColorThemeObsidian, ColorThemeBlue, ColorThemeEmerald, ColorThemeAmber, ColorThemeRose, ColorThemeViolet:
		return true
	}
	if len(theme) != 7 || theme[0] != '#' {
		return false
	}
	for i := 1; i < len(theme); i++ {
		c := theme[i]
		isHex := (c >= '0' && c <= '9') || (c >= 'a' && c <= 'f') || (c >= 'A' && c <= 'F')
		if !isHex {
			return false
		}
	}
	return true
}

// RoadmapItem represents a single prioritized feature item confirmed by developer.
type RoadmapItem struct {
	ID             string `json:"id"`
	Title          string `json:"title"`
	Description    string `json:"description,omitempty"`
	Kind           string `json:"kind,omitempty"`
	PriorityOrder  int    `json:"priority_order"`
	Done           bool   `json:"done"`
	StartDate      string `json:"start_date,omitempty"`
	EndDate        string `json:"end_date,omitempty"`
	CompletionNote string `json:"completion_note,omitempty"`
	CompletedAt    string `json:"completed_at,omitempty"`
	ClientReadAt   string `json:"client_read_at,omitempty"`
	ProofAssetID   string `json:"proof_asset_id,omitempty"`
	ProofAssetName string `json:"proof_asset_name,omitempty"`
	ProofExpiresAt string `json:"proof_expires_at,omitempty"`
}

// ReferenceMediaItem represents a client visual reference uploaded with a request.
type ReferenceMediaItem struct {
	AssetID      string `json:"asset_id"`
	OriginalName string `json:"original_name"`
	MimeType     string `json:"mime_type"`
	SizeBytes    int64  `json:"size_bytes"`
	ExpiresAt    string `json:"expires_at"`
	DBPurgeAt    string `json:"db_purge_at"`
	CreatedAt    string `json:"created_at,omitempty"`
}

// Request represents a backlog request item.
type Request struct {
	ID                 string               `gorm:"primaryKey" json:"id"`
	OrgID              string               `gorm:"index;not null" json:"org_id"`
	OrgName            string               `gorm:"-" json:"org_name,omitempty"`
	RequestNumber      int64                `gorm:"not null" json:"request_number"`
	FormattedNumber    string               `gorm:"-" json:"formatted_number"`
	Title              string               `gorm:"not null" json:"title"`
	Description        string               `gorm:"not null" json:"description"`
	AcceptanceCriteria string               `gorm:"not null;default:''" json:"acceptance_criteria"`
	Kind               string               `gorm:"not null" json:"kind"`
	Priority           string               `gorm:"default:'normal'" json:"priority"`
	UIStyle            string               `gorm:"column:ui_style;not null;default:'modern'" json:"ui_style"`
	UIStyleNote        string               `gorm:"column:ui_style_note;not null;default:''" json:"ui_style_note,omitempty"`
	ColorTheme         string               `gorm:"column:color_theme;not null;default:'obsidian'" json:"color_theme"`
	SecondaryColor     string               `gorm:"column:secondary_color;not null;default:''" json:"secondary_color,omitempty"`
	AccentColor        string               `gorm:"column:accent_color;not null;default:''" json:"accent_color,omitempty"`
	EstimatedDuration  string               `gorm:"column:estimated_duration;not null;default:''" json:"estimated_duration"`
	DeveloperNote      string               `gorm:"column:developer_note;not null;default:''" json:"developer_note"`
	TargetStartTime    *time.Time           `gorm:"column:target_start_date;type:date" json:"-"`
	TargetEndTime      *time.Time           `gorm:"column:target_end_date;type:date" json:"-"`
	TargetStartDate    string               `gorm:"-" json:"target_start_date,omitempty"`
	TargetEndDate      string               `gorm:"-" json:"target_end_date,omitempty"`
	ClientReordered    bool                 `gorm:"column:client_reordered;not null;default:false" json:"client_reordered"`
	ConfirmedAt        *time.Time           `gorm:"column:confirmed_at" json:"confirmed_at"`
	ConfirmedByName    string               `gorm:"column:confirmed_by_name;not null;default:''" json:"confirmed_by_name"`
	RoadmapJSON        string               `gorm:"column:roadmap_items;type:jsonb;not null;default:'[]'" json:"-"`
	RoadmapItems       []RoadmapItem        `gorm:"-" json:"roadmap_items"`
	ReferenceMediaJSON string               `gorm:"column:reference_media;type:jsonb;not null;default:'[]'" json:"-"`
	ReferenceMedia     []ReferenceMediaItem `gorm:"-" json:"reference_media,omitempty"`
	Status             string               `gorm:"default:'inbox'" json:"status"`
	Position           float64              `gorm:"default:0" json:"position"`
	RequestedBy        string               `gorm:"not null" json:"requested_by"`
	RequestedByName    string               `gorm:"not null" json:"requested_by_name"`
	StartedAt          *time.Time           `json:"started_at"`
	DoneAt             *time.Time           `json:"done_at"`
	CreatedAt          time.Time            `json:"created_at"`
	UpdatedAt          time.Time            `json:"updated_at"`
}

// SyncRoadmapJSON serializes RoadmapItems and ReferenceMedia for persistence.
func (r *Request) SyncRoadmapJSON() {
	if r.TargetStartTime != nil {
		r.TargetStartDate = r.TargetStartTime.UTC().Format("2006-01-02")
	} else {
		r.TargetStartDate = ""
	}
	if r.TargetEndTime != nil {
		r.TargetEndDate = r.TargetEndTime.UTC().Format("2006-01-02")
	} else {
		r.TargetEndDate = ""
	}
	if r.RoadmapItems == nil {
		r.RoadmapItems = []RoadmapItem{}
	}
	raw, err := json.Marshal(r.RoadmapItems)
	if err != nil {
		r.RoadmapJSON = "[]"
	} else {
		r.RoadmapJSON = string(raw)
	}
	if r.ReferenceMedia == nil {
		r.ReferenceMedia = []ReferenceMediaItem{}
	}
	rawMedia, err := json.Marshal(r.ReferenceMedia)
	if err != nil {
		r.ReferenceMediaJSON = "[]"
	} else {
		r.ReferenceMediaJSON = string(rawMedia)
	}
}

func (r *Request) AfterFind(tx *gorm.DB) error {
	if r.FormattedNumber == "" && r.RequestNumber > 0 {
		r.FormattedNumber = fmt.Sprintf("REQ-%d", r.RequestNumber)
	}
	if r.UIStyle == "" {
		r.UIStyle = UIStyleModern
	}
	if r.ColorTheme == "" {
		r.ColorTheme = ColorThemeObsidian
	}
	if r.TargetStartTime != nil {
		r.TargetStartDate = r.TargetStartTime.UTC().Format("2006-01-02")
	} else {
		r.TargetStartDate = ""
	}
	if r.TargetEndTime != nil {
		r.TargetEndDate = r.TargetEndTime.UTC().Format("2006-01-02")
	} else {
		r.TargetEndDate = ""
	}
	if r.RoadmapItems == nil {
		if r.RoadmapJSON != "" {
			var parsed []RoadmapItem
			if err := json.Unmarshal([]byte(r.RoadmapJSON), &parsed); err == nil && parsed != nil {
				r.RoadmapItems = parsed
			} else {
				r.RoadmapItems = []RoadmapItem{}
			}
		} else {
			r.RoadmapItems = []RoadmapItem{}
		}
	}
	if r.ReferenceMedia == nil {
		if r.ReferenceMediaJSON != "" {
			var parsedMedia []ReferenceMediaItem
			if err := json.Unmarshal([]byte(r.ReferenceMediaJSON), &parsedMedia); err == nil && parsedMedia != nil {
				r.ReferenceMedia = parsedMedia
			} else {
				r.ReferenceMedia = []ReferenceMediaItem{}
			}
		} else {
			r.ReferenceMedia = []ReferenceMediaItem{}
		}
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
	Title              string               `json:"title" binding:"required,min=3,max=120"`
	Description        string               `json:"description" binding:"required,min=10"`
	AcceptanceCriteria string               `json:"acceptance_criteria"`
	Kind               string               `json:"kind"`
	Priority           string               `json:"priority"`
	UIStyle            string               `json:"ui_style"`
	UIStyleNote        string               `json:"ui_style_note"`
	ColorTheme         string               `json:"color_theme"`
	SecondaryColor     string               `json:"secondary_color"`
	AccentColor        string               `json:"accent_color"`
	RoadmapItems       []RoadmapItem        `json:"roadmap_items"`
	ReferenceMedia     []ReferenceMediaItem `json:"reference_media"`
}

// UpdateRequestInput defines payload for updating a request.
type UpdateRequestInput struct {
	Title                *string               `json:"title"`
	Description          *string               `json:"description"`
	AcceptanceCriteria   *string               `json:"acceptance_criteria"`
	Kind                 *string               `json:"kind"`
	Priority             *string               `json:"priority"`
	UIStyle              *string               `json:"ui_style"`
	UIStyleNote          *string               `json:"ui_style_note"`
	ColorTheme           *string               `json:"color_theme"`
	SecondaryColor       *string               `json:"secondary_color"`
	AccentColor          *string               `json:"accent_color"`
	Position             *float64              `json:"position"`
	TargetStartDate      *string               `json:"target_start_date"`
	TargetEndDate        *string               `json:"target_end_date"`
	EstimatedDuration    *string               `json:"estimated_duration"`
	DeveloperNote        *string               `json:"developer_note"`
	ClearClientReordered *bool                 `json:"clear_client_reordered"`
	ReferenceMedia       *[]ReferenceMediaItem `json:"reference_media"`
}

// ConfirmEstimateInput defines staff payload for confirming timeline estimate and feature roadmap.
type ConfirmEstimateInput struct {
	EstimatedDuration string        `json:"estimated_duration"`
	DeveloperNote     string        `json:"developer_note"`
	TargetStartDate   string        `json:"target_start_date"`
	TargetEndDate     string        `json:"target_end_date"`
	RoadmapItems      []RoadmapItem `json:"roadmap_items"`
	AutoPlan          bool          `json:"auto_plan"`
}

// UpdateRoadmapInput defines payload for updating/reordering prioritized feature items.
type UpdateRoadmapInput struct {
	RoadmapItems []RoadmapItem `json:"roadmap_items" binding:"required"`
}

// MarkRoadmapReadInput defines payload for marking completed roadmap items as read by client.
type MarkRoadmapReadInput struct {
	ItemIDs []string `json:"item_ids"`
}

// ReorderRequestsInput defines payload for reordering requests/projects by priority.
type ReorderRequestsInput struct {
	OrderedIDs []string `json:"ordered_ids" binding:"required"`
}

// AddRoadmapItemInput defines payload for appending a sub-request/milestone to a project.
type AddRoadmapItemInput struct {
	Title       string `json:"title" binding:"required,min=2,max=160"`
	Description string `json:"description"`
	Kind        string `json:"kind"`
	StartDate   string `json:"start_date"`
	EndDate     string `json:"end_date"`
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
	OrgID            string
	Status           string
	Kind             string
	Priority         string
	Query            string
	Sort             string
	RealOrgsOnly     bool
	UnconfirmedOnly  bool
	ExcludeCancelled bool
	ScheduledOnly    bool
	FromDate         string
	ToDate           string
	Offset           int
	Limit            int
}
