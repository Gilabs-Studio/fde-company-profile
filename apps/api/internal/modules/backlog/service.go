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
	ConfirmEstimate(ctx context.Context, orgID, id, staffID, staffName string, input ConfirmEstimateInput) (*Request, error)
	UpdateRoadmap(ctx context.Context, orgID, id string, items []RoadmapItem, isStaff bool) (*Request, error)
	AddRoadmapItem(ctx context.Context, orgID, id string, input AddRoadmapItemInput, isStaff bool) (*Request, error)
	MarkRoadmapItemsRead(ctx context.Context, orgID, id string, itemIDs []string) (*Request, error)
	ReorderRequests(ctx context.Context, orgID string, orderedIDs []string, isStaff bool) ([]Request, error)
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

func publishRequestUpdated(req *Request) {
	if req == nil || req.OrgID == "" {
		return
	}
	core.DefaultEventHub().PublishOrgAndStaff(req.OrgID, "request.updated", map[string]any{
		"request_id":   req.ID,
		"org_id":       req.OrgID,
		"status":       req.Status,
		"title":        req.Title,
		"confirmed_at": req.ConfirmedAt,
		"updated_at":   req.UpdatedAt,
	})
}

func (s *service) CreateRequest(ctx context.Context, orgID, userID, userName string, input CreateRequestInput) (*Request, error) {
	kind := strings.TrimSpace(input.Kind)
	if kind == "" {
		kind = KindFeature
		for _, item := range input.RoadmapItems {
			if k := strings.TrimSpace(item.Kind); k != "" && IsValidKind(k) {
				kind = k
				break
			}
		}
	}
	if !IsValidKind(kind) {
		return nil, ErrInvalidKind
	}

	priority := input.Priority
	if priority == "" {
		priority = PriorityNormal
	}
	if !IsValidPriority(priority) {
		return nil, ErrInvalidPriority
	}

	uiStyle := input.UIStyle
	if uiStyle == "" {
		uiStyle = UIStyleNormal
	}
	if !IsValidUIStyle(uiStyle) {
		return nil, ErrInvalidUIStyle
	}

	colorTheme := input.ColorTheme
	if colorTheme == "" {
		colorTheme = ColorThemeObsidian
	}
	if !IsValidColorTheme(colorTheme) {
		return nil, ErrInvalidColorTheme
	}

	secondaryColor := strings.TrimSpace(input.SecondaryColor)
	if !IsValidOptionalHexColor(secondaryColor) {
		return nil, ErrInvalidColorTheme
	}
	accentColor := strings.TrimSpace(input.AccentColor)
	if !IsValidOptionalHexColor(accentColor) {
		return nil, ErrInvalidColorTheme
	}

	initialItems := make([]RoadmapItem, 0, len(input.RoadmapItems))
	for _, it := range normalizeRoadmapItems(input.RoadmapItems) {
		it.Done = false
		it.StartDate = ""
		it.EndDate = ""
		initialItems = append(initialItems, it)
	}

	uiStyleNote := strings.TrimSpace(input.UIStyleNote)
	if len(uiStyleNote) > 160 {
		uiStyleNote = uiStyleNote[:160]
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
		Kind:               kind,
		Priority:           priority,
		UIStyle:            uiStyle,
		UIStyleNote:        uiStyleNote,
		ColorTheme:         colorTheme,
		SecondaryColor:     secondaryColor,
		AccentColor:        accentColor,
		RoadmapJSON:        "[]",
		RoadmapItems:       initialItems,
		ReferenceMediaJSON: "[]",
		ReferenceMedia:     input.ReferenceMedia,
		Status:             StatusInbox,
		Position:           float64(num * 1000),
		RequestedBy:        userID,
		RequestedByName:    userName,
		CreatedAt:          now,
		UpdatedAt:          now,
	}
	req.SyncRoadmapJSON()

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
	publishRequestUpdated(req)
	core.EmitNotificationToStaff(ctx, s.repo.DB(), orgID, userID, false, core.EmitNotificationInput{
		OrgID:       orgID,
		Category:    core.NotifCategoryRequest,
		GroupKey:    "request:" + req.ID,
		Title:       fmt.Sprintf("Project baru #%d: %s", req.RequestNumber, req.Title),
		BodyPreview: req.Description,
		TargetURL:   "/workspace?request=" + req.ID + "&org=" + orgID,
		ActorName:   userName,
	})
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
		if input.UIStyle != nil {
			if !IsValidUIStyle(*input.UIStyle) {
				return nil, ErrInvalidUIStyle
			}
			req.UIStyle = *input.UIStyle
		}
		if input.ColorTheme != nil {
			if !IsValidColorTheme(*input.ColorTheme) {
				return nil, ErrInvalidColorTheme
			}
			req.ColorTheme = *input.ColorTheme
		}
		if input.UIStyleNote != nil {
			req.UIStyleNote = strings.TrimSpace(*input.UIStyleNote)
		}
		if input.SecondaryColor != nil {
			if !IsValidOptionalHexColor(*input.SecondaryColor) {
				return nil, ErrInvalidColorTheme
			}
			req.SecondaryColor = strings.TrimSpace(*input.SecondaryColor)
		}
		if input.AccentColor != nil {
			if !IsValidOptionalHexColor(*input.AccentColor) {
				return nil, ErrInvalidColorTheme
			}
			req.AccentColor = strings.TrimSpace(*input.AccentColor)
		}
		if input.UIStyleNote != nil {
			req.UIStyleNote = strings.TrimSpace(*input.UIStyleNote)
		}
		if input.SecondaryColor != nil {
			if !IsValidOptionalHexColor(*input.SecondaryColor) {
				return nil, ErrInvalidColorTheme
			}
			req.SecondaryColor = strings.TrimSpace(*input.SecondaryColor)
		}
		if input.AccentColor != nil {
			if !IsValidOptionalHexColor(*input.AccentColor) {
				return nil, ErrInvalidColorTheme
			}
			req.AccentColor = strings.TrimSpace(*input.AccentColor)
		}
		if input.ReferenceMedia != nil {
			req.ReferenceMedia = *input.ReferenceMedia
		}
	} else {
		// Staff can update title, description, criteria, kind, priority, visual brief, and position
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
		if input.UIStyle != nil {
			if !IsValidUIStyle(*input.UIStyle) {
				return nil, ErrInvalidUIStyle
			}
			req.UIStyle = *input.UIStyle
		}
		if input.ColorTheme != nil {
			if !IsValidColorTheme(*input.ColorTheme) {
				return nil, ErrInvalidColorTheme
			}
			req.ColorTheme = *input.ColorTheme
		}
		if input.UIStyleNote != nil {
			req.UIStyleNote = strings.TrimSpace(*input.UIStyleNote)
		}
		if input.SecondaryColor != nil {
			if !IsValidOptionalHexColor(*input.SecondaryColor) {
				return nil, ErrInvalidColorTheme
			}
			req.SecondaryColor = strings.TrimSpace(*input.SecondaryColor)
		}
		if input.AccentColor != nil {
			if !IsValidOptionalHexColor(*input.AccentColor) {
				return nil, ErrInvalidColorTheme
			}
			req.AccentColor = strings.TrimSpace(*input.AccentColor)
		}
		if input.Position != nil {
			req.Position = *input.Position
		}
		scheduleChanged := false
		if input.TargetStartDate != nil {
			startStr := strings.TrimSpace(*input.TargetStartDate)
			if startStr == "" {
				req.TargetStartTime = nil
			} else {
				parsed, err := time.Parse("2006-01-02", startStr)
				if err != nil {
					return nil, ErrInvalidScheduleDates
				}
				t := parsed.UTC()
				req.TargetStartTime = &t
			}
			scheduleChanged = true
		}
		if input.TargetEndDate != nil {
			endStr := strings.TrimSpace(*input.TargetEndDate)
			if endStr == "" {
				req.TargetEndTime = nil
			} else {
				parsed, err := time.Parse("2006-01-02", endStr)
				if err != nil {
					return nil, ErrInvalidScheduleDates
				}
				t := parsed.UTC()
				req.TargetEndTime = &t
			}
			scheduleChanged = true
		}
		if req.TargetStartTime != nil && req.TargetEndTime != nil && req.TargetEndTime.Before(*req.TargetStartTime) {
			return nil, ErrInvalidScheduleDates
		}
		if input.EstimatedDuration != nil {
			req.EstimatedDuration = strings.TrimSpace(*input.EstimatedDuration)
		} else if scheduleChanged && req.TargetStartTime != nil && req.TargetEndTime != nil {
			req.EstimatedDuration = formatIndonesianRangeLabel(*req.TargetStartTime, *req.TargetEndTime)
		}
		if input.DeveloperNote != nil {
			req.DeveloperNote = strings.TrimSpace(*input.DeveloperNote)
		}
		if scheduleChanged {
			req.ClientReordered = false
			if req.TargetStartTime != nil && req.TargetEndTime != nil {
				req.RoadmapItems = distributeMilestoneDates(req.RoadmapItems, req.TargetStartTime, req.TargetEndTime)
			}
		} else if input.ClearClientReordered != nil && *input.ClearClientReordered {
			req.ClientReordered = false
		}
	}

	req.SyncRoadmapJSON()
	req.UpdatedAt = time.Now().UTC()
	if err := s.repo.UpdateRequest(ctx, nil, req); err != nil {
		return nil, err
	}

	req.AfterFind(nil)
	publishRequestUpdated(req)
	return req, nil
}

