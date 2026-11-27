package workspace

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"gilabs.id/portal/api/internal/core"
)

// Service defines business logic for workspace live chat.
type Service interface {
	SendMessage(ctx context.Context, orgID, senderID, senderName, senderRole string, input CreateMessageInput) (*Message, error)
	ListMessages(ctx context.Context, orgID, channel string, limit int) ([]Message, error)
	ListMessagesPage(ctx context.Context, orgID, channel string, limit int, beforeID string) ([]Message, bool, error)
	ListMessagesAfter(ctx context.Context, orgID, channel string, limit int, afterID string) ([]Message, error)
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
	if body == "" && len(input.Attachments) == 0 {
		return nil, ErrBodyRequired
	}
	if len(body) > 4000 {
		body = body[:4000]
	}

	msgID, err := uuid.NewV7()
	if err != nil {
		return nil, fmt.Errorf("generating message uuid: %w", err)
	}

	role := SenderRoleClient
	if senderRole == SenderRoleStaff {
		role = SenderRoleStaff
	}

	attachments := make([]MessageAttachment, 0, len(input.Attachments))
	for _, att := range input.Attachments {
		if strings.TrimSpace(att.AssetID) == "" {
			continue
		}
		attachments = append(attachments, MessageAttachment{
			AssetID:      strings.TrimSpace(att.AssetID),
			OriginalName: strings.TrimSpace(att.OriginalName),
			MimeType:     strings.TrimSpace(att.MimeType),
			SizeBytes:    att.SizeBytes,
			Category:     strings.TrimSpace(att.Category),
			VersionLabel: strings.TrimSpace(att.VersionLabel),
			ExpiresAt:    strings.TrimSpace(att.ExpiresAt),
			DBPurgeAt:    strings.TrimSpace(att.DBPurgeAt),
		})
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
		Attachments:          attachments,
		CreatedAt:            time.Now().UTC(),
	}
	msg.SyncAttachmentsJSON()

	if err := s.repo.CreateMessage(ctx, msg); err != nil {
		return nil, fmt.Errorf("saving workspace message: %w", err)
	}
	_ = msg.AfterFind(nil)

	if s.hub != nil {
		s.hub.Publish(*msg)
	}
	core.DefaultEventHub().PublishOrgAndStaff(orgID, "workspace.message", map[string]any{
		"id":         msg.ID,
		"org_id":     msg.OrgID,
		"channel":    msg.Channel,
		"created_at": msg.CreatedAt,
	})

	reqID := ""
	if strings.HasPrefix(msg.Channel, "req:") {
		reqID = strings.TrimPrefix(msg.Channel, "req:")
	}
	preview := msg.Body
	if preview == "" && len(msg.Attachments) > 0 {
		preview = "Mengirim lampiran (" + msg.Attachments[0].OriginalName + ")"
	}
	projectLabel := strings.TrimSpace(msg.RequestTitleSnapshot)
	if projectLabel == "" {
		if reqID != "" {
			projectLabel = "Project"
		} else {
			projectLabel = "Chat Umum"
		}
	}
	groupKey := "chat:" + orgID + ":" + msg.Channel
	if role == SenderRoleClient {
		targetURL := "/workspace?org=" + orgID
		if reqID != "" {
			targetURL = "/workspace?request=" + reqID + "&org=" + orgID
		}
		core.EmitNotificationToStaff(ctx, s.repo.DB(), orgID, senderID, false, core.EmitNotificationInput{
			OrgID:       orgID,
			Category:    core.NotifCategoryChat,
			GroupKey:    groupKey,
			Title:       "Chat baru di " + projectLabel,
			BodyPreview: preview,
			TargetURL:   targetURL,
			ActorName:   msg.SenderName,
		})
	} else {
		targetURL := "/workspace"
		if reqID != "" {
			targetURL = "/workspace?request=" + reqID
		}
		core.EmitNotificationToOrgMembers(ctx, s.repo.DB(), orgID, senderID, core.EmitNotificationInput{
			OrgID:       orgID,
			Category:    core.NotifCategoryChat,
			GroupKey:    groupKey,
			Title:       "Balasan tim di " + projectLabel,
			BodyPreview: preview,
			TargetURL:   targetURL,
			ActorName:   msg.SenderName,
		})
	}

	_ = s.repo.PruneChannelMessages(ctx, orgID, msg.Channel)

	return msg, nil
}

func (s *service) ListMessages(ctx context.Context, orgID, channel string, limit int) ([]Message, error) {
	if strings.TrimSpace(orgID) == "" {
		return nil, ErrOrgIDRequired
	}
	return s.repo.ListMessages(ctx, orgID, channel, limit)
}

func (s *service) ListMessagesPage(ctx context.Context, orgID, channel string, limit int, beforeID string) ([]Message, bool, error) {
	if strings.TrimSpace(orgID) == "" {
		return nil, false, ErrOrgIDRequired
	}
	return s.repo.ListMessagesPage(ctx, orgID, channel, limit, strings.TrimSpace(beforeID))
}

func (s *service) ListMessagesAfter(ctx context.Context, orgID, channel string, limit int, afterID string) ([]Message, error) {
	if strings.TrimSpace(orgID) == "" {
		return nil, ErrOrgIDRequired
	}
	return s.repo.ListMessagesAfter(ctx, orgID, channel, limit, strings.TrimSpace(afterID))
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
