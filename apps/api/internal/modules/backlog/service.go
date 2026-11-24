package backlog

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"gilabs.id/portal/api/internal/core"
)

// Service defines business logic methods for the backlog module.
type Service interface {
	CreateRequest(ctx context.Context, orgID, userID, userName string, input CreateRequestInput) (*Request, error)
	GetRequest(ctx context.Context, orgID, id string) (*Request, error)
	ListRequests(ctx context.Context, filter ListRequestsFilter) ([]Request, int64, error)
	UpdateRequest(ctx context.Context, orgID, id string, input UpdateRequestInput, isStaff bool) (*Request, error)
	TransitionStatus(ctx context.Context, orgID, id string, input TransitionInput, actorID, actorName, actorType string) (*Request, error)
	GetCapacity(ctx context.Context, orgID string) (*CapacityInfo, error)
	CreateComment(ctx context.Context, orgID, requestID, authorID, authorName string, input CreateCommentInput, isStaff bool) (*Comment, error)
	ListComments(ctx context.Context, orgID, requestID string, isStaff bool) ([]Comment, error)
	ListStatusHistory(ctx context.Context, orgID, requestID string) ([]StatusHistory, error)
}

type service struct {
	repo      Repository
	numbering *core.NumberingService
	orgs      *core.OrgsService
	notifier  *core.Notifier
}

// NewService creates a new backlog service instance.
func NewService(repo Repository, numbering *core.NumberingService, orgs *core.OrgsService, notifier *core.Notifier) Service {
	return &service{
		repo:      repo,
		numbering: numbering,
		orgs:      orgs,
		notifier:  notifier,
	}
}

func (s *service) CreateRequest(ctx context.Context, orgID, userID, userName string, input CreateRequestInput) (*Request, error) {
	if !IsValidKind(input.Kind) {
		return nil, ErrInvalidKind
	}

	priority := input.Priority
	if priority == "" {
		priority = PriorityNormal
	}
	if !IsValidPriority(priority) {
		return nil, ErrInvalidPriority
	}

	reqID, err := uuid.NewV7()
	if err != nil {
		return nil, fmt.Errorf("generating request uuid: %w", err)
	}

	num, err := s.numbering.Next(ctx, nil, "request", orgID)
	if err != nil {
		return nil, fmt.Errorf("generating sequence number: %w", err)
	}

	now := time.Now().UTC()
	req := &Request{
		ID:                 reqID.String(),
		OrgID:              orgID,
		RequestNumber:      num,
		Title:              strings.TrimSpace(input.Title),
		Description:        strings.TrimSpace(input.Description),
		AcceptanceCriteria: strings.TrimSpace(input.AcceptanceCriteria),
		Kind:               input.Kind,
		Priority:           priority,
		Status:             StatusInbox,
		Position:           float64(num * 1000),
		RequestedBy:        userID,
		RequestedByName:    userName,
		CreatedAt:          now,
		UpdatedAt:          now,
	}

	tx := s.repo.DB().Begin()
	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
		}
	}()

	if err := s.repo.CreateRequest(ctx, tx, req); err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("saving request: %w", err)
	}

	histID, _ := uuid.NewV7()
	history := &StatusHistory{
		ID:         histID.String(),
		OrgID:      orgID,
		RequestID:  req.ID,
		FromStatus: "",
		ToStatus:   StatusInbox,
		ActorID:    userID,
		ActorName:  userName,
		ActorType:  ActorTypeClient,
		Notes:      "Request dibuat",
		CreatedAt:  now,
	}
	if err := s.repo.CreateStatusHistory(ctx, tx, history); err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("recording initial status history: %w", err)
	}

	if err := tx.Commit().Error; err != nil {
		return nil, fmt.Errorf("committing transaction: %w", err)
	}

	req.AfterFind(nil)
	return req, nil
}

func (s *service) GetRequest(ctx context.Context, orgID, id string) (*Request, error) {
	return s.repo.GetRequestByID(ctx, orgID, id)
}