func parseScheduleRange(startStr, endStr string) (*time.Time, *time.Time, error) {
	sTrim := strings.TrimSpace(startStr)
	eTrim := strings.TrimSpace(endStr)
	if sTrim == "" && eTrim == "" {
		return nil, nil, nil
	}
	if sTrim == "" || eTrim == "" {
		return nil, nil, ErrInvalidScheduleDates
	}
	sParsed, err := time.Parse("2006-01-02", sTrim)
	if err != nil {
		return nil, nil, ErrInvalidScheduleDates
	}
	eParsed, err := time.Parse("2006-01-02", eTrim)
	if err != nil {
		return nil, nil, ErrInvalidScheduleDates
	}
	if eParsed.Before(sParsed) {
		return nil, nil, ErrInvalidScheduleDates
	}
	sUTC := sParsed.UTC()
	eUTC := eParsed.UTC()
	return &sUTC, &eUTC, nil
}

var idShortMonths = []string{"Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"}

func formatShortDateID(t time.Time) string {
	m := idShortMonths[int(t.Month())-1]
	return fmt.Sprintf("%d %s %d", t.Day(), m, t.Year())
}

func formatIndonesianRangeLabel(start, end time.Time) string {
	days := int(end.Sub(start).Hours()/24) + 1
	if days < 1 {
		days = 1
	}
	if start.Year() == end.Year() && start.Month() == end.Month() {
		return fmt.Sprintf("%d–%d %s %d (%d hari)", start.Day(), end.Day(), idShortMonths[int(start.Month())-1], start.Year(), days)
	}
	return fmt.Sprintf("%s – %s (%d hari)", formatShortDateID(start), formatShortDateID(end), days)
}

