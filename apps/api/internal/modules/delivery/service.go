package delivery

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"gilabs.id/portal/api/internal/core"
)

var (
	ErrLockedFieldModified = errors.New("LOCKED_FIELD_MODIFIED")
	ErrAlreadyPublished    = errors.New("RELEASE_ALREADY_PUBLISHED")
	ErrInvalidPeriod       = errors.New("INVALID_PERIOD")
	ErrTitleRequired       = errors.New("TITLE_REQUIRED")
	ErrItemTitleRequired   = errors.New("ITEM_TITLE_REQUIRED")
)

type Service interface {
	CreateDraft(ctx context.Context, staffUserID, staffName, orgID string, input CreateReleaseInput) (*Release, error)
	GetRelease(ctx context.Context, orgID, id string, isStaff bool) (*Release, error)
	ListReleases(ctx context.Context, orgID string, isStaff bool, offset, limit int) ([]Release, int64, error)
	UpdateRelease(ctx context.Context, staffUserID, orgID, id string, input UpdateReleaseInput, ip, ua string) (*Release, error)
	PublishRelease(ctx context.Context, staffUserID, orgID, id string, ip, ua string) (*Release, error)
}

type service struct {
	repo     Repository
	audit    *core.AuditRecorder
	notifier *core.Notifier
}

func NewService(repo Repository, audit *core.AuditRecorder, notifier *core.Notifier) Service {
	return &service{
		repo:     repo,
		audit:    audit,
		notifier: notifier,
	}
}

func parseDate(val string) (time.Time, error) {
	val = strings.TrimSpace(val)
	if len(val) >= 10 {
		return time.Parse("2006-01-02", val[:10])
	}
	return time.Time{}, errors.New("invalid date format")
}

func (s *service) CreateDraft(ctx context.Context, staffUserID, staffName, orgID string, input CreateReleaseInput) (*Release, error) {
	title := strings.TrimSpace(input.Title)
	if title == "" {
		return nil, ErrTitleRequired
	}

	startDate, err := parseDate(input.PeriodStart)
	if err != nil {
		return nil, ErrInvalidPeriod
	}
	endDate, err := parseDate(input.PeriodEnd)
	if err != nil {
		return nil, ErrInvalidPeriod
	}
	if startDate.After(endDate) {
		return nil, ErrInvalidPeriod
	}

	relID, err := uuid.NewV7()
	if err != nil {
		relID = uuid.New()
	}

	now := time.Now().UTC()
	createdBy := staffName
	if staffUserID != "" {
		createdBy = fmt.Sprintf("%s (%s)", staffName, staffUserID)
	}

	release := &Release{
		ID:          relID.String(),
		OrgID:       orgID,
		Title:       title,
		Summary:     strings.TrimSpace(input.Summary),
		PeriodStart: startDate,
		PeriodEnd:   endDate,
		Status:      StatusDraft,
		CreatedBy:   createdBy,
		CreatedAt:   now,
		UpdatedAt:   now,
	}

	items := make([]ReleaseItem, 0, len(input.Items))
	for i, it := range input.Items {
		itemTitle := strings.TrimSpace(it.TitleSnapshot)
		if itemTitle == "" {
			return nil, ErrItemTitleRequired
		}
		itemID, err := uuid.NewV7()
		if err != nil {
			itemID = uuid.New()
		}

		kind := strings.ToLower(strings.TrimSpace(it.Kind))
		if kind != KindFeature && kind != KindImprovement && kind != KindBugfix {
			kind = KindFeature
		}

		sortOrder := it.SortOrder
		if sortOrder == 0 {
			sortOrder = i + 1
		}

		items = append(items, ReleaseItem{
			ID:            itemID.String(),
			ReleaseID:     release.ID,
			OrgID:         orgID,
			RequestRef:    strings.TrimSpace(it.RequestRef),
			TitleSnapshot: itemTitle,
			Kind:          kind,
			Note:          strings.TrimSpace(it.Note),
			SortOrder:     sortOrder,
			CreatedAt:     now,
			UpdatedAt:     now,
		})
	}
	release.Items = items

	if err := s.repo.CreateRelease(ctx, release); err != nil {
		return nil, err
	}

	return release, nil
}

func (s *service) GetRelease(ctx context.Context, orgID, id string, isStaff bool) (*Release, error) {
	onlyPublished := !isStaff
	return s.repo.GetReleaseByID(ctx, orgID, id, true, onlyPublished)
}

