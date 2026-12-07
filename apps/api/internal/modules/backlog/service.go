package backlog

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"gilabs.id/portal/api/internal/core"
	"github.com/google/uuid"
	"gorm.io/gorm"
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
	UpdateRoadmapItem(ctx context.Context, orgID, requestID, itemID string, input UpdateRoadmapItemInput, isStaff bool) (*Request, error)
	DeleteRoadmapItem(ctx context.Context, orgID, requestID, itemID string) (*Request, error)
	MarkRoadmapItemsRead(ctx context.Context, orgID, id string, itemIDs []string) (*Request, error)
	ReorderRequests(ctx context.Context, orgID string, orderedIDs []string, isStaff bool) ([]Request, error)
	TransitionStatus(ctx context.Context, orgID, id string, input TransitionInput, actorID, actorName, actorType string) (*Request, error)
	GetCapacity(ctx context.Context, orgID string) (*CapacityInfo, error)
	CreateComment(ctx context.Context, orgID, requestID, authorID, authorName string, input CreateCommentInput, isStaff bool) (*Comment, error)
	ListComments(ctx context.Context, orgID, requestID string, isStaff bool) ([]Comment, error)
	ListStatusHistory(ctx context.Context, orgID, requestID string) ([]StatusHistory, error)

	CreateChangeRequest(ctx context.Context, orgID, requestID, userID, userName string, input CreateChangeRequestInput) (*ChangeRequest, error)
	ListChangeRequests(ctx context.Context, filter ListChangeRequestsFilter) ([]ChangeRequest, int64, error)
	WithdrawChangeRequest(ctx context.Context, orgID, requestID, crID string) error
	ReviewChangeRequest(ctx context.Context, crID, staffID, staffName string, input ReviewChangeRequestInput) (*ChangeRequest, error)

	CreateConsultation(ctx context.Context, orgID, userID, userName string, input CreateConsultationInput) (*Consultation, error)
	CreateConsultationDraft(ctx context.Context, orgID, userID, userName string, input SaveConsultationDraftInput) (*Consultation, error)
	UpdateConsultationDraft(ctx context.Context, orgID, id string, input SaveConsultationDraftInput) (*Consultation, error)
	SubmitConsultation(ctx context.Context, orgID, id, userID, userName string, input SaveConsultationDraftInput) (*Consultation, error)
	RequestConsultationClarification(ctx context.Context, id, staffID, staffName string, input RequestClarificationInput) (*Consultation, error)
	AnswerConsultationClarification(ctx context.Context, orgID, id, userID, userName string, input AnswerClarificationInput) (*Consultation, error)
	GetConsultation(ctx context.Context, orgID, id string) (*Consultation, error)
	ListConsultations(ctx context.Context, filter ListConsultationsFilter) ([]Consultation, int64, error)
	ScheduleConsultation(ctx context.Context, id, staffID, staffName string, input ScheduleConsultationInput) (*Consultation, error)
	SubmitConsultationBrief(ctx context.Context, id, staffID, staffName string, input SubmitBriefInput) (*Consultation, error)
	ReviseConsultationBrief(ctx context.Context, orgID, id, note string) (*Consultation, error)
	ApproveConsultationBrief(ctx context.Context, orgID, id, userID, userName string) (*ApproveBriefResult, error)
	CancelConsultation(ctx context.Context, orgID, id string) (*Consultation, error)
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

