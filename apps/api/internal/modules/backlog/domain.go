package backlog

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/url"
	"strings"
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

// Granular roadmap item status constants
const (
	ItemStatusQueued     = "queued"
	ItemStatusScheduled  = "scheduled"
	ItemStatusInProgress = "in_progress"
	ItemStatusDone       = "done"
	ItemStatusCancelled  = "cancelled"
)

// Request origin constants
const (
	OriginSelfService  = "self_service"
	OriginConsultation = "consultation"
)

// Consultation status & mode constants
const (
	ConsultationStatusDraft              = "draft"
	ConsultationStatusRequested          = "requested"
	ConsultationStatusSubmitted          = "submitted"
	ConsultationStatusNeedsClarification = "needs_clarification"
	ConsultationStatusScheduled          = "scheduled"
	ConsultationStatusBriefReady         = "brief_ready"
	ConsultationStatusConverted          = "converted"
	ConsultationStatusCancelled          = "cancelled"

	ConsultationModeCall    = "call"
	ConsultationModeWritten = "written"
)

// Change request constants
const (
	ChangeTargetProject = "project"
	ChangeTargetFeature = "feature"

	ChangeActionEdit   = "edit"
	ChangeActionRemove = "remove"
	ChangeActionCancel = "cancel"

	ChangeStatusPending  = "pending"
	ChangeStatusApproved = "approved"
	ChangeStatusRejected = "rejected"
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
	ErrSlotFull                    = errors.New("BACKLOG_SLOT_FULL")
	ErrRequestNotFound             = errors.New("NOT_FOUND")
	ErrInvalidTransition           = errors.New("INVALID_STATUS_TRANSITION")
	ErrTransitionForbidden         = errors.New("TRANSITION_FORBIDDEN")
	ErrOnlyInboxEditable           = errors.New("ONLY_INBOX_EDITABLE")
	ErrRevisionNotesRequired       = errors.New("REVISION_NOTES_REQUIRED")
	ErrInvalidKind                 = errors.New("INVALID_KIND")
	ErrInvalidPriority             = errors.New("INVALID_PRIORITY")
	ErrInvalidUIStyle              = errors.New("INVALID_UI_STYLE")
	ErrInvalidColorTheme           = errors.New("INVALID_COLOR_THEME")
	ErrInvalidScheduleDates        = errors.New("INVALID_SCHEDULE_DATES")
	ErrStaffScopeMutationForbidden = errors.New("STAFF_SCOPE_MUTATION_FORBIDDEN")
	ErrConsultationNotFound         = errors.New("CONSULTATION_NOT_FOUND")
	ErrConsultationInvalidState     = errors.New("CONSULTATION_INVALID_STATE")
	ErrConsultationMaxClarifications = errors.New("CONSULTATION_MAX_CLARIFICATIONS")
	ErrChangeRequestNotFound       = errors.New("CHANGE_REQUEST_NOT_FOUND")
	ErrChangeRequestRequired       = errors.New("CHANGE_REQUEST_REQUIRED")
	ErrCompletedItemImmutable      = errors.New("COMPLETED_ITEM_IMMUTABLE")
	ErrDuplicatePendingChange      = errors.New("DUPLICATE_PENDING_CHANGE")
	ErrVersionConflict             = errors.New("VERSION_CONFLICT")
	ErrRoadmapItemNotFound         = errors.New("ROADMAP_ITEM_NOT_FOUND")
	ErrInvalidChangeRequest        = errors.New("INVALID_CHANGE_REQUEST")
	ErrInvalidReferenceURL         = errors.New("invalid reference media url")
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
	ID              string `json:"id"`
	Title           string `json:"title"`
	Description     string `json:"description,omitempty"`
	Kind            string `json:"kind,omitempty"`
	Status          string `json:"status,omitempty"`
	PriorityOrder   int    `json:"priority_order"`
	Done            bool   `json:"done"`
	StartDate       string `json:"start_date,omitempty"`
	EndDate         string `json:"end_date,omitempty"`
	CompletionNote  string `json:"completion_note,omitempty"`
	CompletedAt     string `json:"completed_at,omitempty"`
	CompletedByID   string `json:"completed_by_id,omitempty"`
	CompletedByName string `json:"completed_by_name,omitempty"`
	ClientReadAt    string `json:"client_read_at,omitempty"`
	ProofAssetID    string `json:"proof_asset_id,omitempty"`
	ProofAssetName  string `json:"proof_asset_name,omitempty"`
	ProofExpiresAt  string `json:"proof_expires_at,omitempty"`
}

