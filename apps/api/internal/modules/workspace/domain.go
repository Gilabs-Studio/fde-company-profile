package workspace

import (
	"errors"
	"strings"
	"time"
)

const (
	ChannelGeneral = "general"

	SenderRoleClient = "client"
	SenderRoleStaff  = "staff"
)

var (
	ErrBodyRequired  = errors.New("BODY_REQUIRED")
	ErrOrgIDRequired = errors.New("ORG_ID_REQUIRED")
)

// Message represents a workspace live chat message scoped to an organization and channel.
type Message struct {
	ID                   string    `gorm:"primaryKey" json:"id"`
	OrgID                string    `gorm:"index;not null" json:"org_id"`
	Channel              string    `gorm:"not null;default:'general'" json:"channel"`
	RequestRef           string    `gorm:"not null;default:''" json:"request_ref"`
	RequestTitleSnapshot string    `gorm:"not null;default:''" json:"request_title_snapshot"`
	SenderID             string    `gorm:"not null" json:"sender_id"`
	SenderName           string    `gorm:"not null" json:"sender_name"`
	SenderRole           string    `gorm:"not null" json:"sender_role"`
	Body                 string    `gorm:"not null" json:"body"`
	CreatedAt            time.Time `json:"created_at"`
}

func (Message) TableName() string {
	return "ws_messages"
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
	Channel              string `json:"channel"`
	RequestRef           string `json:"request_ref"`
	RequestTitleSnapshot string `json:"request_title_snapshot"`
	Body                 string `json:"body" binding:"required,min=1,max=4000"`
}

// NormalizeChannel normalizes empty or whitespace channels to "general".
func NormalizeChannel(channel string) string {
	c := strings.TrimSpace(channel)
	if c == "" {
		return ChannelGeneral
	}
	return c
}