func publishConsultationUpdated(c *Consultation) {
	if c == nil || c.OrgID == "" {
		return
	}
	rounds := c.ClarificationRounds
	if rounds == nil {
		rounds = []ClarificationRound{}
	}
	roadmap := c.ProposedRoadmap
	if roadmap == nil {
		roadmap = []RoadmapItem{}
	}
	core.DefaultEventHub().PublishOrgAndStaff(c.OrgID, "consultation.updated", map[string]any{
		"consultation_id":      c.ID,
		"org_id":               c.OrgID,
		"status":               c.Status,
		"handled_by_name":      c.HandledByName,
		"clarification_rounds": rounds,
		"brief_title":          c.BriefTitle,
		"brief_summary":        c.BriefSummary,
		"open_decisions":       c.OpenDecisions,
		"acceptance_criteria":  c.AcceptanceCriteria,
		"preliminary_estimate": c.PreliminaryEstimate,
		"proposed_roadmap":     roadmap,
		"client_revision_note": c.ClientRevisionNote,
		"converted_request_id": c.ConvertedRequestID,
		"updated_at":           c.UpdatedAt,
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
		it.Status = ""
		it.StartDate = ""
		it.EndDate = ""
		it.SyncItemStatus()
		initialItems = append(initialItems, it)
	}

	uiStyleNote := strings.TrimSpace(input.UIStyleNote)
	if len(uiStyleNote) > 160 {
		uiStyleNote = uiStyleNote[:160]
	}

	sanitizedMedia, err := SanitizeReferenceMedia(input.ReferenceMedia)
	if err != nil {
		return nil, err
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
		ReferenceMedia:     sanitizedMedia,
		Status:             StatusInbox,
		Position:           float64(num * 1000),
		Origin:             OriginSelfService,
		Version:            1,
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


func (s *service) enrichReferenceMediaStatuses(ctx context.Context, orgID string, reqs ...*Request) {
	if s.repo == nil || s.repo.DB() == nil || len(reqs) == 0 {
		return
	}
	assetIDs := make([]string, 0)
	for _, r := range reqs {
		if r == nil {
			continue
		}
		for i := range r.ReferenceMedia {
			m := &r.ReferenceMedia[i]
			if strings.TrimSpace(m.ExternalURL) != "" {
				m.Status = core.AssetStatusActive
				continue
			}
			if id := strings.TrimSpace(m.AssetID); id != "" {
				assetIDs = append(assetIDs, id)
			}
		}
	}
	if len(assetIDs) == 0 {
		return
	}

	statuses, err := core.LookupAssetStatuses(ctx, s.repo.DB(), orgID, assetIDs)
	if err != nil {
		// Best-effort enrichment (e.g. isolated tests without core_assets table).
		return
	}

	now := time.Now().UTC()
	for _, r := range reqs {
		if r == nil {
			continue
		}
		for i := range r.ReferenceMedia {
			m := &r.ReferenceMedia[i]
			if strings.TrimSpace(m.ExternalURL) != "" {
				m.Status = core.AssetStatusActive
				continue
			}
			id := strings.TrimSpace(m.AssetID)
			if id == "" {
				m.Status = "deleted"
				continue
			}
			snap, exists := statuses[id]
			if !exists {
				m.Status = "deleted"
				continue
			}
			if !snap.ExpiresAt.IsZero() {
				m.ExpiresAt = snap.ExpiresAt.UTC().Format(time.RFC3339)
			}
			if !snap.DBPurgeAt.IsZero() {
				m.DBPurgeAt = snap.DBPurgeAt.UTC().Format(time.RFC3339)
			}
			if snap.Status == core.AssetStatusExpired || (!snap.ExpiresAt.IsZero() && !now.Before(snap.ExpiresAt)) {
				m.Status = core.AssetStatusExpired
				if snap.PurgedAt != nil && !snap.PurgedAt.IsZero() {
					m.PurgedAt = snap.PurgedAt.UTC().Format(time.RFC3339)
				}
			} else {
				m.Status = core.AssetStatusActive
			}
		}
	}
}

func (s *service) GetRequest(ctx context.Context, orgID, id string) (*Request, error) {
	req, err := s.repo.GetRequestByID(ctx, orgID, id)
	if err != nil {
		return nil, err
	}
	s.enrichReferenceMediaStatuses(ctx, orgID, req)
	return req, nil
}

func (s *service) ListRequests(ctx context.Context, filter ListRequestsFilter) ([]Request, int64, error) {
	items, total, err := s.repo.ListRequests(ctx, filter)
	if err != nil {
		return nil, 0, err
	}
	ptrs := make([]*Request, len(items))
	for i := range items {
		ptrs[i] = &items[i]
	}
	s.enrichReferenceMediaStatuses(ctx, filter.OrgID, ptrs...)
	return items, total, nil
}

func (s *service) UpdateRequest(ctx context.Context, orgID, id string, input UpdateRequestInput, isStaff bool) (*Request, error) {
	req, err := s.repo.GetRequestByID(ctx, orgID, id)
	if err != nil {
		return nil, err
	}

	if input.ExpectedVersion != nil && *input.ExpectedVersion != req.Version {
		return nil, ErrVersionConflict
	}

	if !isStaff {
		// Client can ONLY update directly when status is inbox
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
		if input.ReferenceMedia != nil {
			sanitizedMedia, err := SanitizeReferenceMedia(*input.ReferenceMedia)
			if err != nil {
				return nil, err
			}
			req.ReferenceMedia = sanitizedMedia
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
		if input.ReferenceMedia != nil {
			sanitizedMedia, err := SanitizeReferenceMedia(*input.ReferenceMedia)
			if err != nil {
				return nil, err
			}
			req.ReferenceMedia = sanitizedMedia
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
	req.Version++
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
		return fmt.Sprintf("%d-%d %s %d (%d hari)", start.Day(), end.Day(), idShortMonths[int(start.Month())-1], start.Year(), days)
	}
	return fmt.Sprintf("%s - %s (%d hari)", formatShortDateID(start), formatShortDateID(end), days)
}

func buildProjectContextSnippet(req *Request, itemDesc string) string {
	var parts []string
	if d := strings.TrimSpace(itemDesc); d != "" {
		parts = append(parts, "Deskripsi fitur: "+d)
	}
	if req != nil {
		if d := strings.TrimSpace(req.Description); d != "" {
			parts = append(parts, "Deskripsi project: "+d)
		}
		if ac := strings.TrimSpace(req.AcceptanceCriteria); ac != "" && ac != "-" && ac != strings.TrimSpace(req.Description) {
			parts = append(parts, "Kriteria penerimaan: "+ac)
		}
	}
	return strings.Join(parts, "\n")
}

func formatShippedOutcomeNote(completionNote, proofAssetName string) string {
	note := strings.TrimSpace(completionNote)
	proof := strings.TrimSpace(proofAssetName)
	if proof != "" {
		if note != "" {
			return note + " [Bukti: " + proof + "]"
		}
		return "[Bukti: " + proof + "]"
	}
	return note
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
		completedByID := ""
		completedByName := ""
		if item.Done || item.Status == ItemStatusDone {
			completedByID = strings.TrimSpace(item.CompletedByID)
			completedByName = strings.TrimSpace(item.CompletedByName)
		}
		normalizedItem := RoadmapItem{
			ID:              id,
			Title:           title,
			Description:     strings.TrimSpace(item.Description),
			Kind:            kind,
			Status:          strings.TrimSpace(item.Status),
			PriorityOrder:   len(normalized) + 1,
			Done:            item.Done,
			StartDate:       strings.TrimSpace(item.StartDate),
			EndDate:         strings.TrimSpace(item.EndDate),
			CompletionNote:  strings.TrimSpace(item.CompletionNote),
			CompletedAt:     strings.TrimSpace(item.CompletedAt),
			CompletedByID:   completedByID,
			CompletedByName: completedByName,
			ClientReadAt:    strings.TrimSpace(item.ClientReadAt),
			ProofAssetID:    strings.TrimSpace(item.ProofAssetID),
			ProofAssetName:  strings.TrimSpace(item.ProofAssetName),
			ProofExpiresAt:  strings.TrimSpace(item.ProofExpiresAt),
		}
		normalizedItem.SyncItemStatus()
		normalized = append(normalized, normalizedItem)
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
	req.Version++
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

	actor := core.ResolveStaffActor(ctx, staffID, staffName)
	featureTitles := make([]string, 0, len(req.RoadmapItems))
	for _, it := range req.RoadmapItems {
		if strings.TrimSpace(it.Title) != "" {
			featureTitles = append(featureTitles, it.Title)
		}
	}
	estSummary := fmt.Sprintf("Estimasi: %s (%d fitur: %s)", req.EstimatedDuration, len(featureTitles), strings.Join(featureTitles, ", "))
	if snippet := buildProjectContextSnippet(req, ""); snippet != "" {
		estSummary += "\n" + snippet
	}
	core.RecordStaffActivity(ctx, s.repo.DB(), core.RecordStaffActivityInput{
		ActorID:       actor.ID,
		ActorName:     actor.Name,
		ActorEmail:    actor.Email,
		ActorRole:     actor.Role,
		OrgID:         orgID,
		OrgName:       req.OrgName,
		Module:        core.ActivityModuleBacklog,
		Action:        core.ActionRequestEstimateConfirmed,
		ProjectRef:    req.ID,
		ProjectNumber: req.FormattedNumber,
		ProjectTitle:  req.Title,
		ItemKind:      req.Kind,
		Priority:      req.Priority,
		ContextText:   estSummary,
		OutcomeNote:   req.DeveloperNote,
	})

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


func areAllRoadmapItemsDone(items []RoadmapItem) bool {
	if len(items) == 0 {
		return false
	}
	for _, it := range items {
		if !it.Done && it.Status != ItemStatusDone {
			return false
		}
	}
	return true
}

func (s *service) persistRoadmapWithAutoCompletionTx(
	ctx context.Context,
	tx *gorm.DB,
	orgID string,
	req *Request,
	isStaff bool,
	staffActor core.StaffActor,
) error {
	if !isStaff {
		return s.repo.UpdateRequest(ctx, tx, req)
	}

	allDone := areAllRoadmapItemsDone(req.RoadmapItems)
	actorName := strings.TrimSpace(staffActor.Name)
	if actorName == "" {
		actorName = "Tim GiLabs"
	}

	if allDone && req.Status != StatusDone && req.Status != StatusCancelled {
		ownTx := tx == nil
		if ownTx {
			tx = s.repo.DB().Begin()
			defer func() {
				if r := recover(); r != nil {
					tx.Rollback()
				}
			}()
		}

		fromStatus := req.Status
		req.Status = StatusDone
		if req.DoneAt == nil {
			now := req.UpdatedAt
			req.DoneAt = &now
		}

		if err := s.repo.UpdateRequest(ctx, tx, req); err != nil {
			if ownTx {
				tx.Rollback()
			}
			return err
		}

		histID, _ := uuid.NewV7()
		if err := s.repo.CreateStatusHistory(ctx, tx, &StatusHistory{
			ID:         histID.String(),
			OrgID:      orgID,
			RequestID:  req.ID,
			FromStatus: fromStatus,
			ToStatus:   StatusDone,
			ActorID:    staffActor.ID,
			ActorName:  actorName,
			ActorType:  ActorTypeStaff,
			Notes:      "Seluruh fitur roadmap selesai",
			CreatedAt:  req.UpdatedAt,
		}); err != nil {
			if ownTx {
				tx.Rollback()
			}
			return err
		}
		if ownTx {
			return tx.Commit().Error
		}
		return nil
	}

	if !allDone && req.Status == StatusDone {
		ownTx := tx == nil
		if ownTx {
			tx = s.repo.DB().Begin()
			defer func() {
				if r := recover(); r != nil {
					tx.Rollback()
				}
			}()
		}

		org, err := s.orgs.LockOrgForUpdate(ctx, tx, orgID)
		if err != nil {
			if ownTx {
				tx.Rollback()
			}
			return fmt.Errorf("locking org for roadmap reopen: %w", err)
		}
		activeCount, err := s.repo.CountActiveRequests(ctx, tx, orgID)
		if err != nil {
			if ownTx {
				tx.Rollback()
			}
			return fmt.Errorf("counting active requests: %w", err)
		}

		fromStatus := req.Status
		if req.StartedAt != nil && activeCount < org.ActiveSlotLimit {
			req.Status = StatusActive
		} else if req.ConfirmedAt != nil || req.StartedAt != nil {
			req.Status = StatusPlanned
		} else {
			req.Status = StatusInbox
		}
		req.DoneAt = nil

		if err := s.repo.UpdateRequest(ctx, tx, req); err != nil {
			if ownTx {
				tx.Rollback()
			}
			return err
		}

		histID, _ := uuid.NewV7()
		if err := s.repo.CreateStatusHistory(ctx, tx, &StatusHistory{
			ID:         histID.String(),
			OrgID:      orgID,
			RequestID:  req.ID,
			FromStatus: fromStatus,
			ToStatus:   req.Status,
			ActorID:    staffActor.ID,
			ActorName:  actorName,
			ActorType:  ActorTypeStaff,
			Notes:      "Fitur dibuka kembali",
			CreatedAt:  req.UpdatedAt,
		}); err != nil {
			if ownTx {
				tx.Rollback()
			}
			return err
		}
		if ownTx {
			return tx.Commit().Error
		}
		return nil
	}

	return s.repo.UpdateRequest(ctx, tx, req)
}

func (s *service) persistRoadmapWithAutoCompletion(
	ctx context.Context,
	orgID string,
	req *Request,
	isStaff bool,
	staffActor core.StaffActor,
) error {
	return s.persistRoadmapWithAutoCompletionTx(ctx, nil, orgID, req, isStaff, staffActor)
}

func (s *service) UpdateRoadmap(ctx context.Context, orgID, id string, items []RoadmapItem, isStaff bool) (*Request, error) {
	tx := s.repo.DB().Begin()
	if tx.Error != nil {
		return nil, tx.Error
	}
	committed := false
	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
			panic(r)
		}
		if !committed {
			tx.Rollback()
		}
	}()

	req, err := s.repo.LockRequestForUpdate(ctx, tx, orgID, id)
	if err != nil {
		return nil, err
	}

	type roadmapActivityEvent struct {
		action string
		item   RoadmapItem
	}
	var activityEvents []roadmapActivityEvent
	staffActor := core.ResolveStaffActor(ctx, "", "")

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
			updated.Status = strings.TrimSpace(items[i].Status)
			updated.StartDate = strings.TrimSpace(items[i].StartDate)
			updated.EndDate = strings.TrimSpace(items[i].EndDate)
			if updated.Done {
				updated.Status = ItemStatusDone
			} else if updated.Status == ItemStatusDone {
				updated.Status = ""
			}
			updated.SyncItemStatus()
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
				if staffActor.ID != "" {
					updated.CompletedByID = staffActor.ID
					updated.CompletedByName = staffActor.Name
				}
				activityEvents = append(activityEvents, roadmapActivityEvent{
					action: core.ActionFeatureShipped,
					item:   updated,
				})
			} else if !updated.Done && existing.Done {
				updated.CompletedByID = ""
				updated.CompletedByName = ""
				activityEvents = append(activityEvents, roadmapActivityEvent{
					action: core.ActionFeatureReopened,
					item:   updated,
				})
			} else if !updated.Done && existing.Status != ItemStatusInProgress && updated.Status == ItemStatusInProgress {
				activityEvents = append(activityEvents, roadmapActivityEvent{
					action: core.ActionFeatureStarted,
					item:   updated,
				})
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
	req.Version++
	req.UpdatedAt = time.Now().UTC()
	if err := s.persistRoadmapWithAutoCompletionTx(ctx, tx, orgID, req, isStaff, staffActor); err != nil {
		return nil, err
	}
	if err := tx.Commit().Error; err != nil {
		return nil, err
	}
	committed = true

	req.AfterFind(nil)
	publishRequestUpdated(req)
	if isStaff && staffActor.ID != "" {
		for _, ev := range activityEvents {
			outcome := ""
			if ev.action == core.ActionFeatureShipped {
				outcome = formatShippedOutcomeNote(ev.item.CompletionNote, ev.item.ProofAssetName)
			}
			core.RecordStaffActivity(ctx, s.repo.DB(), core.RecordStaffActivityInput{
				ActorID:       staffActor.ID,
				ActorName:     staffActor.Name,
				ActorEmail:    staffActor.Email,
				ActorRole:     staffActor.Role,
				OrgID:         orgID,
				OrgName:       req.OrgName,
				Module:        core.ActivityModuleBacklog,
				Action:        ev.action,
				ProjectRef:    req.ID,
				ProjectNumber: req.FormattedNumber,
				ProjectTitle:  req.Title,
				ItemRef:       ev.item.ID,
				ItemTitle:     ev.item.Title,
				ItemKind:      ev.item.Kind,
				Priority:      req.Priority,
				ContextText:   buildProjectContextSnippet(req, ev.item.Description),
				OutcomeNote:   outcome,
			})
		}
	}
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
	newItem := RoadmapItem{
		ID:            itemID.String(),
		Title:         trimmed,
		Description:   strings.TrimSpace(input.Description),
		Kind:          kind,
		PriorityOrder: len(req.RoadmapItems) + 1,
		Done:          false,
		StartDate:     startStr,
		EndDate:       endStr,
	}
	newItem.SyncItemStatus()
	req.RoadmapItems = append(req.RoadmapItems, newItem)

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
	req.Version++
	req.UpdatedAt = time.Now().UTC()

	// Anti-slot-bypass guard: reactivating a done project MUST lock org row & respect ActiveSlotLimit.
	if req.Status == StatusDone {
		tx := s.repo.DB().Begin()
		defer func() {
			if r := recover(); r != nil {
				tx.Rollback()
			}
		}()

		org, err := s.orgs.LockOrgForUpdate(ctx, tx, orgID)
		if err != nil {
			tx.Rollback()
			return nil, fmt.Errorf("locking org for add roadmap item: %w", err)
		}
		activeCount, err := s.repo.CountActiveRequests(ctx, tx, orgID)
		if err != nil {
			tx.Rollback()
			return nil, fmt.Errorf("counting active requests: %w", err)
		}

		fromStatus := req.Status
		if req.StartedAt != nil && activeCount < org.ActiveSlotLimit {
			req.Status = StatusActive
		} else if req.ConfirmedAt != nil || req.StartedAt != nil {
			req.Status = StatusPlanned
		} else {
			req.Status = StatusInbox
		}
		req.DoneAt = nil

		if err := s.repo.UpdateRequest(ctx, tx, req); err != nil {
			tx.Rollback()
			return nil, err
		}

		histID, _ := uuid.NewV7()
		actorType := ActorTypeClient
		actorName := req.RequestedByName
		if isStaff {
			actorType = ActorTypeStaff
			actorName = "Tim GiLabs"
		}
		if err := s.repo.CreateStatusHistory(ctx, tx, &StatusHistory{
			ID:         histID.String(),
			OrgID:      orgID,
			RequestID:  req.ID,
			FromStatus: fromStatus,
			ToStatus:   req.Status,
			ActorID:    req.RequestedBy,
			ActorName:  actorName,
			ActorType:  actorType,
			Notes:      "Fitur baru ditambahkan: " + trimmed,
			CreatedAt:  req.UpdatedAt,
		}); err != nil {
			tx.Rollback()
			return nil, err
		}
		if err := tx.Commit().Error; err != nil {
			return nil, err
		}
	} else {
		if err := s.repo.UpdateRequest(ctx, nil, req); err != nil {
			return nil, err
		}
	}

	req.AfterFind(nil)
	publishRequestUpdated(req)
	if isStaff {
		if actor := core.ResolveStaffActor(ctx, "", ""); actor.ID != "" {
			core.RecordStaffActivity(ctx, s.repo.DB(), core.RecordStaffActivityInput{
				ActorID:       actor.ID,
				ActorName:     actor.Name,
				ActorEmail:    actor.Email,
				ActorRole:     actor.Role,
				OrgID:         orgID,
				OrgName:       req.OrgName,
				Module:        core.ActivityModuleBacklog,
				Action:        core.ActionFeatureAdded,
				ProjectRef:    req.ID,
				ProjectNumber: req.FormattedNumber,
				ProjectTitle:  req.Title,
				ItemRef:       newItem.ID,
				ItemTitle:     newItem.Title,
				ItemKind:      newItem.Kind,
				Priority:      req.Priority,
				ContextText:   buildProjectContextSnippet(req, newItem.Description),
			})
		}
	}
	return req, nil
}

func (s *service) UpdateRoadmapItem(ctx context.Context, orgID, requestID, itemID string, input UpdateRoadmapItemInput, isStaff bool) (*Request, error) {
	req, err := s.repo.GetRequestByID(ctx, orgID, requestID)
	if err != nil {
		return nil, err
	}
	if input.ExpectedVersion != nil && *input.ExpectedVersion != req.Version {
		return nil, ErrVersionConflict
	}
	if !isStaff && req.Status != StatusInbox {
		return nil, ErrChangeRequestRequired
	}

	targetIdx := -1
	for i := range req.RoadmapItems {
		if req.RoadmapItems[i].ID == itemID {
			targetIdx = i
			break
		}
	}
	if targetIdx == -1 {
		return nil, ErrRoadmapItemNotFound
	}

	oldItem := req.RoadmapItems[targetIdx]
	item := oldItem
	if !isStaff && (item.Done || item.Status == ItemStatusDone) {
		return nil, ErrCompletedItemImmutable
	}

	if input.Title != nil {
		trimmed := strings.TrimSpace(*input.Title)
		if len(trimmed) < 2 {
			return nil, ErrInvalidKind
		}
		item.Title = trimmed
	}
	if input.Description != nil {
		item.Description = strings.TrimSpace(*input.Description)
	}
	if input.Kind != nil && strings.TrimSpace(*input.Kind) != "" {
		if !IsValidKind(strings.TrimSpace(*input.Kind)) {
			return nil, ErrInvalidKind
		}
		item.Kind = strings.TrimSpace(*input.Kind)
	}
	staffActor := core.ResolveStaffActor(ctx, "", "")
	var itemAction string
	if isStaff && input.Status != nil {
		st := strings.TrimSpace(*input.Status)
		switch st {
		case ItemStatusQueued, ItemStatusScheduled, ItemStatusInProgress, ItemStatusDone:
			item.Status = st
			item.Done = st == ItemStatusDone
			if item.Done && item.CompletedAt == "" {
				item.CompletedAt = time.Now().UTC().Format(time.RFC3339)
			} else if !item.Done {
				item.CompletedAt = ""
			}
			if !oldItem.Done && item.Done {
				if staffActor.ID != "" {
					item.CompletedByID = staffActor.ID
					item.CompletedByName = staffActor.Name
				}
				itemAction = core.ActionFeatureShipped
			} else if oldItem.Done && !item.Done {
				item.CompletedByID = ""
				item.CompletedByName = ""
				itemAction = core.ActionFeatureReopened
			} else if !item.Done && oldItem.Status != ItemStatusInProgress && item.Status == ItemStatusInProgress {
				itemAction = core.ActionFeatureStarted
			}
		default:
			return nil, ErrInvalidTransition
		}
	}
	item.SyncItemStatus()
	req.RoadmapItems[targetIdx] = item
	req.SyncRoadmapJSON()
	req.Version++
	req.UpdatedAt = time.Now().UTC()

	if err := s.persistRoadmapWithAutoCompletion(ctx, orgID, req, isStaff && input.Status != nil, staffActor); err != nil {
		return nil, err
	}
	req.AfterFind(nil)
	publishRequestUpdated(req)
	if isStaff && itemAction != "" && staffActor.ID != "" {
		outcome := ""
		if itemAction == core.ActionFeatureShipped {
			outcome = formatShippedOutcomeNote(item.CompletionNote, item.ProofAssetName)
		}
		core.RecordStaffActivity(ctx, s.repo.DB(), core.RecordStaffActivityInput{
			ActorID:       staffActor.ID,
			ActorName:     staffActor.Name,
			ActorEmail:    staffActor.Email,
			ActorRole:     staffActor.Role,
			OrgID:         orgID,
			OrgName:       req.OrgName,
			Module:        core.ActivityModuleBacklog,
			Action:        itemAction,
			ProjectRef:    req.ID,
			ProjectNumber: req.FormattedNumber,
			ProjectTitle:  req.Title,
			ItemRef:       item.ID,
			ItemTitle:     item.Title,
			ItemKind:      item.Kind,
			Priority:      req.Priority,
			ContextText:   buildProjectContextSnippet(req, item.Description),
			OutcomeNote:   outcome,
		})
	}
	return req, nil
}

func (s *service) DeleteRoadmapItem(ctx context.Context, orgID, requestID, itemID string) (*Request, error) {
	req, err := s.repo.GetRequestByID(ctx, orgID, requestID)
	if err != nil {
		return nil, err
	}
	if req.Status != StatusInbox {
		return nil, ErrChangeRequestRequired
	}

	found := false
	nextItems := make([]RoadmapItem, 0, len(req.RoadmapItems))
	for _, item := range req.RoadmapItems {
		if item.ID == itemID {
			if item.Done || item.Status == ItemStatusDone {
				return nil, ErrCompletedItemImmutable
			}
			found = true
			continue
		}
		item.PriorityOrder = len(nextItems) + 1
		nextItems = append(nextItems, item)
	}
	if !found {
		return nil, ErrRoadmapItemNotFound
	}

	req.RoadmapItems = nextItems
	req.SyncRoadmapJSON()
	req.Version++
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
	req.Version++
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
		req.Version++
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
		req.Version++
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

	req.AfterFind(nil)
	publishRequestUpdated(req)

	transitionPreview := fmt.Sprintf("Status berubah dari %s ke %s", core.HumanizeRequestStatus(fromStatus), core.HumanizeRequestStatus(toStatus))
	if strings.TrimSpace(input.Notes) != "" {
		transitionPreview = transitionPreview + " - " + strings.TrimSpace(input.Notes)
	}
	if actorType == ActorTypeStaff {
		actionCode := core.ActionRequestStatusChanged
		switch toStatus {
		case StatusPlanned:
			actionCode = core.ActionRequestAcceptedPlanned
		case StatusActive:
			actionCode = core.ActionRequestStartedActive
		case StatusInReview:
			actionCode = core.ActionRequestSubmittedReview
		}
		outcome := fmt.Sprintf("%s -> %s", fromStatus, toStatus)
		if trimmedNote := strings.TrimSpace(input.Notes); trimmedNote != "" {
			outcome += " | " + trimmedNote
		}
		actor := core.ResolveStaffActor(ctx, actorID, actorName)
		core.RecordStaffActivity(ctx, s.repo.DB(), core.RecordStaffActivityInput{
			ActorID:       actor.ID,
			ActorName:     actor.Name,
			ActorEmail:    actor.Email,
			ActorRole:     actor.Role,
			OrgID:         orgID,
			OrgName:       req.OrgName,
			Module:        core.ActivityModuleBacklog,
			Action:        actionCode,
			ProjectRef:    req.ID,
			ProjectNumber: req.FormattedNumber,
			ProjectTitle:  req.Title,
			ItemKind:      req.Kind,
			Priority:      req.Priority,
			ContextText:   buildProjectContextSnippet(req, ""),
			OutcomeNote:   outcome,
		})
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

// --- Change Requests (Wajib setelah keluar dari inbox) ---

func (s *service) CreateChangeRequest(ctx context.Context, orgID, requestID, userID, userName string, input CreateChangeRequestInput) (*ChangeRequest, error) {
	req, err := s.repo.GetRequestByID(ctx, orgID, requestID)
	if err != nil {
		return nil, err
	}

	if req.Status == StatusDone || req.Status == StatusCancelled {
		return nil, ErrCompletedItemImmutable
	}
	if req.Status == StatusInbox {
		return nil, ErrInvalidChangeRequest
	}

	reason := strings.TrimSpace(input.Reason)
	if len(reason) < 5 {
		return nil, ErrInvalidChangeRequest
	}

	targetType := strings.TrimSpace(input.TargetType)
	action := strings.TrimSpace(input.Action)
	targetItemID := strings.TrimSpace(input.TargetItemID)
	proposedTitle := strings.TrimSpace(input.ProposedTitle)
	proposedDesc := strings.TrimSpace(input.ProposedDescription)
	proposedKind := strings.TrimSpace(input.ProposedKind)

	var targetTitleSnapshot string
	var currentDescSnapshot string

	switch targetType {
	case ChangeTargetProject:
		targetItemID = ""
		targetTitleSnapshot = req.Title
		currentDescSnapshot = req.Description
		switch action {
		case ChangeActionEdit:
			if len(proposedTitle) < 3 && len(proposedDesc) < 10 {
				return nil, ErrInvalidChangeRequest
			}
			if proposedTitle == "" {
				proposedTitle = req.Title
			}
			if proposedDesc == "" {
				proposedDesc = req.Description
			}
		case ChangeActionCancel:
			proposedTitle = ""
			proposedDesc = ""
		default:
			return nil, ErrInvalidChangeRequest
		}
	case ChangeTargetFeature:
		if targetItemID == "" {
			return nil, ErrRoadmapItemNotFound
		}
		var matched *RoadmapItem
		for i := range req.RoadmapItems {
			if req.RoadmapItems[i].ID == targetItemID {
				matched = &req.RoadmapItems[i]
				break
			}
		}
		if matched == nil {
			return nil, ErrRoadmapItemNotFound
		}
		if matched.Done || matched.Status == ItemStatusDone {
			return nil, ErrCompletedItemImmutable
		}
		targetTitleSnapshot = matched.Title
		currentDescSnapshot = matched.Description
		switch action {
		case ChangeActionEdit:
			if len(proposedTitle) < 2 && proposedDesc == "" && proposedKind == "" {
				return nil, ErrInvalidChangeRequest
			}
			if proposedTitle == "" {
				proposedTitle = matched.Title
			}
			if proposedDesc == "" {
				proposedDesc = matched.Description
			}
			if proposedKind != "" && !IsValidKind(proposedKind) {
				return nil, ErrInvalidKind
			}
		case ChangeActionRemove:
			proposedTitle = ""
			proposedDesc = ""
		default:
			return nil, ErrInvalidChangeRequest
		}
	default:
		return nil, ErrInvalidChangeRequest
	}

	crID, err := uuid.NewV7()
	if err != nil {
		return nil, fmt.Errorf("generating change request uuid: %w", err)
	}
	cr := &ChangeRequest{
		ID:                         crID.String(),
		OrgID:                      orgID,
		RequestID:                  req.ID,
		TargetType:                 targetType,
		TargetItemID:               targetItemID,
		TargetTitleSnapshot:        targetTitleSnapshot,
		CurrentDescriptionSnapshot: currentDescSnapshot,
		Action:                     action,
		ProposedTitle:              proposedTitle,
		ProposedDescription:        proposedDesc,
		ProposedKind:               proposedKind,
		Reason:                     reason,
		Status:                     ChangeStatusPending,
		RequestedBy:                userID,
		RequestedByName:            userName,
		CreatedAt:                  time.Now().UTC(),
	}

	if err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		lockedReq, err := s.repo.LockRequestForUpdate(ctx, tx, orgID, requestID)
		if err != nil {
			return err
		}
		cr.RequestID = lockedReq.ID
		existingPending, err := s.repo.FindPendingChangeRequest(ctx, tx, orgID, requestID, targetType, targetItemID)
		if err != nil {
			return err
		}
		if existingPending != nil {
			return ErrDuplicatePendingChange
		}
		if err := s.repo.CreateChangeRequest(ctx, tx, cr); err != nil {
			return fmt.Errorf("saving change request: %w", err)
		}
		return nil
	}); err != nil {
		return nil, err
	}
	cr.OrgName = req.OrgName
	cr.RequestTitle = req.Title

	publishRequestUpdated(req)
	core.EmitNotificationToStaff(ctx, s.repo.DB(), orgID, userID, false, core.EmitNotificationInput{
		OrgID:       orgID,
		Category:    core.NotifCategoryRequest,
		GroupKey:    "request:" + req.ID,
		Title:       fmt.Sprintf("Usulan perubahan #%d: %s", req.RequestNumber, targetTitleSnapshot),
		BodyPreview: reason,
		TargetURL:   "/workspace?request=" + req.ID + "&org=" + orgID,
		ActorName:   userName,
	})
	return cr, nil
}

func (s *service) ListChangeRequests(ctx context.Context, filter ListChangeRequestsFilter) ([]ChangeRequest, int64, error) {
	return s.repo.ListChangeRequests(ctx, filter)
}

func (s *service) WithdrawChangeRequest(ctx context.Context, orgID, requestID, crID string) error {
	return s.repo.DeletePendingChangeRequest(ctx, orgID, requestID, crID)
}

func (s *service) ReviewChangeRequest(ctx context.Context, crID, staffID, staffName string, input ReviewChangeRequestInput) (*ChangeRequest, error) {
	decision := strings.TrimSpace(input.Decision)
	if decision != ChangeStatusApproved && decision != ChangeStatusRejected {
		return nil, ErrInvalidChangeRequest
	}

	now := time.Now().UTC()
	tx := s.repo.DB().Begin()
	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
		}
	}()

	cr, err := s.repo.LockChangeRequestForUpdate(ctx, tx, "", crID)
	if err != nil {
		tx.Rollback()
		return nil, err
	}
	if cr.Status != ChangeStatusPending {
		tx.Rollback()
		return nil, ErrInvalidChangeRequest
	}

	req, err := s.repo.LockRequestForUpdate(ctx, tx, cr.OrgID, cr.RequestID)
	if err != nil {
		tx.Rollback()
		return nil, err
	}

	if decision == ChangeStatusApproved {
		if req.Status == StatusDone || req.Status == StatusCancelled {
			tx.Rollback()
			return nil, ErrCompletedItemImmutable
		}

		switch cr.TargetType {
		case ChangeTargetProject:
			if cr.Action == ChangeActionEdit {
				if cr.ProposedTitle != "" {
					req.Title = cr.ProposedTitle
				}
				if cr.ProposedDescription != "" {
					req.Description = cr.ProposedDescription
				}
				req.Version++
				req.UpdatedAt = now
				if err := s.repo.UpdateRequest(ctx, tx, req); err != nil {
					tx.Rollback()
					return nil, err
				}
			} else if cr.Action == ChangeActionCancel {
				from := req.Status
				req.Status = StatusCancelled
				req.Version++
				req.UpdatedAt = now
				if err := s.repo.UpdateRequest(ctx, tx, req); err != nil {
					tx.Rollback()
					return nil, err
				}
				histID, _ := uuid.NewV7()
				if err := s.repo.CreateStatusHistory(ctx, tx, &StatusHistory{
					ID:         histID.String(),
					OrgID:      req.OrgID,
					RequestID:  req.ID,
					FromStatus: from,
					ToStatus:   StatusCancelled,
					ActorID:    staffID,
					ActorName:  staffName,
					ActorType:  ActorTypeStaff,
					Notes:      "Pembatalan disetujui: " + cr.Reason,
					CreatedAt:  now,
				}); err != nil {
					tx.Rollback()
					return nil, err
				}
			}
		case ChangeTargetFeature:
			idx := -1
			for i := range req.RoadmapItems {
				if req.RoadmapItems[i].ID == cr.TargetItemID {
					idx = i
					break
				}
			}
			if idx == -1 {
				tx.Rollback()
				return nil, ErrRoadmapItemNotFound
			}
			if req.RoadmapItems[idx].Done || req.RoadmapItems[idx].Status == ItemStatusDone {
				tx.Rollback()
				return nil, ErrCompletedItemImmutable
			}
			if cr.Action == ChangeActionEdit {
				if cr.ProposedTitle != "" {
					req.RoadmapItems[idx].Title = cr.ProposedTitle
				}
				if cr.ProposedDescription != "" {
					req.RoadmapItems[idx].Description = cr.ProposedDescription
				}
				if cr.ProposedKind != "" && IsValidKind(cr.ProposedKind) {
					req.RoadmapItems[idx].Kind = cr.ProposedKind
				}
			} else if cr.Action == ChangeActionRemove {
				nextItems := make([]RoadmapItem, 0, len(req.RoadmapItems)-1)
				for i, it := range req.RoadmapItems {
					if i == idx {
						continue
					}
					it.PriorityOrder = len(nextItems) + 1
					nextItems = append(nextItems, it)
				}
				req.RoadmapItems = nextItems
			}
			req.SyncRoadmapJSON()
			req.Version++
			req.UpdatedAt = now
			if err := s.repo.UpdateRequest(ctx, tx, req); err != nil {
				tx.Rollback()
				return nil, err
			}
		}
	}

	cr.Status = decision
	cr.ReviewedBy = staffID
	cr.ReviewedByName = staffName
	cr.ReviewNote = strings.TrimSpace(input.ReviewNote)
	cr.ReviewedAt = &now
	if err := s.repo.UpdateChangeRequest(ctx, tx, cr); err != nil {
		tx.Rollback()
		return nil, err
	}

	if err := tx.Commit().Error; err != nil {
		return nil, fmt.Errorf("committing change request review: %w", err)
	}

	cr.RequestTitle = req.Title
	cr.OrgName = req.OrgName
	req.AfterFind(nil)
	publishRequestUpdated(req)

	statusWord := "disetujui"
	crAction := core.ActionChangeRequestApproved
	if decision == ChangeStatusRejected {
		statusWord = "ditolak"
		crAction = core.ActionChangeRequestRejected
	}
	actor := core.ResolveStaffActor(ctx, staffID, staffName)
	core.RecordStaffActivity(ctx, s.repo.DB(), core.RecordStaffActivityInput{
		ActorID:       actor.ID,
		ActorName:     actor.Name,
		ActorEmail:    actor.Email,
		ActorRole:     actor.Role,
		OrgID:         req.OrgID,
		OrgName:       req.OrgName,
		Module:        core.ActivityModuleBacklog,
		Action:        crAction,
		ProjectRef:    req.ID,
		ProjectNumber: req.FormattedNumber,
		ProjectTitle:  req.Title,
		ItemRef:       cr.TargetItemID,
		ItemTitle:     cr.TargetTitleSnapshot,
		ItemKind:      cr.Action,
		Priority:      req.Priority,
		ContextText:   cr.Reason,
		OutcomeNote:   cr.ReviewNote,
	})
	core.EmitNotificationToOrgMembers(ctx, s.repo.DB(), req.OrgID, staffID, core.EmitNotificationInput{
		OrgID:       req.OrgID,
		Category:    core.NotifCategoryRequest,
		GroupKey:    "request:" + req.ID,
		Title:       fmt.Sprintf("Usulan perubahan %s: %s", statusWord, cr.TargetTitleSnapshot),
		BodyPreview: cr.ReviewNote,
		TargetURL:   "/workspace?request=" + req.ID,
		ActorName:   staffName,
	})
	return cr, nil
}

// --- Consultations (Jalur "Ceritakan masalahnya" tanpa batas kuota) ---

func discoveryStr(m map[string]any, key string) string {
	if m == nil {
		return ""
	}
	v, ok := m[key]
	if !ok || v == nil {
		return ""
	}
	if s, ok := v.(string); ok {
		return strings.TrimSpace(s)
	}
	return ""
}

func discoveryBool(m map[string]any, key string) bool {
	if m == nil {
		return false
	}
	v, ok := m[key]
	if !ok || v == nil {
		return false
	}
	b, ok := v.(bool)
	return ok && b
}

func discoveryStrSlice(m map[string]any, key string) []string {
	if m == nil {
		return nil
	}
	v, ok := m[key]
	if !ok || v == nil {
		return nil
	}
	switch arr := v.(type) {
	case []string:
		var out []string
		for _, item := range arr {
			if t := strings.TrimSpace(item); t != "" {
				out = append(out, t)
			}
		}
		return out
	case []any:
		var out []string
		for _, item := range arr {
			if s, ok := item.(string); ok {
				if t := strings.TrimSpace(s); t != "" {
					out = append(out, t)
				}
			}
		}
		return out
	default:
		return nil
	}
}

func discoveryInt64(m map[string]any, key string) int64 {
	if m == nil {
		return 0
	}
	v, ok := m[key]
	if !ok || v == nil {
		return 0
	}
	switch n := v.(type) {
	case int64:
		return n
	case int:
		return int64(n)
	case float64:
		return int64(n)
	case json.Number:
		if parsed, err := n.Int64(); err == nil {
			return parsed
		}
	}
	return 0
}

func formatDiscoveryBytes(size int64) string {
	if size <= 0 {
		return ""
	}
	if size < 1024 {
		return fmt.Sprintf("%d B", size)
	}
	kb := float64(size) / 1024
	if kb < 1024 {
		return fmt.Sprintf("%.0f KB", kb)
	}
	return fmt.Sprintf("%.1f MB", kb/1024)
}

func extractDiscoveryReferenceMedia(answers map[string]any) ([]ReferenceMediaItem, []string, []string) {
	if answers == nil {
		return nil, nil, nil
	}

	media := []ReferenceMediaItem{}
	textLines := []string{}
	assetIDs := []string{}
	seenIDs := make(map[string]bool)

	collectSlice := func(groupLabel string, raw any) {
		items, ok := raw.([]any)
		if !ok {
			if typed, okTyped := raw.([]map[string]any); okTyped {
				for _, m := range typed {
					items = append(items, m)
				}
			} else {
				return
			}
		}
		for _, entry := range items {
			m, ok := entry.(map[string]any)
			if !ok || m == nil {
				continue
			}
			assetID := discoveryStr(m, "asset_id")
			originalName := discoveryStr(m, "original_name")
			if assetID == "" && originalName == "" {
				continue
			}
			if assetID != "" {
				if seenIDs[assetID] {
					continue
				}
				seenIDs[assetID] = true
				assetIDs = append(assetIDs, assetID)
			}

			mimeType := discoveryStr(m, "mime_type")
			sizeBytes := discoveryInt64(m, "size_bytes")
			expiresAt := discoveryStr(m, "expires_at")
			dbPurgeAt := discoveryStr(m, "db_purge_at")
			createdAt := discoveryStr(m, "created_at")
			if createdAt == "" {
				createdAt = discoveryStr(m, "uploaded_at")
			}

			media = append(media, ReferenceMediaItem{
				AssetID:      assetID,
				OriginalName: originalName,
				MimeType:     mimeType,
				SizeBytes:    sizeBytes,
				GroupLabel:   groupLabel,
				ExpiresAt:    expiresAt,
				DBPurgeAt:    dbPurgeAt,
				CreatedAt:    createdAt,
			})

			nameDisplay := originalName
			if nameDisplay == "" {
				nameDisplay = assetID
			}
			var metaParts []string
			if mimeType != "" {
				metaParts = append(metaParts, mimeType)
			}
			if sz := formatDiscoveryBytes(sizeBytes); sz != "" {
				metaParts = append(metaParts, sz)
			}
			if assetID != "" {
				metaParts = append(metaParts, "id: "+assetID)
			}
			line := fmt.Sprintf("- [%s] %s", groupLabel, nameDisplay)
			if len(metaParts) > 0 {
				line += " (" + strings.Join(metaParts, " · ") + ")"
			}
			textLines = append(textLines, line)
		}
	}

	topGroups := []struct {
		key   string
		label string
	}{
		{key: "sample_data_files", label: "Contoh data"},
		{key: "brand_assets_files", label: "Logo & panduan merek"},
		{key: "sop_documents", label: "Dokumen SOP & laporan"},
		{key: "process_screenshots_files", label: "Tangkapan layar proses"},
	}
	for _, g := range topGroups {
		if raw, exists := answers[g.key]; exists {
			collectSlice(g.label, raw)
		}
	}

	if procRaw, exists := answers["process_details"]; exists {
		if procMap, ok := procRaw.(map[string]any); ok {
			for procName, blockRaw := range procMap {
				if blockMap, ok := blockRaw.(map[string]any); ok {
					if filesRaw, hasFiles := blockMap["sample_files"]; hasFiles {
						collectSlice(fmt.Sprintf("Contoh proses: %s", procName), filesRaw)
					}
				}
			}
		}
	}

	return media, textLines, assetIDs
}

func mergeDiscoveryAnswers(base, patch map[string]any) map[string]any {
	out := make(map[string]any, len(base)+len(patch))
	for k, v := range base {
		out[k] = v
	}
	for k, v := range patch {
		out[k] = v
	}
	return out
}

func validateDiscoveryAnswersRequired(m map[string]any) error {
	if discoveryStr(m, "business_name") == "" ||
		discoveryStr(m, "industry") == "" ||
		discoveryStr(m, "contact_name_role") == "" ||
		len(discoveryStr(m, "main_problem")) < 5 ||
		len(discoveryStrSlice(m, "expected_outcomes")) == 0 {
		return ErrConsultationInvalidState
	}
	procs := discoveryStrSlice(m, "selected_processes")
	if len(procs) > 5 {
		return ErrConsultationInvalidState
	}
	if !discoveryBool(m, "consent_brief_usage") || !discoveryBool(m, "consent_no_secrets") {
		return ErrConsultationInvalidState
	}
	return nil
}

func deriveDiscoverySummaries(m map[string]any) (problem, outcome, deadline string) {
	problem = discoveryStr(m, "main_problem")
	if problem == "" {
		if biz := discoveryStr(m, "business_name"); biz != "" {
			problem = "Konsultasi proyek untuk " + biz
		}
	}

	outcomes := discoveryStrSlice(m, "expected_outcomes")
	metric := discoveryStr(m, "success_metric")
	switch {
	case len(outcomes) > 0 && metric != "":
		outcome = strings.Join(outcomes, ", ") + " - " + metric
	case len(outcomes) > 0:
		outcome = strings.Join(outcomes, ", ")
	default:
		outcome = metric
	}

	timeline := discoveryStr(m, "target_timeline")
	fixedDate := discoveryStr(m, "fixed_date_event")
	switch {
	case timeline != "" && fixedDate != "":
		deadline = timeline + " (" + fixedDate + ")"
	case timeline != "":
		deadline = timeline
	default:
		deadline = fixedDate
	}
	return problem, outcome, deadline
}

func (s *service) notifySubmittedConsultation(ctx context.Context, c *Consultation, userID, userName string) {
	businessLabel := discoveryStr(c.DiscoveryAnswers, "business_name")
	if businessLabel == "" {
		businessLabel = c.OrgName
	}
	preview := c.BusinessProblem
	if businessLabel != "" && preview != "" {
		preview = businessLabel + " - " + preview
	}

	publishConsultationUpdated(c)
	core.EmitNotificationToStaff(ctx, s.repo.DB(), c.OrgID, userID, false, core.EmitNotificationInput{
		OrgID:       c.OrgID,
		Category:    core.NotifCategoryRequest,
		GroupKey:    "consultation:" + c.ID,
		Title:       fmt.Sprintf("Konsultasi baru %s", c.FormattedNumber),
		BodyPreview: preview,
		TargetURL:   "/consultations/" + c.ID,
		ActorName:   userName,
	})

	if s.notifier != nil {
		if clientEmail, err := s.repo.FindUserEmailByID(ctx, userID); err == nil && strings.TrimSpace(clientEmail) != "" {
			s.notifier.SendConsultationSubmitted(ctx, clientEmail, userName, c.OrgName, c.FormattedNumber, businessLabel, c.ID)
		}
	}
}

func (s *service) CreateConsultationDraft(ctx context.Context, orgID, userID, userName string, input SaveConsultationDraftInput) (*Consultation, error) {
	cID, err := uuid.NewV7()
	if err != nil {
		return nil, err
	}

	tx := s.repo.DB().Begin()
	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
		}
	}()

	num, err := s.numbering.Next(ctx, tx, "consultation", orgID)
	if err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("generating consultation sequence: %w", err)
	}

	schemaVer := strings.TrimSpace(input.FormSchemaVersion)
	if schemaVer == "" {
		schemaVer = "v1"
	}
	step := strings.TrimSpace(input.CurrentStep)
	if step == "" {
		step = "A"
	}
	answers := input.DiscoveryAnswers
	if answers == nil {
		answers = map[string]any{}
	}
	problem, outcome, deadline := deriveDiscoverySummaries(answers)
	now := time.Now().UTC()

	c := &Consultation{
		ID:                  cID.String(),
		OrgID:               orgID,
		ConsultationNumber:  num,
		FormSchemaVersion:   schemaVer,
		CurrentStep:         step,
		DiscoveryAnswers:    answers,
		ClarificationRounds: []ClarificationRound{},
		BusinessProblem:     problem,
		DesiredOutcome:      outcome,
		TargetDeadline:      deadline,
		PreferredMode:       ConsultationModeWritten,
		ProposedRoadmap:     []RoadmapItem{},
		Status:              ConsultationStatusDraft,
		RequestedBy:         userID,
		RequestedByName:     userName,
		CreatedAt:           now,
		UpdatedAt:           now,
	}
	c.SyncProposedRoadmapJSON()

	if err := s.repo.CreateConsultation(ctx, tx, c); err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("creating consultation draft: %w", err)
	}
	if err := tx.Commit().Error; err != nil {
		return nil, fmt.Errorf("committing consultation draft: %w", err)
	}
	c.AfterFind(nil)
	return c, nil
}

