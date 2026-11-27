package workspace

import (
	"encoding/json"
	"errors"
	"strings"
	"time"

	"gorm.io/gorm"
)

const (
	ChannelGeneral = "general"

	SenderRoleClient = "client"
	SenderRoleStaff  = "staff"

	ChatRetentionDays     = 90
	MaxMessagesPerChannel = 500
	DefaultMessageLimit   = 30
)

var (
	ErrBodyRequired  = errors.New("BODY_REQUIRED")
	ErrOrgIDRequired = errors.New("ORG_ID_REQUIRED")
)

// MessageAttachment references an asset stored in core_assets.
type MessageAttachment struct {
	AssetID      string `json:"asset_id"`
	OriginalName string `json:"original_name"`
	MimeType     string `json:"mime_type"`
	SizeBytes    int64  `json:"size_bytes"`
	Category     string `json:"category"`
	VersionLabel string `json:"version_label,omitempty"`
	ExpiresAt    string `json:"expires_at"`
	DBPurgeAt    string `json:"db_purge_at"`
}

// Message represents a workspace live chat message scoped to an organization and channel.
type Message struct {
	ID                   string              `gorm:"primaryKey" json:"id"`
	OrgID                string              `gorm:"index;not null" json:"org_id"`
	Channel              string              `gorm:"not null;default:'general'" json:"channel"`
	RequestRef           string              `gorm:"not null;default:''" json:"request_ref"`
	RequestTitleSnapshot string              `gorm:"not null;default:''" json:"request_title_snapshot"`
	SenderID             string              `gorm:"not null" json:"sender_id"`
	SenderName           string              `gorm:"not null" json:"sender_name"`
	SenderRole           string              `gorm:"not null" json:"sender_role"`
	Body                 string              `gorm:"not null" json:"body"`
	AttachmentsJSON      string              `gorm:"column:attachments;type:jsonb;not null;default:'[]'" json:"-"`
	Attachments          []MessageAttachment `gorm:"-" json:"attachments,omitempty"`
	CreatedAt            time.Time           `json:"created_at"`
}

func (Message) TableName() string {
	return "ws_messages"
}

func (m *Message) SyncAttachmentsJSON() {
	if len(m.Attachments) == 0 {
		m.Attachments = []MessageAttachment{}
		m.AttachmentsJSON = "[]"
		return
	}
	raw, err := json.Marshal(m.Attachments)
	if err != nil {
		m.AttachmentsJSON = "[]"
		return
	}
	m.AttachmentsJSON = string(raw)
}

func (m *Message) AfterFind(_ *gorm.DB) error {
	if m.Attachments == nil {
		if m.AttachmentsJSON != "" {
			var parsed []MessageAttachment
			if err := json.Unmarshal([]byte(m.AttachmentsJSON), &parsed); err == nil && parsed != nil {
				m.Attachments = parsed
				return nil
			}
		}
		m.Attachments = []MessageAttachment{}
	}
	return nil
}

// ThreadSummary summarizes message activity per workspace channel.
type ThreadSummary struct {
	Channel              string    `json:"channel"`
	RequestRef           string    `json:"request_ref"`
	RequestTitleSnapshot string    `json:"request_title_snapshot"`
	LastMessage          string    `json:"last_message"`
	LastSenderName       string    `json:"last_sender_name"`
	LastMessageAt        time.Time `json:"last_message_at"`
	MessageCount         int       `json:"message_count"`
}

// OrgWorkspaceSummary summarizes organizations for the staff workspace switcher.
type OrgWorkspaceSummary struct {
	OrgID           string     `json:"org_id"`
	Name            string     `json:"name"`
	Slug            string     `json:"slug"`
	ActiveSlotLimit int        `json:"active_slot_limit"`
	MessageCount    int        `json:"message_count"`
	LastMessageAt   *time.Time `json:"last_message_at,omitempty"`
}

// CreateMessageInput defines payload for sending a workspace live chat message.
type CreateMessageInput struct {
	Channel              string              `json:"channel"`
	RequestRef           string              `json:"request_ref"`
	RequestTitleSnapshot string              `json:"request_title_snapshot"`
	Body                 string              `json:"body"`
	Attachments          []MessageAttachment `json:"attachments"`
}

// NormalizeChannel normalizes empty or whitespace channels to "general".
func NormalizeChannel(channel string) string {
	c := strings.TrimSpace(channel)
	if c == "" {
		return ChannelGeneral
	}
	return c
}