func normalizeRoadmapItems(items []RoadmapItem) []RoadmapItem {
	normalized := make([]RoadmapItem, 0, len(items))
	for _, item := range items {
		title := strings.TrimSpace(item.Title)
		if title == "" {
			continue
		}
		id := strings.TrimSpace(item.ID)
		if id == "" {
			uid, _ := uuid.NewV7()
			id = uid.String()
		}
		kind := strings.TrimSpace(item.Kind)
		if kind == "" || !IsValidKind(kind) {
			kind = KindFeature
		}
		normalized = append(normalized, RoadmapItem{
			ID:             id,
			Title:          title,
			Description:    strings.TrimSpace(item.Description),
			Kind:           kind,
			PriorityOrder:  len(normalized) + 1,
			Done:           item.Done,
			StartDate:      strings.TrimSpace(item.StartDate),
			EndDate:        strings.TrimSpace(item.EndDate),
			CompletionNote: strings.TrimSpace(item.CompletionNote),
			CompletedAt:    strings.TrimSpace(item.CompletedAt),
			ClientReadAt:   strings.TrimSpace(item.ClientReadAt),
			ProofAssetID:   strings.TrimSpace(item.ProofAssetID),
			ProofAssetName: strings.TrimSpace(item.ProofAssetName),
			ProofExpiresAt: strings.TrimSpace(item.ProofExpiresAt),
		})
	}
	return normalized
}