func (s *service) UpdateConsultationDraft(ctx context.Context, orgID, id string, input SaveConsultationDraftInput) (*Consultation, error) {
	c, err := s.repo.GetConsultationByID(ctx, orgID, id)
	if err != nil {
		return nil, err
	}
	if c.Status != ConsultationStatusDraft {
		return nil, ErrConsultationInvalidState
	}

	if v := strings.TrimSpace(input.FormSchemaVersion); v != "" {
		c.FormSchemaVersion = v
	}
	if step := strings.TrimSpace(input.CurrentStep); step != "" {
		c.CurrentStep = step
	}
	if input.DiscoveryAnswers != nil {
		c.DiscoveryAnswers = mergeDiscoveryAnswers(c.DiscoveryAnswers, input.DiscoveryAnswers)
	}
	problem, outcome, deadline := deriveDiscoverySummaries(c.DiscoveryAnswers)
	c.BusinessProblem = problem
	c.DesiredOutcome = outcome
	c.TargetDeadline = deadline
	c.UpdatedAt = time.Now().UTC()
	c.SyncProposedRoadmapJSON()

	if err := s.repo.UpdateConsultation(ctx, nil, c); err != nil {
		return nil, err
	}
	c.AfterFind(nil)
	return c, nil
}

func (s *service) SubmitConsultation(ctx context.Context, orgID, id, userID, userName string, input SaveConsultationDraftInput) (*Consultation, error) {
	existing, err := s.repo.GetConsultationByID(ctx, orgID, id)
	if err != nil {
		return nil, err
	}
	if existing.Status != ConsultationStatusDraft {
		return nil, ErrConsultationInvalidState
	}

	if input.DiscoveryAnswers != nil {
		existing.DiscoveryAnswers = mergeDiscoveryAnswers(existing.DiscoveryAnswers, input.DiscoveryAnswers)
	}
	if v := strings.TrimSpace(input.FormSchemaVersion); v != "" {
		existing.FormSchemaVersion = v
	}
	if err := validateDiscoveryAnswersRequired(existing.DiscoveryAnswers); err != nil {
		return nil, err
	}

	tx := s.repo.DB().Begin()
	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
		}
	}()

	org, err := s.orgs.LockOrgForUpdate(ctx, tx, orgID)
	if err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("locking org for consultation submit: %w", err)
	}

	problem, outcome, deadline := deriveDiscoverySummaries(existing.DiscoveryAnswers)
	now := time.Now().UTC()
	existing.BusinessProblem = problem
	existing.DesiredOutcome = outcome
	existing.TargetDeadline = deadline
	existing.PreferredMode = ConsultationModeWritten
	existing.CurrentStep = "L"
	existing.Status = ConsultationStatusSubmitted
	existing.SubmittedAt = &now
	existing.UpdatedAt = now
	existing.SyncProposedRoadmapJSON()

	if err := s.repo.UpdateConsultation(ctx, tx, existing); err != nil {
		tx.Rollback()
		return nil, err
	}
	if err := tx.Commit().Error; err != nil {
		return nil, fmt.Errorf("committing consultation submit: %w", err)
	}

	existing.AfterFind(nil)
	existing.OrgName = org.Name
	s.notifySubmittedConsultation(ctx, existing, userID, userName)
	return existing, nil
}