func (s *service) ListReleases(ctx context.Context, orgID string, isStaff bool, offset, limit int) ([]Release, int64, error) {
	onlyPublished := !isStaff
	return s.repo.ListReleases(ctx, orgID, onlyPublished, offset, limit)
}

func (s *service) UpdateRelease(ctx context.Context, staffUserID, orgID, id string, input UpdateReleaseInput, ip, ua string) (*Release, error) {
	current, err := s.repo.GetReleaseByID(ctx, orgID, id, true, false)
	if err != nil {
		return nil, err
	}

	// Skenario 1: Rilis sudah Published
	// Hanya summary dan note item yang boleh diedit.
	if current.Status == StatusPublished {
		if input.Title != nil && strings.TrimSpace(*input.Title) != current.Title {
			return nil, ErrLockedFieldModified
		}
		if input.PeriodStart != nil {
			d, err := parseDate(*input.PeriodStart)
			if err != nil || !d.Equal(current.PeriodStart) {
				return nil, ErrLockedFieldModified
			}
		}
		if input.PeriodEnd != nil {
			d, err := parseDate(*input.PeriodEnd)
			if err != nil || !d.Equal(current.PeriodEnd) {
				return nil, ErrLockedFieldModified
			}
		}

		itemNotes := make(map[string]string)
		if input.Items != nil {
			existingMap := make(map[string]ReleaseItem)
			for _, it := range current.Items {
				existingMap[it.ID] = it
			}

			// Memastikan semua item yang diberikan ada di rilis dan hanya mengubah note
			for _, it := range input.Items {
				existing, exists := existingMap[it.ID]
				if !exists {
					return nil, ErrLockedFieldModified
				}
				if it.TitleSnapshot != "" && strings.TrimSpace(it.TitleSnapshot) != existing.TitleSnapshot {
					return nil, ErrLockedFieldModified
				}
				if it.Kind != "" && strings.TrimSpace(it.Kind) != existing.Kind {
					return nil, ErrLockedFieldModified
				}
				if it.RequestRef != "" && strings.TrimSpace(it.RequestRef) != existing.RequestRef {
					return nil, ErrLockedFieldModified
				}
				itemNotes[it.ID] = strings.TrimSpace(it.Note)
			}
		}

		newSummary := current.Summary
		if input.Summary != nil {
			newSummary = strings.TrimSpace(*input.Summary)
		}

		updated, err := s.repo.UpdatePublishedRelease(ctx, current.OrgID, id, newSummary, itemNotes)
		if err != nil {
			return nil, err
		}

		// Tulis log audit untuk edit rilis terbit
		if s.audit != nil {
			changes := map[string]any{
				"summary_updated": input.Summary != nil,
				"notes_updated":   len(itemNotes) > 0,
			}
			_ = s.audit.Log(ctx, nil, &current.OrgID, &staffUserID, "DELIVERY_RELEASE_UPDATE", "release", id, changes, ip, ua)
		}

		return updated, nil
	}

	// Skenario 2: Rilis masih berstatus Draft
	// Staf dapat mengubah seluruh field dan struktur item
	if input.Title != nil {
		t := strings.TrimSpace(*input.Title)
		if t == "" {
			return nil, ErrTitleRequired
		}
		current.Title = t
	}
	if input.Summary != nil {
		current.Summary = strings.TrimSpace(*input.Summary)
	}
	if input.PeriodStart != nil {
		d, err := parseDate(*input.PeriodStart)
		if err != nil {
			return nil, ErrInvalidPeriod
		}
		current.PeriodStart = d
	}
	if input.PeriodEnd != nil {
		d, err := parseDate(*input.PeriodEnd)
		if err != nil {
			return nil, ErrInvalidPeriod
		}
		current.PeriodEnd = d
	}
	if current.PeriodStart.After(current.PeriodEnd) {
		return nil, ErrInvalidPeriod
	}

	current.UpdatedAt = time.Now().UTC()

	var updatedItems []ReleaseItem
	if input.Items != nil {
		updatedItems = make([]ReleaseItem, 0, len(input.Items))
		for i, it := range input.Items {
			itemTitle := strings.TrimSpace(it.TitleSnapshot)
			if itemTitle == "" {
				return nil, ErrItemTitleRequired
			}
			itemID := it.ID
			if itemID == "" {
				newID, err := uuid.NewV7()
				if err != nil {
					newID = uuid.New()
				}
				itemID = newID.String()
			}

			kind := strings.ToLower(strings.TrimSpace(it.Kind))
			if kind != KindFeature && kind != KindImprovement && kind != KindBugfix {
				kind = KindFeature
			}

			sortOrder := it.SortOrder
			if sortOrder == 0 {
				sortOrder = i + 1
			}

			updatedItems = append(updatedItems, ReleaseItem{
				ID:            itemID,
				ReleaseID:     current.ID,
				OrgID:         current.OrgID,
				RequestRef:    strings.TrimSpace(it.RequestRef),
				TitleSnapshot: itemTitle,
				Kind:          kind,
				Note:          strings.TrimSpace(it.Note),
				SortOrder:     sortOrder,
				CreatedAt:     current.UpdatedAt,
				UpdatedAt:     current.UpdatedAt,
			})
		}
	}

	if err := s.repo.UpdateDraftRelease(ctx, current, updatedItems); err != nil {
		return nil, err
	}

	if s.audit != nil {
		_ = s.audit.Log(ctx, nil, &current.OrgID, &staffUserID, "DELIVERY_DRAFT_UPDATE", "release", id, nil, ip, ua)
	}

	return s.repo.GetReleaseByID(ctx, orgID, id, true, false)
}