func validateAndRollupMilestones(items []RoadmapItem) ([]RoadmapItem, *time.Time, *time.Time, error) {
	normalized := normalizeRoadmapItems(items)
	var minStart *time.Time
	var maxEnd *time.Time
	for i := range normalized {
		sStr := normalized[i].StartDate
		eStr := normalized[i].EndDate
		if sStr == "" && eStr == "" {
			continue
		}
		sTime, eTime, err := parseScheduleRange(sStr, eStr)
		if err != nil {
			return nil, nil, nil, err
		}
		if minStart == nil || sTime.Before(*minStart) {
			t := *sTime
			minStart = &t
		}
		if maxEnd == nil || eTime.After(*maxEnd) {
			t := *eTime
			maxEnd = &t
		}
	}
	return normalized, minStart, maxEnd, nil
}

func distributeMilestoneDates(items []RoadmapItem, start, end *time.Time) []RoadmapItem {
	normalized := normalizeRoadmapItems(items)
	if start == nil || end == nil || len(normalized) == 0 {
		return normalized
	}
	totalDays := int(end.Sub(*start).Hours()/24) + 1
	if totalDays < 1 {
		totalDays = 1
	}
	n := len(normalized)
	for i := range normalized {
		if normalized[i].StartDate != "" && normalized[i].EndDate != "" {
			continue
		}
		startOffset := (i * totalDays) / n
		endOffset := ((i + 1) * totalDays) / n - 1
		if endOffset < startOffset {
			endOffset = startOffset
		}
		if endOffset >= totalDays {
			endOffset = totalDays - 1
		}
		mStart := start.AddDate(0, 0, startOffset)
		mEnd := start.AddDate(0, 0, endOffset)
		normalized[i].StartDate = mStart.Format("2006-01-02")
		normalized[i].EndDate = mEnd.Format("2006-01-02")
	}
	return normalized
}