func (s *service) CreateConsultation(ctx context.Context, orgID, userID, userName string, input CreateConsultationInput) (*Consultation, error) {
	if input.SaveAsDraft {
		return s.CreateConsultationDraft(ctx, orgID, userID, userName, SaveConsultationDraftInput{
			FormSchemaVersion: input.FormSchemaVersion,
			CurrentStep:       input.CurrentStep,
			DiscoveryAnswers:  input.DiscoveryAnswers,
		})
	}

	hasStructured := len(input.DiscoveryAnswers) > 0
	var problem, outcome, deadline string
	status := ConsultationStatusRequested
	if hasStructured {
		if err := validateDiscoveryAnswersRequired(input.DiscoveryAnswers); err != nil {
			return nil, err
		}
		problem, outcome, deadline = deriveDiscoverySummaries(input.DiscoveryAnswers)
		status = ConsultationStatusSubmitted
	} else {
		problem = strings.TrimSpace(input.BusinessProblem)
		outcome = strings.TrimSpace(input.DesiredOutcome)
		deadline = strings.TrimSpace(input.TargetDeadline)
		if len(problem) < 10 || len(outcome) < 5 {
			return nil, ErrConsultationInvalidState
		}
	}

	mode := strings.TrimSpace(input.PreferredMode)
	if mode == "" {
		mode = ConsultationModeWritten
	}
	if mode != ConsultationModeCall && mode != ConsultationModeWritten {
		return nil, ErrConsultationInvalidState
	}

	tx := s.repo.DB().Begin()
	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
		}
	}()

	org, err := s.orgs.LockOrgForUpdate(ctx, tx, orgID)
	if err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("locking org for consultation: %w", err)
	}

	cID, err := uuid.NewV7()
	if err != nil {
		tx.Rollback()
		return nil, err
	}
	num, err := s.numbering.Next(ctx, tx, "consultation", orgID)
	if err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("generating consultation sequence: %w", err)
	}

	schemaVer := strings.TrimSpace(input.FormSchemaVersion)
	if schemaVer == "" {
		schemaVer = "v1"
	}
	step := strings.TrimSpace(input.CurrentStep)
	if step == "" {
		step = "A"
	}
	if hasStructured {
		step = "L"
	}

	now := time.Now().UTC()
	var submittedAt *time.Time
	if hasStructured {
		submittedAt = &now
	}
	answers := input.DiscoveryAnswers
	if answers == nil {
		answers = map[string]any{}
	}

	c := &Consultation{
		ID:                  cID.String(),
		OrgID:               orgID,
		ConsultationNumber:  num,
		FormSchemaVersion:   schemaVer,
		CurrentStep:         step,
		DiscoveryAnswers:    answers,
		ClarificationRounds: []ClarificationRound{},
		BusinessProblem:     problem,
		DesiredOutcome:      outcome,
		TargetDeadline:      deadline,
		PreferredMode:       mode,
		PreferredTimeNote:   strings.TrimSpace(input.PreferredTimeNote),
		ProposedRoadmap:     []RoadmapItem{},
		Status:              status,
		RequestedBy:         userID,
		RequestedByName:     userName,
		SubmittedAt:         submittedAt,
		CreatedAt:           now,
		UpdatedAt:           now,
	}
	c.SyncProposedRoadmapJSON()

	if err := s.repo.CreateConsultation(ctx, tx, c); err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("creating consultation: %w", err)
	}
	if err := tx.Commit().Error; err != nil {
		return nil, fmt.Errorf("committing consultation: %w", err)
	}

	c.AfterFind(nil)
	c.OrgName = org.Name
	s.notifySubmittedConsultation(ctx, c, userID, userName)
	return c, nil
}