func (s *service) ListRequests(ctx context.Context, filter ListRequestsFilter) ([]Request, int64, error) {
	return s.repo.ListRequests(ctx, filter)
}

func (s *service) UpdateRequest(ctx context.Context, orgID, id string, input UpdateRequestInput, isStaff bool) (*Request, error) {
	req, err := s.repo.GetRequestByID(ctx, orgID, id)
	if err != nil {
		return nil, err
	}

	if !isStaff {
		// Client can ONLY update when status is inbox
		if req.Status != StatusInbox {
			return nil, ErrOnlyInboxEditable
		}
		if input.Title != nil {
			req.Title = strings.TrimSpace(*input.Title)
		}
		if input.Description != nil {
			req.Description = strings.TrimSpace(*input.Description)
		}
		if input.AcceptanceCriteria != nil {
			req.AcceptanceCriteria = strings.TrimSpace(*input.AcceptanceCriteria)
		}
		if input.Kind != nil && IsValidKind(*input.Kind) {
			req.Kind = *input.Kind
		}
		if input.Priority != nil && IsValidPriority(*input.Priority) {
			req.Priority = *input.Priority
		}
	} else {
		// Staff can update title, description, criteria, kind, priority, and position
		if input.Title != nil {
			req.Title = strings.TrimSpace(*input.Title)
		}
		if input.Description != nil {
			req.Description = strings.TrimSpace(*input.Description)
		}
		if input.AcceptanceCriteria != nil {
			req.AcceptanceCriteria = strings.TrimSpace(*input.AcceptanceCriteria)
		}
		if input.Kind != nil && IsValidKind(*input.Kind) {
			req.Kind = *input.Kind
		}
		if input.Priority != nil && IsValidPriority(*input.Priority) {
			req.Priority = *input.Priority
		}
		if input.Position != nil {
			req.Position = *input.Position
		}
	}

	req.UpdatedAt = time.Now().UTC()
	if err := s.repo.UpdateRequest(ctx, nil, req); err != nil {
		return nil, err
	}

	req.AfterFind(nil)
	return req, nil
}

// validateTransition checks whether the status transition is valid according to business rules and actor role.
func validateTransition(fromStatus, toStatus, actorType, notes string) error {
	if !IsValidStatus(toStatus) {
		return ErrInvalidTransition
	}
	if fromStatus == toStatus {
		return ErrInvalidTransition
	}

	// 1. Structural graph rules
	switch fromStatus {
	case StatusInbox:
		// inbox -> planned, parked, cancelled
		if toStatus != StatusPlanned && toStatus != StatusParked && toStatus != StatusCancelled {
			return ErrInvalidTransition
		}
	case StatusPlanned:
		// planned -> active, parked, cancelled
		if toStatus != StatusActive && toStatus != StatusParked && toStatus != StatusCancelled {
			return ErrInvalidTransition
		}
	case StatusActive:
		// active -> in_review, parked
		if toStatus != StatusInReview && toStatus != StatusParked {
			return ErrInvalidTransition
		}
	case StatusInReview:
		// in_review -> done, active (revision), parked
		if toStatus != StatusDone && toStatus != StatusActive && toStatus != StatusParked {
			return ErrInvalidTransition
		}
		if toStatus == StatusActive && strings.TrimSpace(notes) == "" {
			return ErrRevisionNotesRequired
		}
	case StatusParked:
		// parked -> planned
		if toStatus != StatusPlanned {
			return ErrInvalidTransition
		}
	case StatusDone, StatusCancelled:
		// any -> parked
		if toStatus != StatusParked {
			return ErrInvalidTransition
		}
	default:
		return ErrInvalidTransition
	}

	// 2. Role permissions
	if actorType == ActorTypeClient {
		// Client can ONLY:
		// - cancel during inbox or planned (inbox/planned -> cancelled)
		// - accept result (in_review -> done)
		// - request revision (in_review -> active)
		allowed := false
		if (fromStatus == StatusInbox || fromStatus == StatusPlanned) && toStatus == StatusCancelled {
			allowed = true
		} else if fromStatus == StatusInReview && (toStatus == StatusDone || toStatus == StatusActive) {
			allowed = true
		}

		if !allowed {
			return ErrTransitionForbidden
		}
	}

	return nil
}