func (s *service) ConfirmEstimate(ctx context.Context, orgID, id, staffID, staffName string, input ConfirmEstimateInput) (*Request, error) {
	req, err := s.repo.GetRequestByID(ctx, orgID, id)
	if err != nil {
		return nil, err
	}

	var mergedItems []RoadmapItem
	if len(req.RoadmapItems) > 0 {
		byID := make(map[string]RoadmapItem, len(input.RoadmapItems))
		for _, item := range input.RoadmapItems {
			if item.ID != "" {
				byID[item.ID] = item
			}
		}
		mergedItems = make([]RoadmapItem, len(req.RoadmapItems))
		for i, existing := range req.RoadmapItems {
			updated := existing
			if match, ok := byID[existing.ID]; ok {
				updated.Done = match.Done
				updated.StartDate = strings.TrimSpace(match.StartDate)
				updated.EndDate = strings.TrimSpace(match.EndDate)
			}
			mergedItems[i] = updated
		}
	} else {
		mergedItems = input.RoadmapItems
	}

	normalizedItems, mMinStart, mMaxEnd, err := validateAndRollupMilestones(mergedItems)
	if err != nil {
		return nil, err
	}

	startTime, endTime, err := parseScheduleRange(input.TargetStartDate, input.TargetEndDate)
	if err != nil {
		return nil, err
	}
	if startTime == nil && mMinStart != nil {
		startTime = mMinStart
		endTime = mMaxEnd
	}

	durationLabel := strings.TrimSpace(input.EstimatedDuration)
	if durationLabel == "" && startTime != nil && endTime != nil {
		durationLabel = formatIndonesianRangeLabel(*startTime, *endTime)
	}
	if len(durationLabel) < 2 {
		return nil, ErrInvalidScheduleDates
	}

	now := time.Now().UTC()
	req.EstimatedDuration = durationLabel
	req.DeveloperNote = strings.TrimSpace(input.DeveloperNote)
	if startTime != nil && endTime != nil {
		req.TargetStartTime = startTime
		req.TargetEndTime = endTime
	}
	req.ClientReordered = false
	req.ConfirmedAt = &now
	req.ConfirmedByName = staffName
	req.RoadmapItems = distributeMilestoneDates(normalizedItems, req.TargetStartTime, req.TargetEndTime)
	req.SyncRoadmapJSON()
	req.UpdatedAt = now

	if input.AutoPlan && req.Status == StatusInbox {
		tx := s.repo.DB().Begin()
		defer func() {
			if r := recover(); r != nil {
				tx.Rollback()
			}
		}()

		req.Status = StatusPlanned
		if err := s.repo.UpdateRequest(ctx, tx, req); err != nil {
			tx.Rollback()
			return nil, fmt.Errorf("confirming estimate and planning request: %w", err)
		}

		histID, _ := uuid.NewV7()
		hist := &StatusHistory{
			ID:         histID.String(),
			OrgID:      orgID,
			RequestID:  req.ID,
			FromStatus: StatusInbox,
			ToStatus:   StatusPlanned,
			ActorID:    staffID,
			ActorName:  staffName,
			ActorType:  ActorTypeStaff,
			Notes:      "Estimasi dikonfirmasi: " + req.EstimatedDuration,
			CreatedAt:  now,
		}
		if err := s.repo.CreateStatusHistory(ctx, tx, hist); err != nil {
			tx.Rollback()
			return nil, fmt.Errorf("recording estimate status history: %w", err)
		}

		if err := tx.Commit().Error; err != nil {
			return nil, fmt.Errorf("committing estimate confirmation: %w", err)
		}
	} else {
		if err := s.repo.UpdateRequest(ctx, nil, req); err != nil {
			return nil, err
		}
	}

	req.AfterFind(nil)
	publishRequestUpdated(req)
	core.EmitNotificationToOrgMembers(ctx, s.repo.DB(), orgID, staffID, core.EmitNotificationInput{
		OrgID:       orgID,
		Category:    core.NotifCategoryRequest,
		GroupKey:    "request:" + req.ID,
		Title:       fmt.Sprintf("Estimasi #%d dikonfirmasi: %s", req.RequestNumber, req.Title),
		BodyPreview: "Estimasi pengerjaan: " + req.EstimatedDuration,
		TargetURL:   "/workspace?request=" + req.ID,
		ActorName:   staffName,
	})
	return req, nil
}