func (s *service) RequestConsultationClarification(ctx context.Context, id, staffID, staffName string, input RequestClarificationInput) (*Consultation, error) {
	c, err := s.repo.GetConsultationByID(ctx, "", id)
	if err != nil {
		return nil, err
	}
	if c.Status != ConsultationStatusSubmitted &&
		c.Status != ConsultationStatusRequested &&
		c.Status != ConsultationStatusScheduled &&
		c.Status != ConsultationStatusNeedsClarification {
		return nil, ErrConsultationInvalidState
	}
	if len(c.ClarificationRounds) >= 2 {
		return nil, ErrConsultationMaxClarifications
	}
	if len(input.Questions) == 0 || len(input.Questions) > 5 {
		return nil, ErrConsultationInvalidState
	}

	now := time.Now().UTC()
	questions := make([]ClarificationQuestion, 0, len(input.Questions))
	for _, q := range input.Questions {
		qt := strings.TrimSpace(q.Question)
		rs := strings.TrimSpace(q.Reason)
		if len(qt) < 3 || len(rs) < 3 {
			return nil, ErrConsultationInvalidState
		}
		qid, err := uuid.NewV7()
		if err != nil {
			qid = uuid.New()
		}
		questions = append(questions, ClarificationQuestion{
			ID:       qid.String(),
			StepKey:  strings.TrimSpace(q.StepKey),
			FieldKey: strings.TrimSpace(q.FieldKey),
			Question: qt,
			Reason:   rs,
		})
	}

	round := ClarificationRound{
		Round:       len(c.ClarificationRounds) + 1,
		AskedByName: staffName,
		AskedAt:     now,
		Questions:   questions,
	}
	c.ClarificationRounds = append(c.ClarificationRounds, round)
	c.Status = ConsultationStatusNeedsClarification
	c.HandledByName = staffName
	c.UpdatedAt = now
	c.SyncProposedRoadmapJSON()

	if err := s.repo.UpdateConsultation(ctx, nil, c); err != nil {
		return nil, err
	}
	c.AfterFind(nil)

	preview := fmt.Sprintf("%d pertanyaan tambahan (%s)", len(questions), questions[0].Question)
	actor := core.ResolveStaffActor(ctx, staffID, staffName)
	core.RecordStaffActivity(ctx, s.repo.DB(), core.RecordStaffActivityInput{
		ActorID:       actor.ID,
		ActorName:     actor.Name,
		ActorEmail:    actor.Email,
		ActorRole:     actor.Role,
		OrgID:         c.OrgID,
		OrgName:       c.OrgName,
		Module:        core.ActivityModuleBacklog,
		Action:        core.ActionConsultationClarification,
		ProjectRef:    c.ID,
		ProjectNumber: c.FormattedNumber,
		ProjectTitle:  c.BusinessProblem,
		ItemKind:      "consultation",
		ContextText:   c.BusinessProblem,
		OutcomeNote:   preview,
	})
	publishConsultationUpdated(c)
	core.EmitNotificationToOrgMembers(ctx, s.repo.DB(), c.OrgID, staffID, core.EmitNotificationInput{
		OrgID:       c.OrgID,
		Category:    core.NotifCategoryRequest,
		GroupKey:    "consultation:" + c.ID,
		Title:       fmt.Sprintf("Klarifikasi diperlukan %s", c.FormattedNumber),
		BodyPreview: preview,
		TargetURL:   "/consultations/" + c.ID,
		ActorName:   staffName,
	})
	return c, nil
}