func (s *service) TransitionStatus(ctx context.Context, orgID, id string, input TransitionInput, actorID, actorName, actorType string) (*Request, error) {
	req, err := s.repo.GetRequestByID(ctx, orgID, id)
	if err != nil {
		return nil, err
	}

	fromStatus := req.Status
	toStatus := input.ToStatus

	if err := validateTransition(fromStatus, toStatus, actorType, input.Notes); err != nil {
		return nil, err
	}

	now := time.Now().UTC()

	// If transitioning to ACTIVE: MUST lock org row and check capacity
	if toStatus == StatusActive {
		tx := s.repo.DB().Begin()
		defer func() {
			if r := recover(); r != nil {
				tx.Rollback()
			}
		}()

		org, err := s.orgs.LockOrgForUpdate(ctx, tx, orgID)
		if err != nil {
			tx.Rollback()
			return nil, fmt.Errorf("locking org for update: %w", err)
		}

		activeCount, err := s.repo.CountActiveRequests(ctx, tx, orgID)
		if err != nil {
			tx.Rollback()
			return nil, fmt.Errorf("counting active requests: %w", err)
		}

		if activeCount >= org.ActiveSlotLimit {
			tx.Rollback()
			return nil, ErrSlotFull
		}

		if req.StartedAt == nil {
			req.StartedAt = &now
		}
		req.Status = StatusActive
		req.UpdatedAt = now

		if err := s.repo.UpdateRequest(ctx, tx, req); err != nil {
			tx.Rollback()
			return nil, fmt.Errorf("updating request to active: %w", err)
		}

		histID, _ := uuid.NewV7()
		hist := &StatusHistory{
			ID:         histID.String(),
			OrgID:      orgID,
			RequestID:  req.ID,
			FromStatus: fromStatus,
			ToStatus:   toStatus,
			ActorID:    actorID,
			ActorName:  actorName,
			ActorType:  actorType,
			Notes:      strings.TrimSpace(input.Notes),
			CreatedAt:  now,
		}
		if err := s.repo.CreateStatusHistory(ctx, tx, hist); err != nil {
			tx.Rollback()
			return nil, fmt.Errorf("recording status history: %w", err)
		}

		if err := tx.Commit().Error; err != nil {
			return nil, fmt.Errorf("committing active transition: %w", err)
		}
	} else {
		// Non-active transitions
		tx := s.repo.DB().Begin()
		defer func() {
			if r := recover(); r != nil {
				tx.Rollback()
			}
		}()

		if toStatus == StatusDone && req.DoneAt == nil {
			req.DoneAt = &now
		}
		req.Status = toStatus
		req.UpdatedAt = now

		if err := s.repo.UpdateRequest(ctx, tx, req); err != nil {
			tx.Rollback()
			return nil, fmt.Errorf("updating request: %w", err)
		}

		histID, _ := uuid.NewV7()
		hist := &StatusHistory{
			ID:         histID.String(),
			OrgID:      orgID,
			RequestID:  req.ID,
			FromStatus: fromStatus,
			ToStatus:   toStatus,
			ActorID:    actorID,
			ActorName:  actorName,
			ActorType:  actorType,
			Notes:      strings.TrimSpace(input.Notes),
			CreatedAt:  now,
		}
		if err := s.repo.CreateStatusHistory(ctx, tx, hist); err != nil {
			tx.Rollback()
			return nil, fmt.Errorf("recording status history: %w", err)
		}

		if err := tx.Commit().Error; err != nil {
			return nil, fmt.Errorf("committing transition: %w", err)
		}
	}

	// Dispatch notification post-commit to request creator
	if s.notifier != nil && req.RequestedBy != "" {
		creatorEmail, err := s.repo.FindUserEmailByID(ctx, req.RequestedBy)
		if err == nil && creatorEmail != "" {
			subject := fmt.Sprintf("Pembaruan Status Request #%d: %s", req.RequestNumber, req.Title)
			text := fmt.Sprintf(
				"Halo %s,\n\nStatus request Anda \"%s\" (#%d) telah diperbarui dari %s menjadi %s oleh %s.\nCatatan: %s\n\nSalam,\nTim GiLabs",
				req.RequestedByName, req.Title, req.RequestNumber, fromStatus, toStatus, actorName, input.Notes,
			)
			html := fmt.Sprintf(
				"<p>Halo <strong>%s</strong>,</p><p>Status request Anda <strong>\"%s\" (#%d)</strong> telah diperbarui dari <code>%s</code> menjadi <code>%s</code> oleh %s.</p><p><strong>Catatan:</strong> %s</p><p>Salam,<br>Tim GiLabs</p>",
				req.RequestedByName, req.Title, req.RequestNumber, fromStatus, toStatus, actorName, input.Notes,
			)
			s.notifier.Send(ctx, creatorEmail, subject, text, html)
		}
	}

	req.AfterFind(nil)
	return req, nil
}