func (s *service) UpdateRoadmap(ctx context.Context, orgID, id string, items []RoadmapItem, isStaff bool) (*Request, error) {
	req, err := s.repo.GetRequestByID(ctx, orgID, id)
	if err != nil {
		return nil, err
	}

	newlyDoneCount := 0
	lastDoneTitle := ""
	if !isStaff {
		if req.Status == StatusCancelled {
			return nil, ErrOnlyInboxEditable
		}
		existingByID := make(map[string]RoadmapItem, len(req.RoadmapItems))
		for _, item := range req.RoadmapItems {
			existingByID[item.ID] = item
		}

		reordered := make([]RoadmapItem, 0, len(req.RoadmapItems))
		seen := make(map[string]bool, len(req.RoadmapItems))
		for _, item := range items {
			existing, ok := existingByID[item.ID]
			if !ok || seen[item.ID] {
				continue
			}
			seen[item.ID] = true
			existing.PriorityOrder = len(reordered) + 1
			reordered = append(reordered, existing)
		}
		// Keep any existing items not included in payload at the end so nothing is lost
		for _, existing := range req.RoadmapItems {
			if !seen[existing.ID] {
				existing.PriorityOrder = len(reordered) + 1
				reordered = append(reordered, existing)
			}
		}
		req.RoadmapItems = reordered
	} else {
		if len(items) != len(req.RoadmapItems) {
			return nil, ErrStaffScopeMutationForbidden
		}
		merged := make([]RoadmapItem, len(req.RoadmapItems))
		for i, existing := range req.RoadmapItems {
			if items[i].ID != existing.ID {
				return nil, ErrStaffScopeMutationForbidden
			}
			updated := existing
			updated.Done = items[i].Done
			updated.StartDate = strings.TrimSpace(items[i].StartDate)
			updated.EndDate = strings.TrimSpace(items[i].EndDate)
			if items[i].CompletionNote != "" || !items[i].Done {
				updated.CompletionNote = strings.TrimSpace(items[i].CompletionNote)
			}
			if items[i].ProofAssetID != "" || !items[i].Done {
				updated.ProofAssetID = strings.TrimSpace(items[i].ProofAssetID)
				updated.ProofAssetName = strings.TrimSpace(items[i].ProofAssetName)
				updated.ProofExpiresAt = strings.TrimSpace(items[i].ProofExpiresAt)
			}
			if updated.Done && !existing.Done {
				newlyDoneCount++
				lastDoneTitle = updated.Title
			}
			if updated.Done && updated.CompletedAt == "" {
				updated.CompletedAt = time.Now().UTC().Format(time.RFC3339)
			} else if !updated.Done {
				updated.CompletedAt = ""
			}
			if existing.Done && items[i].Done {
				updated.ClientReadAt = existing.ClientReadAt
			} else {
				updated.ClientReadAt = ""
			}
			merged[i] = updated
		}

		validated, mMinStart, mMaxEnd, err := validateAndRollupMilestones(merged)
		if err != nil {
			return nil, err
		}
		req.RoadmapItems = validated
		if req.StartedAt == nil {
			for _, it := range validated {
				if it.Done {
					now := time.Now().UTC()
					req.StartedAt = &now
					break
				}
			}
		}
		if mMinStart != nil && mMaxEnd != nil {
			req.TargetStartTime = mMinStart
			req.TargetEndTime = mMaxEnd
			req.EstimatedDuration = formatIndonesianRangeLabel(*mMinStart, *mMaxEnd)
			if req.ConfirmedAt == nil {
				now := time.Now().UTC()
				req.ConfirmedAt = &now
			}
		}
	}

	req.SyncRoadmapJSON()
	req.UpdatedAt = time.Now().UTC()
	if err := s.repo.UpdateRequest(ctx, nil, req); err != nil {
		return nil, err
	}

	req.AfterFind(nil)
	publishRequestUpdated(req)
	if isStaff && newlyDoneCount > 0 {
		preview := fmt.Sprintf("%d item roadmap selesai", newlyDoneCount)
		if lastDoneTitle != "" {
			preview = fmt.Sprintf("%d item roadmap selesai (%s)", newlyDoneCount, lastDoneTitle)
		}
		core.EmitNotificationToOrgMembers(ctx, s.repo.DB(), orgID, "", core.EmitNotificationInput{
			OrgID:       orgID,
			Category:    core.NotifCategoryRequest,
			GroupKey:    "request:" + req.ID,
			Title:       fmt.Sprintf("Progres #%d diperbarui: %s", req.RequestNumber, req.Title),
			BodyPreview: preview,
			TargetURL:   "/workspace?request=" + req.ID,
			ActorName:   "Tim GiLabs",
		})
	}
	return req, nil
}