func (s *service) AnswerConsultationClarification(ctx context.Context, orgID, id, userID, userName string, input AnswerClarificationInput) (*Consultation, error) {
	c, err := s.repo.GetConsultationByID(ctx, orgID, id)
	if err != nil {
		return nil, err
	}
	if c.Status != ConsultationStatusNeedsClarification || len(c.ClarificationRounds) == 0 {
		return nil, ErrConsultationInvalidState
	}

	lastIdx := len(c.ClarificationRounds) - 1
	round := &c.ClarificationRounds[lastIdx]
	now := time.Now().UTC()

	for i := range round.Questions {
		ans := strings.TrimSpace(input.Answers[round.Questions[i].ID])
		if ans == "" {
			return nil, ErrConsultationInvalidState
		}
		round.Questions[i].Answer = ans
		round.Questions[i].AnsweredAt = &now
	}
	round.AnsweredAt = &now

	c.Status = ConsultationStatusSubmitted
	c.UpdatedAt = now
	c.SyncProposedRoadmapJSON()

	if err := s.repo.UpdateConsultation(ctx, nil, c); err != nil {
		return nil, err
	}
	c.AfterFind(nil)

	publishConsultationUpdated(c)
	core.EmitNotificationToStaff(ctx, s.repo.DB(), c.OrgID, userID, false, core.EmitNotificationInput{
		OrgID:       c.OrgID,
		Category:    core.NotifCategoryRequest,
		GroupKey:    "consultation:" + c.ID,
		Title:       fmt.Sprintf("Jawaban klarifikasi %s", c.FormattedNumber),
		BodyPreview: fmt.Sprintf("Putaran %d dijawab oleh %s.", round.Round, userName),
		TargetURL:   "/consultations/" + c.ID,
		ActorName:   userName,
	})
	return c, nil
}