func (s *service) GetCapacity(ctx context.Context, orgID string) (*CapacityInfo, error) {
	limit, err := s.orgs.GetActiveSlotLimit(ctx, orgID)
	if err != nil {
		limit = 1 // default fallback
	}

	used, err := s.repo.CountActiveRequests(ctx, nil, orgID)
	if err != nil {
		return nil, fmt.Errorf("counting active requests: %w", err)
	}

	counts, err := s.repo.CountRequestsByStatus(ctx, orgID)
	if err != nil {
		return nil, fmt.Errorf("counting status summary: %w", err)
	}

	return &CapacityInfo{
		ActiveSlotsUsed: used,
		ActiveSlotLimit: limit,
		StatusCounts:    counts,
	}, nil
}

func (s *service) CreateComment(ctx context.Context, orgID, requestID, authorID, authorName string, input CreateCommentInput, isStaff bool) (*Comment, error) {
	// Verify request exists under this org
	_, err := s.repo.GetRequestByID(ctx, orgID, requestID)
	if err != nil {
		return nil, err
	}

	commentID, err := uuid.NewV7()
	if err != nil {
		return nil, fmt.Errorf("generating comment uuid: %w", err)
	}

	isInternal := input.IsInternal
	if !isStaff {
		// Non-staff can NEVER create internal notes
		isInternal = false
	}

	comment := &Comment{
		ID:         commentID.String(),
		OrgID:      orgID,
		RequestID:  requestID,
		Body:       strings.TrimSpace(input.Body),
		AuthorID:   authorID,
		AuthorName: authorName,
		IsInternal: isInternal,
		CreatedAt:  time.Now().UTC(),
	}

	if err := s.repo.CreateComment(ctx, comment); err != nil {
		return nil, fmt.Errorf("saving comment: %w", err)
	}

	return comment, nil
}

func (s *service) ListComments(ctx context.Context, orgID, requestID string, isStaff bool) ([]Comment, error) {
	// Verify request exists
	_, err := s.repo.GetRequestByID(ctx, orgID, requestID)
	if err != nil {
		return nil, err
	}
	return s.repo.ListComments(ctx, orgID, requestID, isStaff)
}

func (s *service) ListStatusHistory(ctx context.Context, orgID, requestID string) ([]StatusHistory, error) {
	// Verify request exists
	_, err := s.repo.GetRequestByID(ctx, orgID, requestID)
	if err != nil {
		return nil, err
	}
	return s.repo.ListStatusHistory(ctx, orgID, requestID)
}