func (s *service) PublishRelease(ctx context.Context, staffUserID, orgID, id string, ip, ua string) (*Release, error) {
	current, err := s.repo.GetReleaseByID(ctx, orgID, id, true, false)
	if err != nil {
		return nil, err
	}

	if current.Status == StatusPublished {
		return current, nil
	}

	now := time.Now().UTC()
	published, err := s.repo.PublishRelease(ctx, current.OrgID, id, now)
	if err != nil {
		return nil, err
	}

	// 1. Catat log audit penerbitan rilis
	if s.audit != nil {
		_ = s.audit.Log(ctx, nil, &current.OrgID, &staffUserID, "DELIVERY_RELEASE_PUBLISHED", "release", id, map[string]string{
			"title":        current.Title,
			"published_at": now.Format(time.RFC3339),
		}, ip, ua)
	}

	// 2. Kirim notifikasi email ke seluruh client_owner (tidak ke client_member)
	if s.notifier != nil {
		owners, err := s.repo.FindOrgOwners(ctx, current.OrgID)
		if err == nil && len(owners) > 0 {
			subject := fmt.Sprintf("Catatan Rilis Baru: %s", current.Title)
			periodStr := fmt.Sprintf("%s s/d %s", current.PeriodStart.Format("02 Jan 2006"), current.PeriodEnd.Format("02 Jan 2006"))

			for _, owner := range owners {
				textBody := fmt.Sprintf(
					"Halo %s,\n\nCatatan rilis baru \"%s\" untuk periode %s telah diterbitkan oleh tim rekayasa GiLabs.\n\nRingkasan Rilis:\n%s\n\nSilakan masuk ke portal GiLabs (app.gilabs.id) untuk melihat rincian item pekerjaan yang telah dirilis.\n\nSalam,\nTim GiLabs",
					owner.Name, current.Title, periodStr, current.Summary,
				)
				htmlBody := fmt.Sprintf(
					"<p>Halo <strong>%s</strong>,</p><p>Catatan rilis baru <strong>%s</strong> untuk periode %s telah diterbitkan oleh tim rekayasa GiLabs.</p><blockquote>%s</blockquote><p>Silakan masuk ke portal GiLabs untuk melihat rincian item pekerjaan yang telah dirilis.</p><p>Salam,<br>Tim GiLabs</p>",
					owner.Name, current.Title, periodStr, current.Summary,
				)
				s.notifier.Send(ctx, owner.Email, subject, textBody, htmlBody)
			}
		}
	}

	core.EmitNotificationToOrgMembers(ctx, s.repo.DB(), current.OrgID, staffUserID, core.EmitNotificationInput{
		OrgID:       current.OrgID,
		Category:    core.NotifCategoryRelease,
		GroupKey:    "release:" + current.ID,
		Title:       "Catatan rilis baru: " + current.Title,
		BodyPreview: current.Summary,
		TargetURL:   "/releases/" + current.ID,
		ActorName:   "Tim GiLabs",
	})

	return published, nil
}