func (s *service) GetConsultation(ctx context.Context, orgID, id string) (*Consultation, error) {
	return s.repo.GetConsultationByID(ctx, orgID, id)
}

func (s *service) ListConsultations(ctx context.Context, filter ListConsultationsFilter) ([]Consultation, int64, error) {
	return s.repo.ListConsultations(ctx, filter)
}

func (s *service) ScheduleConsultation(ctx context.Context, id, staffID, staffName string, input ScheduleConsultationInput) (*Consultation, error) {
	c, err := s.repo.GetConsultationByID(ctx, "", id)
	if err != nil {
		return nil, err
	}
	if c.Status != ConsultationStatusRequested && c.Status != ConsultationStatusSubmitted && c.Status != ConsultationStatusScheduled {
		return nil, ErrConsultationInvalidState
	}

	c.Status = ConsultationStatusScheduled
	c.ScheduledNote = strings.TrimSpace(input.ScheduledNote)
	c.HandledByName = staffName
	c.UpdatedAt = time.Now().UTC()
	c.SyncProposedRoadmapJSON()

	if err := s.repo.UpdateConsultation(ctx, nil, c); err != nil {
		return nil, err
	}
	c.AfterFind(nil)
	schedActor := core.ResolveStaffActor(ctx, staffID, staffName)
	core.RecordStaffActivity(ctx, s.repo.DB(), core.RecordStaffActivityInput{
		ActorID:       schedActor.ID,
		ActorName:     schedActor.Name,
		ActorEmail:    schedActor.Email,
		ActorRole:     schedActor.Role,
		OrgID:         c.OrgID,
		OrgName:       c.OrgName,
		Module:        core.ActivityModuleBacklog,
		Action:        core.ActionConsultationScheduled,
		ProjectRef:    c.ID,
		ProjectNumber: c.FormattedNumber,
		ProjectTitle:  c.BusinessProblem,
		ItemKind:      "consultation",
		ContextText:   c.BusinessProblem,
		OutcomeNote:   c.ScheduledNote,
	})
	publishConsultationUpdated(c)
	core.EmitNotificationToOrgMembers(ctx, s.repo.DB(), c.OrgID, staffID, core.EmitNotificationInput{
		OrgID:       c.OrgID,
		Category:    core.NotifCategoryRequest,
		GroupKey:    "consultation:" + c.ID,
		Title:       fmt.Sprintf("Konsultasi %s diproses", c.FormattedNumber),
		BodyPreview: c.ScheduledNote,
		TargetURL:   "/consultations/" + c.ID,
		ActorName:   staffName,
	})
	return c, nil
}

func (s *service) SubmitConsultationBrief(ctx context.Context, id, staffID, staffName string, input SubmitBriefInput) (*Consultation, error) {
	c, err := s.repo.GetConsultationByID(ctx, "", id)
	if err != nil {
		return nil, err
	}
	if c.Status == ConsultationStatusDraft || c.Status == ConsultationStatusConverted || c.Status == ConsultationStatusCancelled {
		return nil, ErrConsultationInvalidState
	}

	title := strings.TrimSpace(input.BriefTitle)
	summary := strings.TrimSpace(input.BriefSummary)
	est := strings.TrimSpace(input.PreliminaryEstimate)
	if len(title) < 3 || len(summary) < 10 || len(est) < 2 {
		return nil, ErrConsultationInvalidState
	}

	items := normalizeRoadmapItems(input.ProposedRoadmap)
	for i := range items {
		items[i].Done = false
		items[i].SyncItemStatus()
	}

	if sched := strings.TrimSpace(input.ScheduledNote); sched != "" {
		c.ScheduledNote = sched
	}
	c.BriefTitle = title
	c.BriefSummary = summary
	c.OpenDecisions = strings.TrimSpace(input.OpenDecisions)
	c.AcceptanceCriteria = strings.TrimSpace(input.AcceptanceCriteria)
	c.PreliminaryEstimate = est
	c.ProposedRoadmap = items
	c.ClientRevisionNote = ""
	c.Status = ConsultationStatusBriefReady
	c.HandledByName = staffName
	c.UpdatedAt = time.Now().UTC()
	c.SyncProposedRoadmapJSON()

	if err := s.repo.UpdateConsultation(ctx, nil, c); err != nil {
		return nil, err
	}
	c.AfterFind(nil)
	briefActor := core.ResolveStaffActor(ctx, staffID, staffName)
	briefTitle := c.BriefTitle
	if strings.TrimSpace(briefTitle) == "" {
		briefTitle = c.BusinessProblem
	}
	core.RecordStaffActivity(ctx, s.repo.DB(), core.RecordStaffActivityInput{
		ActorID:       briefActor.ID,
		ActorName:     briefActor.Name,
		ActorEmail:    briefActor.Email,
		ActorRole:     briefActor.Role,
		OrgID:         c.OrgID,
		OrgName:       c.OrgName,
		Module:        core.ActivityModuleBacklog,
		Action:        core.ActionConsultationBriefSubmitted,
		ProjectRef:    c.ID,
		ProjectNumber: c.FormattedNumber,
		ProjectTitle:  briefTitle,
		ItemKind:      "consultation",
		ContextText:   c.BriefSummary,
		OutcomeNote:   fmt.Sprintf("Perkiraan awal: %s (%d fitur diusulkan)", c.PreliminaryEstimate, len(c.ProposedRoadmap)),
	})
	publishConsultationUpdated(c)
	core.EmitNotificationToOrgMembers(ctx, s.repo.DB(), c.OrgID, staffID, core.EmitNotificationInput{
		OrgID:       c.OrgID,
		Category:    core.NotifCategoryRequest,
		GroupKey:    "consultation:" + c.ID,
		Title:       fmt.Sprintf("Brief %s siap ditinjau: %s", c.FormattedNumber, c.BriefTitle),
		BodyPreview: fmt.Sprintf("%s · Perkiraan awal: %s", c.BriefTitle, c.PreliminaryEstimate),
		TargetURL:   "/consultations/" + c.ID,
		ActorName:   staffName,
	})
	return c, nil
}