func (s *service) ReorderRequests(ctx context.Context, orgID string, orderedIDs []string, isStaff bool) ([]Request, error) {
	if isStaff {
		return nil, ErrStaffScopeMutationForbidden
	}

	existing, _, err := s.repo.ListRequests(ctx, ListRequestsFilter{
		OrgID:            orgID,
		Sort:             "position_asc",
		ExcludeCancelled: true,
		Limit:            100,
	})
	if err != nil {
		return nil, err
	}

	byID := make(map[string]Request, len(existing))
	oldIndex := make(map[string]int, len(existing))
	for i, r := range existing {
		byID[r.ID] = r
		oldIndex[r.ID] = i
	}

	seen := make(map[string]bool, len(orderedIDs))
	cleaned := make([]string, 0, len(orderedIDs))
	for _, rawID := range orderedIDs {
		id := strings.TrimSpace(rawID)
		if id == "" || seen[id] {
			continue
		}
		if _, ok := byID[id]; !ok {
			continue
		}
		seen[id] = true
		cleaned = append(cleaned, id)
	}
	for _, r := range existing {
		if !seen[r.ID] {
			seen[r.ID] = true
			cleaned = append(cleaned, r.ID)
		}
	}

	var finalOrder []string
	var updates []RequestReorderUpdate

	if isStaff {
		finalOrder = cleaned
		updates = make([]RequestReorderUpdate, 0, len(finalOrder))
		falseVal := false
		for idx, id := range finalOrder {
			updates = append(updates, RequestReorderUpdate{
				ID:              id,
				Position:        float64((idx + 1) * 1000),
				ClientReordered: &falseVal,
			})
		}
	} else {
		// Active requests stay locked ahead of queued requests (inbox/planned/etc.)
		activeOrder := make([]string, 0, len(existing))
		queuedOrder := make([]string, 0, len(cleaned))
		for _, r := range existing {
			if r.Status == StatusActive {
				activeOrder = append(activeOrder, r.ID)
			}
		}
		for _, id := range cleaned {
			if byID[id].Status != StatusActive {
				queuedOrder = append(queuedOrder, id)
			}
		}
		finalOrder = append(activeOrder, queuedOrder...)
		updates = make([]RequestReorderUpdate, 0, len(finalOrder))
		for idx, id := range finalOrder {
			upd := RequestReorderUpdate{
				ID:       id,
				Position: float64((idx + 1) * 1000),
			}
			if byID[id].Status != StatusActive && oldIndex[id] != idx {
				trueVal := true
				upd.ClientReordered = &trueVal
			}
			updates = append(updates, upd)
		}
	}

	if len(updates) > 0 {
		if err := s.repo.ReorderRequests(ctx, orgID, updates); err != nil {
			return nil, fmt.Errorf("reordering requests: %w", err)
		}
	}

	items, _, err := s.repo.ListRequests(ctx, ListRequestsFilter{
		OrgID: orgID,
		Sort:  "position_asc",
		Limit: 100,
	})
	if err != nil {
		return nil, err
	}
	core.DefaultEventHub().PublishOrgAndStaff(orgID, "request.updated", map[string]any{
		"org_id":    orgID,
		"reordered": true,
	})
	return items, nil
}

func (s *service) AddRoadmapItem(ctx context.Context, orgID, id string, input AddRoadmapItemInput, isStaff bool) (*Request, error) {
	req, err := s.repo.GetRequestByID(ctx, orgID, id)
	if err != nil {
		return nil, err
	}

	if req.Status == StatusCancelled {
		return nil, ErrOnlyInboxEditable
	}
	if req.Status == StatusDone || req.Status == StatusInReview {
		if req.StartedAt != nil {
			req.Status = StatusActive
		} else if req.ConfirmedAt != nil {
			req.Status = StatusPlanned
		} else {
			req.Status = StatusInbox
		}
		req.DoneAt = nil
	}

	trimmed := strings.TrimSpace(input.Title)
	if len(trimmed) < 2 {
		return nil, ErrInvalidKind
	}

	kind := strings.TrimSpace(input.Kind)
	if kind == "" {
		kind = KindFeature
	} else if !IsValidKind(kind) {
		return nil, ErrInvalidKind
	}

	startStr := ""
	endStr := ""
	if isStaff && (strings.TrimSpace(input.StartDate) != "" || strings.TrimSpace(input.EndDate) != "") {
		if _, _, err := parseScheduleRange(input.StartDate, input.EndDate); err != nil {
			return nil, err
		}
		startStr = strings.TrimSpace(input.StartDate)
		endStr = strings.TrimSpace(input.EndDate)
	}

	itemID, _ := uuid.NewV7()
	req.RoadmapItems = append(req.RoadmapItems, RoadmapItem{
		ID:            itemID.String(),
		Title:         trimmed,
		Description:   strings.TrimSpace(input.Description),
		Kind:          kind,
		PriorityOrder: len(req.RoadmapItems) + 1,
		Done:          false,
		StartDate:     startStr,
		EndDate:       endStr,
	})

	if isStaff {
		validated, mMinStart, mMaxEnd, err := validateAndRollupMilestones(req.RoadmapItems)
		if err != nil {
			return nil, err
		}
		req.RoadmapItems = validated
		if mMinStart != nil && mMaxEnd != nil {
			req.TargetStartTime = mMinStart
			req.TargetEndTime = mMaxEnd
			req.EstimatedDuration = formatIndonesianRangeLabel(*mMinStart, *mMaxEnd)
			if req.ConfirmedAt == nil {
				now := time.Now().UTC()
				req.ConfirmedAt = &now
			}
		}
	}

	req.SyncRoadmapJSON()
	req.UpdatedAt = time.Now().UTC()

	if err := s.repo.UpdateRequest(ctx, nil, req); err != nil {
		return nil, err
	}

	req.AfterFind(nil)
	publishRequestUpdated(req)
	return req, nil
}

