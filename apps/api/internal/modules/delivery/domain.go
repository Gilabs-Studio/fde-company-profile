package delivery

import "time"

const (
	StatusDraft     = "draft"
	StatusPublished = "published"

	KindFeature     = "feature"
	KindImprovement = "improvement"
	KindBugfix      = "bugfix"
)

// Release represents a version delivery snapshot within an organization.
type Release struct {
	ID          string        `gorm:"primaryKey" json:"id"`
	OrgID       string        `gorm:"not null;index" json:"org_id"`
	Title       string        `gorm:"not null" json:"title"`
	Summary     string        `json:"summary"`
	PeriodStart time.Time     `gorm:"type:date;not null" json:"period_start"`
	PeriodEnd   time.Time     `gorm:"type:date;not null" json:"period_end"`
	Status      string        `gorm:"not null;default:'draft'" json:"status"`
	PublishedAt *time.Time    `json:"published_at"`
	CreatedBy   string        `gorm:"not null" json:"created_by"`
	CreatedAt   time.Time     `json:"created_at"`
	UpdatedAt   time.Time     `json:"updated_at"`
	Items       []ReleaseItem `gorm:"foreignKey:ReleaseID;references:ID" json:"items,omitempty"`
}

func (Release) TableName() string {
	return "dl_releases"
}

// ReleaseItem represents an individual task or change delivered within a release.
type ReleaseItem struct {
	ID            string    `gorm:"primaryKey" json:"id"`
	ReleaseID     string    `gorm:"not null;index" json:"release_id"`
	OrgID         string    `gorm:"not null;index" json:"org_id"`
	RequestRef    string    `json:"request_ref"`
	TitleSnapshot string    `gorm:"not null" json:"title_snapshot"`
	Kind          string    `gorm:"not null" json:"kind"`
	Note          string    `json:"note"`
	SortOrder     int       `gorm:"default:0" json:"sort_order"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

func (ReleaseItem) TableName() string {
	return "dl_release_items"
}

// CreateReleaseItemInput defines schema for creating an item inside a release.
type CreateReleaseItemInput struct {
	RequestRef    string `json:"request_ref"`
	TitleSnapshot string `json:"title_snapshot" binding:"required"`
	Kind          string `json:"kind" binding:"required"`
	Note          string `json:"note"`
	SortOrder     int    `json:"sort_order"`
}

// CreateReleaseInput defines payload for creating a new draft release.
type CreateReleaseInput struct {
	Title       string                   `json:"title" binding:"required"`
	Summary     string                   `json:"summary"`
	PeriodStart string                   `json:"period_start" binding:"required"` // Format: YYYY-MM-DD
	PeriodEnd   string                   `json:"period_end" binding:"required"`   // Format: YYYY-MM-DD
	Items       []CreateReleaseItemInput `json:"items"`
}

// UpdateReleaseItemInput defines schema for updating an item inside a release.
type UpdateReleaseItemInput struct {
	ID            string `json:"id"`
	RequestRef    string `json:"request_ref"`
	TitleSnapshot string `json:"title_snapshot"`
	Kind          string `json:"kind"`
	Note          string `json:"note"`
	SortOrder     int    `json:"sort_order"`
}

// UpdateReleaseInput defines payload for modifying an existing release.
type UpdateReleaseInput struct {
	Title       *string                  `json:"title"`
	Summary     *string                  `json:"summary"`
	PeriodStart *string                  `json:"period_start"`
	PeriodEnd   *string                  `json:"period_end"`
	Items       []UpdateReleaseItemInput `json:"items"`
}