func (s *service) ReviseConsultationBrief(ctx context.Context, orgID, id, note string) (*Consultation, error) {
	c, err := s.repo.GetConsultationByID(ctx, orgID, id)
	if err != nil {
		return nil, err
	}
	if c.Status != ConsultationStatusBriefReady {
		return nil, ErrConsultationInvalidState
	}
	trimmed := strings.TrimSpace(note)
	if len(trimmed) < 3 {
		return nil, ErrRevisionNotesRequired
	}

	c.ClientRevisionNote = trimmed
	c.Status = ConsultationStatusSubmitted
	c.UpdatedAt = time.Now().UTC()
	c.SyncProposedRoadmapJSON()

	if err := s.repo.UpdateConsultation(ctx, nil, c); err != nil {
		return nil, err
	}
	c.AfterFind(nil)
	publishConsultationUpdated(c)
	core.EmitNotificationToStaff(ctx, s.repo.DB(), c.OrgID, c.RequestedBy, false, core.EmitNotificationInput{
		OrgID:       c.OrgID,
		Category:    core.NotifCategoryRequest,
		GroupKey:    "consultation:" + c.ID,
		Title:       fmt.Sprintf("Revisi brief %s dari klien", c.FormattedNumber),
		BodyPreview: trimmed,
		TargetURL:   "/dashboard",
		ActorName:   c.RequestedByName,
	})
	return c, nil
}

func (s *service) ApproveConsultationBrief(ctx context.Context, orgID, id, userID, userName string) (*ApproveBriefResult, error) {
	reqID, err := uuid.NewV7()
	if err != nil {
		return nil, err
	}

	tx := s.repo.DB().Begin()
	defer func() {
		if r := recover(); r != nil {
			tx.Rollback()
		}
	}()

	c, err := s.repo.LockConsultationForUpdate(ctx, tx, orgID, id)
	if err != nil {
		tx.Rollback()
		return nil, err
	}
	if c.Status != ConsultationStatusBriefReady {
		tx.Rollback()
		return nil, ErrConsultationInvalidState
	}

	num, err := s.numbering.Next(ctx, tx, "request", orgID)
	if err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("generating request sequence: %w", err)
	}

	now := time.Now().UTC()
	estLabel := strings.TrimSpace(c.PreliminaryEstimate)
	if estLabel != "" && !strings.Contains(strings.ToLower(estLabel), "belum final") {
		estLabel = estLabel + " (Perkiraan awal, belum final)"
	}

	refMedia, assetTextLines, assetIDs := extractDiscoveryReferenceMedia(c.DiscoveryAnswers)

	var problemParts []string
	if biz := discoveryStr(c.DiscoveryAnswers, "business_name"); biz != "" {
		ind := discoveryStr(c.DiscoveryAnswers, "industry")
		emp := discoveryStr(c.DiscoveryAnswers, "employee_count")
		problemParts = append(problemParts, fmt.Sprintf("Usaha: %s (%s · %s karyawan)", biz, ind, emp))
	}
	if c.BusinessProblem != "" {
		problemParts = append(problemParts, "Masalah awal:\n"+c.BusinessProblem)
	}
	if c.DesiredOutcome != "" {
		problemParts = append(problemParts, "Hasil yang diharapkan:\n"+c.DesiredOutcome)
	}
	if procs := discoveryStrSlice(c.DiscoveryAnswers, "selected_processes"); len(procs) > 0 {
		problemParts = append(problemParts, "Proses terpilih: "+strings.Join(procs, ", "))
	}
	if budget := discoveryStr(c.DiscoveryAnswers, "monthly_budget_range"); budget != "" {
		problemParts = append(problemParts, "Kisaran anggaran bulanan: "+budget)
	}
	if c.TargetDeadline != "" {
		problemParts = append(problemParts, "Tenggat target klien: "+c.TargetDeadline)
	}
	if len(assetTextLines) > 0 {
		problemParts = append(problemParts, "Lampiran tercatat dari formulir konsultasi:\n"+strings.Join(assetTextLines, "\n"))
	}
	originalProblem := strings.Join(problemParts, "\n\n")

	kind := KindFeature
	if len(c.ProposedRoadmap) > 0 && IsValidKind(c.ProposedRoadmap[0].Kind) {
		kind = c.ProposedRoadmap[0].Kind
	}

	if refMedia == nil {
		refMedia = []ReferenceMediaItem{}
	}

	req := &Request{
		ID:                  reqID.String(),
		OrgID:               orgID,
		RequestNumber:       num,
		Title:               c.BriefTitle,
		Description:         c.BriefSummary,
		AcceptanceCriteria:  c.AcceptanceCriteria,
		Kind:                kind,
		Priority:            PriorityNormal,
		UIStyle:             UIStyleModern,
		ColorTheme:          ColorThemeObsidian,
		EstimatedDuration:   estLabel,
		DeveloperNote:       c.OpenDecisions,
		ConfirmedAt:         &now,
		ConfirmedByName:     c.HandledByName,
		RoadmapItems:        normalizeRoadmapItems(c.ProposedRoadmap),
		ReferenceMedia:      refMedia,
		Status:              StatusPlanned,
		Position:            float64(num * 1000),
		Origin:              OriginConsultation,
		ConsultationID:      c.ID,
		OriginalProblemText: originalProblem,
		Version:             1,
		RequestedBy:         userID,
		RequestedByName:     userName,
		CreatedAt:           now,
		UpdatedAt:           now,
	}
	req.SyncRoadmapJSON()

	if err := s.repo.CreateRequest(ctx, tx, req); err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("creating project from consultation: %w", err)
	}

	if err := core.RelinkAssetsToRequest(ctx, tx, orgID, assetIDs, c.ID, req.ID, req.Title); err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("relinking consultation assets: %w", err)
	}

	histID, _ := uuid.NewV7()
	if err := s.repo.CreateStatusHistory(ctx, tx, &StatusHistory{
		ID:         histID.String(),
		OrgID:      orgID,
		RequestID:  req.ID,
		FromStatus: "",
		ToStatus:   StatusPlanned,
		ActorID:    userID,
		ActorName:  userName,
		ActorType:  ActorTypeClient,
		Notes:      "Project terbentuk dari persetujuan brief " + c.FormattedNumber,
		CreatedAt:  now,
	}); err != nil {
		tx.Rollback()
		return nil, fmt.Errorf("recording consultation conversion history: %w", err)
	}

	c.Status = ConsultationStatusConverted
	c.ConvertedRequestID = req.ID
	c.UpdatedAt = now
	c.SyncProposedRoadmapJSON()
	if err := s.repo.UpdateConsultation(ctx, tx, c); err != nil {
		tx.Rollback()
		return nil, err
	}

	if err := tx.Commit().Error; err != nil {
		return nil, fmt.Errorf("committing brief approval: %w", err)
	}

	c.AfterFind(nil)
	req.AfterFind(nil)
	req.OrgName = c.OrgName
	publishConsultationUpdated(c)
	publishRequestUpdated(req)
	core.EmitNotificationToStaff(ctx, s.repo.DB(), orgID, userID, false, core.EmitNotificationInput{
		OrgID:       orgID,
		Category:    core.NotifCategoryRequest,
		GroupKey:    "request:" + req.ID,
		Title:       fmt.Sprintf("Brief %s disetujui: %s", c.FormattedNumber, req.Title),
		BodyPreview: "Project otomatis masuk antrean terencana.",
		TargetURL:   "/workspace?request=" + req.ID + "&org=" + orgID,
		ActorName:   userName,
	})
	return &ApproveBriefResult{
		Consultation: c,
		Request:      req,
	}, nil
}

func (s *service) CancelConsultation(ctx context.Context, orgID, id string) (*Consultation, error) {
	c, err := s.repo.GetConsultationByID(ctx, orgID, id)
	if err != nil {
		return nil, err
	}
	if c.Status != ConsultationStatusDraft &&
		c.Status != ConsultationStatusRequested &&
		c.Status != ConsultationStatusSubmitted &&
		c.Status != ConsultationStatusNeedsClarification &&
		c.Status != ConsultationStatusScheduled &&
		c.Status != ConsultationStatusBriefReady {
		return nil, ErrConsultationInvalidState
	}

	c.Status = ConsultationStatusCancelled
	c.UpdatedAt = time.Now().UTC()
	c.SyncProposedRoadmapJSON()
	if err := s.repo.UpdateConsultation(ctx, nil, c); err != nil {
		return nil, err
	}
	c.AfterFind(nil)
	publishConsultationUpdated(c)
	return c, nil
}
