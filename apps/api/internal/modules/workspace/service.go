package workspace

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
)

// Service defines business logic for workspace live chat.
type Service interface {
	SendMessage(ctx context.Context, orgID, senderID, senderName, senderRole string, input CreateMessageInput) (*Message, error)
	ListMessages(ctx context.Context, orgID, channel string, limit int) ([]Message, error)
	ListThreads(ctx context.Context, orgID string) ([]ThreadSummary, error)
	ListActiveOrgs(ctx context.Context) ([]OrgWorkspaceSummary, error)
	Hub() *Hub
}

type service struct {
	repo Repository
	hub  *Hub
}

// NewService creates a new workspace Service.
func NewService(repo Repository, hub *Hub) Service {
	return &service{
		repo: repo,
		hub:  hub,
	}
}

func (s *service) Hub() *Hub {
	return s.hub
}

func (s *service) SendMessage(ctx context.Context, orgID, senderID, senderName, senderRole string, input CreateMessageInput) (*Message, error) {
	if strings.TrimSpace(orgID) == "" {
		return nil, ErrOrgIDRequired
	}

	body := strings.TrimSpace(input.Body)
	if body == "" {
		return nil, ErrBodyRequired
	}

	msgID, err := uuid.NewV7()
	if err != nil {
		return nil, fmt.Errorf("generating message uuid: %w", err)
	}

	role := SenderRoleClient
	if senderRole == SenderRoleStaff {
		role = SenderRoleStaff
	}

	msg := &Message{
		ID:                   msgID.String(),
		OrgID:                orgID,
		Channel:              NormalizeChannel(input.Channel),
		RequestRef:           strings.TrimSpace(input.RequestRef),
		RequestTitleSnapshot: strings.TrimSpace(input.RequestTitleSnapshot),
		SenderID:             senderID,
		SenderName:           strings.TrimSpace(senderName),
		SenderRole:           role,
		Body:                 body,
		CreatedAt:            time.Now().UTC(),
	}

	if err := s.repo.CreateMessage(ctx, msg); err != nil {
		return nil, fmt.Errorf("saving workspace message: %w", err)
	}

	if s.hub != nil {
		s.hub.Publish(*msg)
	}

	return msg, nil
}

func (s *service) ListMessages(ctx context.Context, orgID, channel string, limit int) ([]Message, error) {
	if strings.TrimSpace(orgID) == "" {
		return nil, ErrOrgIDRequired
	}
	return s.repo.ListMessages(ctx, orgID, channel, limit)
}

func (s *service) ListThreads(ctx context.Context, orgID string) ([]ThreadSummary, error) {
	if strings.TrimSpace(orgID) == "" {
		return nil, ErrOrgIDRequired
	}
	return s.repo.ListThreads(ctx, orgID)
}

func (s *service) ListActiveOrgs(ctx context.Context) ([]OrgWorkspaceSummary, error) {
	return s.repo.ListActiveOrgs(ctx)
}