func (s *service) MarkRoadmapItemsRead(ctx context.Context, orgID, id string, itemIDs []string) (*Request, error) {
	req, err := s.repo.GetRequestByID(ctx, orgID, id)
	if err != nil {
		return nil, err
	}

	targetSet := make(map[string]bool, len(itemIDs))
	for _, rawID := range itemIDs {
		trimmed := strings.TrimSpace(rawID)
		if trimmed != "" {
			targetSet[trimmed] = true
		}
	}

	nowStr := time.Now().UTC().Format(time.RFC3339)
	changed := false
	for i := range req.RoadmapItems {
		item := &req.RoadmapItems[i]
		if !item.Done || item.ClientReadAt != "" {
			continue
		}
		if len(targetSet) == 0 || targetSet[item.ID] {
			item.ClientReadAt = nowStr
			changed = true
		}
	}

	if !changed {
		return req, nil
	}

	req.SyncRoadmapJSON()
	req.UpdatedAt = time.Now().UTC()
	if err := s.repo.UpdateRequest(ctx, nil, req); err != nil {
		return nil, err
	}

	req.AfterFind(nil)
	publishRequestUpdated(req)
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
		// planned -> active, in_review, parked, cancelled
		if toStatus != StatusActive && toStatus != StatusInReview && toStatus != StatusParked && toStatus != StatusCancelled {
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

		if toStatus == StatusPlanned && actorType == ActorTypeStaff {
			if req.ConfirmedAt == nil {
				req.ConfirmedAt = &now
			}
			if strings.TrimSpace(req.ConfirmedByName) == "" {
				req.ConfirmedByName = actorName
			}
			if strings.TrimSpace(req.EstimatedDuration) == "" {
				if req.TargetStartTime != nil && req.TargetEndTime != nil {
					req.EstimatedDuration = formatIndonesianRangeLabel(*req.TargetStartTime, *req.TargetEndTime)
				} else {
					req.EstimatedDuration = "Disetujui FDE"
				}
			}
		}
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
	publishRequestUpdated(req)

	transitionPreview := fmt.Sprintf("Status berubah dari %s ke %s", fromStatus, toStatus)
	if strings.TrimSpace(input.Notes) != "" {
		transitionPreview = transitionPreview + " — " + strings.TrimSpace(input.Notes)
	}
	if actorType == ActorTypeStaff {
		core.EmitNotificationToOrgMembers(ctx, s.repo.DB(), orgID, actorID, core.EmitNotificationInput{
			OrgID:       orgID,
			Category:    core.NotifCategoryRequest,
			GroupKey:    "request:" + req.ID,
			Title:       fmt.Sprintf("Status #%d diperbarui: %s", req.RequestNumber, req.Title),
			BodyPreview: transitionPreview,
			TargetURL:   "/workspace?request=" + req.ID,
			ActorName:   actorName,
		})
	} else {
		core.EmitNotificationToStaff(ctx, s.repo.DB(), orgID, actorID, false, core.EmitNotificationInput{
			OrgID:       orgID,
			Category:    core.NotifCategoryRequest,
			GroupKey:    "request:" + req.ID,
			Title:       fmt.Sprintf("Status #%d diperbarui klien: %s", req.RequestNumber, req.Title),
			BodyPreview: transitionPreview,
			TargetURL:   "/workspace?request=" + req.ID + "&org=" + orgID,
			ActorName:   actorName,
		})
	}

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