// SyncItemStatus keeps Done and granular Status consistent.
func (item *RoadmapItem) SyncItemStatus() {
	if item.Done || item.Status == ItemStatusDone {
		item.Done = true
		item.Status = ItemStatusDone
		return
	}
	if item.Status == ItemStatusCancelled {
		item.Done = false
		return
	}
	if item.Status == ItemStatusInProgress {
		item.Done = false
		return
	}
	if item.StartDate != "" && item.EndDate != "" {
		item.Status = ItemStatusScheduled
		return
	}
	item.Status = ItemStatusQueued
}

// ReferenceMediaItem represents a client visual reference uploaded with a request or linked via Google Drive.
type ReferenceMediaItem struct {
	AssetID      string `json:"asset_id"`
	ExternalURL  string `json:"external_url,omitempty"`
	OriginalName string `json:"original_name"`
	MimeType     string `json:"mime_type"`
	SizeBytes    int64  `json:"size_bytes"`
	GroupLabel   string `json:"group_label,omitempty"`
	Status       string `json:"status,omitempty"`
	PurgedAt     string `json:"purged_at,omitempty"`
	ExpiresAt    string `json:"expires_at"`
	DBPurgeAt    string `json:"db_purge_at"`
	CreatedAt    string `json:"created_at,omitempty"`
}

// SanitizeReferenceMedia validates external Google Drive reference URLs and normalizes media items.
func SanitizeReferenceMedia(items []ReferenceMediaItem) ([]ReferenceMediaItem, error) {
	if len(items) == 0 {
		return items, nil
	}
	sanitized := make([]ReferenceMediaItem, 0, len(items))
	for _, item := range items {
		extURL := strings.TrimSpace(item.ExternalURL)
		if extURL != "" {
			parsed, err := url.Parse(extURL)
			if err != nil || parsed.Scheme != "https" {
				return nil, ErrInvalidReferenceURL
			}
			host := strings.ToLower(parsed.Hostname())
			if host != "drive.google.com" && host != "docs.google.com" {
				return nil, ErrInvalidReferenceURL
			}
			origName := strings.TrimSpace(item.OriginalName)
			if origName == "" {
				origName = "Tautan Google Drive"
			}
			groupLabel := strings.TrimSpace(item.GroupLabel)
			if groupLabel == "" {
				groupLabel = "Google Drive"
			}
			sanitized = append(sanitized, ReferenceMediaItem{
				AssetID:      "",
				ExternalURL:  extURL,
				OriginalName: origName,
				MimeType:     "text/uri-list",
				SizeBytes:    0,
				GroupLabel:   groupLabel,
				Status:       "active",
				CreatedAt:    strings.TrimSpace(item.CreatedAt),
			})
			continue
		}
		sanitized = append(sanitized, item)
	}
	return sanitized, nil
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
	Status              string               `gorm:"default:'inbox'" json:"status"`
	Position            float64              `gorm:"default:0" json:"position"`
	Origin              string               `gorm:"column:origin;not null;default:'self_service'" json:"origin"`
	ConsultationID      string               `gorm:"column:consultation_id;not null;default:''" json:"consultation_id,omitempty"`
	OriginalProblemText string               `gorm:"column:original_problem_text;not null;default:''" json:"original_problem_text,omitempty"`
	Version             int                  `gorm:"column:version;not null;default:1" json:"version"`
	RequestedBy         string               `gorm:"not null" json:"requested_by"`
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
	if r.Origin == "" {
		r.Origin = OriginSelfService
	}
	if r.Version < 1 {
		r.Version = 1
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
	for i := range r.RoadmapItems {
		r.RoadmapItems[i].SyncItemStatus()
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
	ExpectedVersion      *int                  `json:"expected_version"`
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

// ClarificationQuestion represents one follow-up written question from staff attached to a step/field.
type ClarificationQuestion struct {
	ID         string     `json:"id"`
	StepKey    string     `json:"step_key,omitempty"`
	FieldKey   string     `json:"field_key,omitempty"`
	Question   string     `json:"question"`
	Reason     string     `json:"reason"`
	Answer     string     `json:"answer,omitempty"`
	AnsweredAt *time.Time `json:"answered_at,omitempty"`
}

// ClarificationRound represents one round of written clarification (max 2 rounds).
type ClarificationRound struct {
	Round       int                     `json:"round"`
	AskedByName string                  `json:"asked_by_name"`
	AskedAt     time.Time               `json:"asked_at"`
	Questions   []ClarificationQuestion `json:"questions"`
	AnsweredAt  *time.Time              `json:"answered_at,omitempty"`
}

// Consultation represents a written discovery consultation session before converting into a project.
type Consultation struct {
	ID                      string               `gorm:"primaryKey" json:"id"`
	OrgID                   string               `gorm:"index;not null" json:"org_id"`
	OrgName                 string               `gorm:"-" json:"org_name,omitempty"`
	ConsultationNumber      int64                `gorm:"not null" json:"consultation_number"`
	FormattedNumber         string               `gorm:"-" json:"formatted_number"`
	FormSchemaVersion       string               `gorm:"not null;default:'v1'" json:"form_schema_version"`
	CurrentStep             string               `gorm:"not null;default:'A'" json:"current_step"`
	DiscoveryAnswersJSON    string               `gorm:"column:discovery_answers;type:jsonb;not null;default:'{}'" json:"-"`
	DiscoveryAnswers        map[string]any       `gorm:"-" json:"discovery_answers"`
	ClarificationRoundsJSON string               `gorm:"column:clarification_rounds;type:jsonb;not null;default:'[]'" json:"-"`
	ClarificationRounds     []ClarificationRound `gorm:"-" json:"clarification_rounds"`
	BusinessProblem         string               `gorm:"not null;default:''" json:"business_problem"`
	DesiredOutcome          string               `gorm:"not null;default:''" json:"desired_outcome"`
	TargetDeadline          string               `gorm:"not null;default:''" json:"target_deadline"`
	PreferredMode           string               `gorm:"not null;default:'written'" json:"preferred_mode"`
	PreferredTimeNote       string               `gorm:"not null;default:''" json:"preferred_time_note"`
	ScheduledNote           string               `gorm:"not null;default:''" json:"scheduled_note"`
	BriefTitle              string               `gorm:"not null;default:''" json:"brief_title"`
	BriefSummary            string               `gorm:"not null;default:''" json:"brief_summary"`
	OpenDecisions           string               `gorm:"not null;default:''" json:"open_decisions"`
	AcceptanceCriteria      string               `gorm:"not null;default:''" json:"acceptance_criteria"`
	PreliminaryEstimate     string               `gorm:"not null;default:''" json:"preliminary_estimate"`
	ProposedRoadmapJSON     string               `gorm:"column:proposed_roadmap;type:jsonb;not null;default:'[]'" json:"-"`
	ProposedRoadmap         []RoadmapItem        `gorm:"-" json:"proposed_roadmap"`
	ClientRevisionNote      string               `gorm:"not null;default:''" json:"client_revision_note"`
	Status                  string               `gorm:"not null;default:'submitted'" json:"status"`
	ConvertedRequestID      string               `gorm:"not null;default:''" json:"converted_request_id,omitempty"`
	RequestedBy             string               `gorm:"not null" json:"requested_by"`
	RequestedByName         string               `gorm:"not null" json:"requested_by_name"`
	HandledByName           string               `gorm:"not null;default:''" json:"handled_by_name,omitempty"`
	SubmittedAt             *time.Time           `json:"submitted_at,omitempty"`
	CreatedAt               time.Time            `json:"created_at"`
	UpdatedAt               time.Time            `json:"updated_at"`
}

func (Consultation) TableName() string {
	return "bl_consultations"
}

func (c *Consultation) SyncProposedRoadmapJSON() {
	if c.ProposedRoadmap == nil {
		c.ProposedRoadmap = []RoadmapItem{}
	}
	if raw, err := json.Marshal(c.ProposedRoadmap); err == nil {
		c.ProposedRoadmapJSON = string(raw)
	} else {
		c.ProposedRoadmapJSON = "[]"
	}

	if c.DiscoveryAnswers == nil {
		c.DiscoveryAnswers = map[string]any{}
	}
	if raw, err := json.Marshal(c.DiscoveryAnswers); err == nil {
		c.DiscoveryAnswersJSON = string(raw)
	} else {
		c.DiscoveryAnswersJSON = "{}"
	}

	if c.ClarificationRounds == nil {
		c.ClarificationRounds = []ClarificationRound{}
	}
	if raw, err := json.Marshal(c.ClarificationRounds); err == nil {
		c.ClarificationRoundsJSON = string(raw)
	} else {
		c.ClarificationRoundsJSON = "[]"
	}
}

func (c *Consultation) AfterFind(tx *gorm.DB) error {
	if c.FormattedNumber == "" && c.ConsultationNumber > 0 {
		c.FormattedNumber = fmt.Sprintf("CON-%d", c.ConsultationNumber)
	}
	if c.FormSchemaVersion == "" {
		c.FormSchemaVersion = "v1"
	}
	if c.CurrentStep == "" {
		c.CurrentStep = "A"
	}
	if c.ProposedRoadmap == nil {
		if c.ProposedRoadmapJSON != "" {
			var parsed []RoadmapItem
			if err := json.Unmarshal([]byte(c.ProposedRoadmapJSON), &parsed); err == nil && parsed != nil {
				c.ProposedRoadmap = parsed
			} else {
				c.ProposedRoadmap = []RoadmapItem{}
			}
		} else {
			c.ProposedRoadmap = []RoadmapItem{}
		}
	}
	if c.DiscoveryAnswers == nil {
		if c.DiscoveryAnswersJSON != "" {
			var parsed map[string]any
			if err := json.Unmarshal([]byte(c.DiscoveryAnswersJSON), &parsed); err == nil && parsed != nil {
				c.DiscoveryAnswers = parsed
			} else {
				c.DiscoveryAnswers = map[string]any{}
			}
		} else {
			c.DiscoveryAnswers = map[string]any{}
		}
	}
	if c.ClarificationRounds == nil {
		if c.ClarificationRoundsJSON != "" {
			var parsed []ClarificationRound
			if err := json.Unmarshal([]byte(c.ClarificationRoundsJSON), &parsed); err == nil && parsed != nil {
				c.ClarificationRounds = parsed
			} else {
				c.ClarificationRounds = []ClarificationRound{}
			}
		} else {
			c.ClarificationRounds = []ClarificationRound{}
		}
	}
	return nil
}

// SaveConsultationDraftInput defines autosave payload for a consultation draft.
type SaveConsultationDraftInput struct {
	FormSchemaVersion string         `json:"form_schema_version"`
	CurrentStep       string         `json:"current_step"`
	DiscoveryAnswers  map[string]any `json:"discovery_answers"`
}

// CreateConsultationInput defines client payload to create/submit a discovery consultation.
type CreateConsultationInput struct {
	BusinessProblem   string         `json:"business_problem"`
	DesiredOutcome    string         `json:"desired_outcome"`
	TargetDeadline    string         `json:"target_deadline"`
	PreferredMode     string         `json:"preferred_mode"`
	PreferredTimeNote string         `json:"preferred_time_note"`
	FormSchemaVersion string         `json:"form_schema_version"`
	CurrentStep       string         `json:"current_step"`
	DiscoveryAnswers  map[string]any `json:"discovery_answers"`
	SaveAsDraft       bool           `json:"save_as_draft"`
}

// ClarificationQuestionInput represents a single question proposed by staff.
type ClarificationQuestionInput struct {
	StepKey  string `json:"step_key"`
	FieldKey string `json:"field_key"`
	Question string `json:"question"`
	Reason   string `json:"reason"`
}

// RequestClarificationInput defines staff payload to ask follow-up written questions.
type RequestClarificationInput struct {
	Questions []ClarificationQuestionInput `json:"questions" binding:"required,min=1,max=5"`
}

// AnswerClarificationInput defines client payload answering the active clarification round.
type AnswerClarificationInput struct {
	Answers map[string]string `json:"answers" binding:"required"`
}

// ScheduleConsultationInput defines staff payload to mark a consultation scheduled.
type ScheduleConsultationInput struct {
	ScheduledNote string `json:"scheduled_note"`
}

// SubmitBriefInput defines staff payload to deliver a concise structured brief for client approval.
type SubmitBriefInput struct {
	ScheduledNote       string        `json:"scheduled_note"`
	BriefTitle          string        `json:"brief_title" binding:"required,min=3,max=120"`
	BriefSummary        string        `json:"brief_summary" binding:"required,min=10"`
	OpenDecisions       string        `json:"open_decisions"`
	AcceptanceCriteria  string        `json:"acceptance_criteria"`
	PreliminaryEstimate string        `json:"preliminary_estimate" binding:"required,min=2"`
	ProposedRoadmap     []RoadmapItem `json:"proposed_roadmap"`
}

// RequestBriefRevisionInput defines client payload to request adjustments on a brief.
type RequestBriefRevisionInput struct {
	Note string `json:"note" binding:"required,min=3"`
}

// ApproveBriefResult returns both the converted consultation and created project.
type ApproveBriefResult struct {
	Consultation *Consultation `json:"consultation"`
	Request      *Request      `json:"request"`
}

// ListConsultationsFilter filters consultations for client or staff inbox.
type ListConsultationsFilter struct {
	OrgID         string
	Status        string
	Query         string
	RealOrgsOnly  bool
	Actionable    bool
	IncludeDrafts bool
	Offset        int
	Limit         int
}

// UpdateRoadmapItemInput defines direct edit payload (client in inbox, or staff status/details).
type UpdateRoadmapItemInput struct {
	Title           *string `json:"title"`
	Description     *string `json:"description"`
	Kind            *string `json:"kind"`
	Status          *string `json:"status"`
	ExpectedVersion *int    `json:"expected_version"`
}

// ChangeRequest tracks scope/edit/cancellation proposals once a project leaves inbox.
type ChangeRequest struct {
	ID                         string     `gorm:"primaryKey" json:"id"`
	OrgID                      string     `gorm:"index;not null" json:"org_id"`
	OrgName                    string     `gorm:"-" json:"org_name,omitempty"`
	RequestID                  string     `gorm:"index;not null" json:"request_id"`
	RequestTitle               string     `gorm:"-" json:"request_title,omitempty"`
	TargetType                 string     `gorm:"not null" json:"target_type"`
	TargetItemID               string     `gorm:"not null;default:''" json:"target_item_id,omitempty"`
	TargetTitleSnapshot        string     `gorm:"not null;default:''" json:"target_title_snapshot"`
	CurrentDescriptionSnapshot string     `gorm:"not null;default:''" json:"current_description_snapshot,omitempty"`
	Action                     string     `gorm:"not null" json:"action"`
	ProposedTitle              string     `gorm:"not null;default:''" json:"proposed_title,omitempty"`
	ProposedDescription        string     `gorm:"not null;default:''" json:"proposed_description,omitempty"`
	ProposedKind               string     `gorm:"not null;default:''" json:"proposed_kind,omitempty"`
	Reason                     string     `gorm:"not null" json:"reason"`
	Status                     string     `gorm:"not null;default:'pending'" json:"status"`
	RequestedBy                string     `gorm:"not null" json:"requested_by"`
	RequestedByName            string     `gorm:"not null" json:"requested_by_name"`
	ReviewedBy                 string     `gorm:"not null;default:''" json:"reviewed_by,omitempty"`
	ReviewedByName             string     `gorm:"not null;default:''" json:"reviewed_by_name,omitempty"`
	ReviewNote                 string     `gorm:"not null;default:''" json:"review_note,omitempty"`
	CreatedAt                  time.Time  `json:"created_at"`
	ReviewedAt                 *time.Time `json:"reviewed_at,omitempty"`
}

func (ChangeRequest) TableName() string {
	return "bl_change_requests"
}

// CreateChangeRequestInput defines client payload to submit a change request.
type CreateChangeRequestInput struct {
	TargetType          string `json:"target_type" binding:"required"`
	TargetItemID        string `json:"target_item_id"`
	Action              string `json:"action" binding:"required"`
	ProposedTitle       string `json:"proposed_title"`
	ProposedDescription string `json:"proposed_description"`
	ProposedKind        string `json:"proposed_kind"`
	Reason              string `json:"reason" binding:"required,min=5"`
}

// ReviewChangeRequestInput defines staff approval/rejection decision.
type ReviewChangeRequestInput struct {
	Decision   string `json:"decision" binding:"required"`
	ReviewNote string `json:"review_note"`
}

// ListChangeRequestsFilter filters change requests for workspace or developer inbox.
type ListChangeRequestsFilter struct {
	OrgID        string
	RequestID    string
	Status       string
	Query        string
	RealOrgsOnly bool
	Offset       int
	Limit        int
}
