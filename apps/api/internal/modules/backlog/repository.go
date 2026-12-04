package backlog

import (
	"context"
	"errors"
	"strings"

	"gilabs.id/portal/api/internal/platform/db"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// Repository defines data access methods for backlog entities.
type Repository interface {
	DB() *gorm.DB
	CreateRequest(ctx context.Context, tx *gorm.DB, req *Request) error
	GetRequestByID(ctx context.Context, orgID, id string) (*Request, error)
	LockRequestForUpdate(ctx context.Context, tx *gorm.DB, orgID, id string) (*Request, error)
	ListRequests(ctx context.Context, filter ListRequestsFilter) ([]Request, int64, error)
	UpdateRequest(ctx context.Context, tx *gorm.DB, req *Request) error
	ReorderRequests(ctx context.Context, orgID string, updates []RequestReorderUpdate) error
	CountActiveRequests(ctx context.Context, tx *gorm.DB, orgID string) (int, error)
	CountRequestsByStatus(ctx context.Context, orgID string) (map[string]int, error)
	CreateStatusHistory(ctx context.Context, tx *gorm.DB, history *StatusHistory) error
	ListStatusHistory(ctx context.Context, orgID, requestID string) ([]StatusHistory, error)
	CreateComment(ctx context.Context, comment *Comment) error
	ListComments(ctx context.Context, orgID, requestID string, includeInternal bool) ([]Comment, error)
	FindUserEmailByID(ctx context.Context, userID string) (string, error)

	CreateConsultation(ctx context.Context, tx *gorm.DB, c *Consultation) error
	GetConsultationByID(ctx context.Context, orgID, id string) (*Consultation, error)
	LockConsultationForUpdate(ctx context.Context, tx *gorm.DB, orgID, id string) (*Consultation, error)
	ListConsultations(ctx context.Context, filter ListConsultationsFilter) ([]Consultation, int64, error)
	UpdateConsultation(ctx context.Context, tx *gorm.DB, c *Consultation) error

	CreateChangeRequest(ctx context.Context, tx *gorm.DB, cr *ChangeRequest) error
	GetChangeRequestByID(ctx context.Context, orgID, id string) (*ChangeRequest, error)
	LockChangeRequestForUpdate(ctx context.Context, tx *gorm.DB, orgID, id string) (*ChangeRequest, error)
	FindPendingChangeRequest(ctx context.Context, tx *gorm.DB, orgID, requestID, targetType, targetItemID string) (*ChangeRequest, error)
	ListChangeRequests(ctx context.Context, filter ListChangeRequestsFilter) ([]ChangeRequest, int64, error)
	UpdateChangeRequest(ctx context.Context, tx *gorm.DB, cr *ChangeRequest) error
	DeletePendingChangeRequest(ctx context.Context, orgID, requestID, crID string) error
}

// RequestReorderUpdate holds deterministic position and flag updates during reordering.
type RequestReorderUpdate struct {
	ID              string
	Position        float64
	ClientReordered *bool
}

type repository struct {
	db *gorm.DB
}

// NewRepository creates a new backlog repository instance.
func NewRepository(gdb *gorm.DB) Repository {
	return &repository{db: gdb}
}

func (r *repository) DB() *gorm.DB {
	return r.db
}

func (r *repository) CreateRequest(ctx context.Context, tx *gorm.DB, req *Request) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Create(req).Error
}

func (r *repository) GetRequestByID(ctx context.Context, orgID, id string) (*Request, error) {
	return r.getRequestByID(ctx, r.db, false, orgID, id)
}

func (r *repository) LockRequestForUpdate(ctx context.Context, tx *gorm.DB, orgID, id string) (*Request, error) {
	return r.getRequestByID(ctx, tx, true, orgID, id)
}

func (r *repository) getRequestByID(ctx context.Context, gdb *gorm.DB, forUpdate bool, orgID, id string) (*Request, error) {
	var req Request
	q := gdb.WithContext(ctx)
	if forUpdate {
		q = q.Clauses(clause.Locking{Strength: "UPDATE"})
	}
	if orgID != "" {
		q = q.Scopes(db.TenantScope(orgID))
	}
	err := q.Where("id = ?", id).First(&req).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrRequestNotFound
		}
		return nil, err
	}
	req.AfterFind(nil)
	if req.OrgID != "" {
		var orgName string
		_ = gdb.WithContext(ctx).Table("core_orgs").Select("name").Where("id = ?", req.OrgID).Scan(&orgName).Error
		req.OrgName = orgName
	}
	return &req, nil
}

func (r *repository) ListRequests(ctx context.Context, filter ListRequestsFilter) ([]Request, int64, error) {
	var items []Request
	var total int64

	q := r.db.WithContext(ctx).Model(&Request{})

	if filter.OrgID != "" {
		q = q.Scopes(db.TenantScope(filter.OrgID))
	}

	if filter.Status != "" {
		q = q.Where("status = ?", filter.Status)
	}

	if filter.Kind != "" {
		q = q.Where("kind = ?", filter.Kind)
	}

	if filter.Priority != "" {
		q = q.Where("priority = ?", filter.Priority)
	}

	if filter.Query != "" {
		term := "%" + strings.ToLower(filter.Query) + "%"
		q = q.Where("LOWER(title) LIKE ? OR LOWER(description) LIKE ?", term, term)
	}

	if filter.RealOrgsOnly {
		q = q.Where("EXISTS (SELECT 1 FROM core_memberships m WHERE m.org_id = bl_requests.org_id) OR EXISTS (SELECT 1 FROM core_invites inv WHERE inv.org_id = bl_requests.org_id)")
	}

	if filter.UnconfirmedOnly {
		q = q.Where("confirmed_at IS NULL AND status NOT IN ?", []string{StatusCancelled, StatusDone})
	}

	if filter.ExcludeCancelled {
		q = q.Where("status <> ?", StatusCancelled)
	}

	if filter.ScheduledOnly {
		q = q.Where("(target_start_date IS NOT NULL OR status IN ?) AND status <> ?", []string{StatusPlanned, StatusActive, StatusInReview, StatusDone}, StatusCancelled)
	}

	if filter.FromDate != "" && filter.ToDate != "" {
		q = q.Where(
			"(target_start_date IS NULL OR (target_start_date <= ? AND COALESCE(target_end_date, target_start_date) >= ?))",
			filter.ToDate, filter.FromDate,
		)
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	// Order resolution
	orderClause := "position ASC, created_at DESC"
	switch filter.Sort {
	case "position_asc":
		orderClause = "position ASC, created_at DESC"
	case "created_asc":
		orderClause = "created_at ASC"
	case "created_desc":
		orderClause = "created_at DESC"
	case "priority_desc":
		orderClause = "CASE priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'normal' THEN 3 WHEN 'low' THEN 4 ELSE 5 END, position ASC, created_at DESC"
	case "schedule_asc":
		orderClause = "CASE status WHEN 'active' THEN 1 WHEN 'in_review' THEN 2 WHEN 'planned' THEN 3 WHEN 'inbox' THEN 4 WHEN 'parked' THEN 5 ELSE 6 END, CASE WHEN client_reordered THEN 0 ELSE 1 END, COALESCE(target_start_date, DATE '9999-12-31') ASC, position ASC, created_at DESC"
	default:
		orderClause = "position ASC, created_at DESC"
	}

	limit := filter.Limit
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	if err := q.Order(orderClause).Offset(filter.Offset).Limit(limit).Find(&items).Error; err != nil {
		return nil, 0, err
	}

	orgIDSet := make(map[string]struct{}, len(items))
	orgIDs := make([]string, 0, len(items))
	for _, it := range items {
		if it.OrgID != "" {
			if _, ok := orgIDSet[it.OrgID]; !ok {
				orgIDSet[it.OrgID] = struct{}{}
				orgIDs = append(orgIDs, it.OrgID)
			}
		}
	}
	orgNameByID := make(map[string]string, len(orgIDs))
	if len(orgIDs) > 0 {
		type orgRow struct {
			ID   string
			Name string
		}
		var rows []orgRow
		if err := r.db.WithContext(ctx).Table("core_orgs").Select("id, name").Where("id IN ?", orgIDs).Scan(&rows).Error; err == nil {
			for _, row := range rows {
				orgNameByID[row.ID] = row.Name
			}
		}
	}

	for i := range items {
		items[i].AfterFind(nil)
		items[i].OrgName = orgNameByID[items[i].OrgID]
	}

	return items, total, nil
}

func (r *repository) UpdateRequest(ctx context.Context, tx *gorm.DB, req *Request) error {
	target := r.db
	if tx != nil {
		target = tx
	}

	q := target.WithContext(ctx).
		Model(&Request{}).
		Scopes(db.TenantScope(req.OrgID)).
		Where("id = ?", req.ID)
	if req.Version > 1 {
		q = q.Where("version = ?", req.Version-1)
	}
	res := q.Updates(map[string]any{
		"title":               req.Title,
		"description":         req.Description,
		"acceptance_criteria": req.AcceptanceCriteria,
		"kind":                req.Kind,
		"priority":            req.Priority,
		"ui_style":            req.UIStyle,
		"ui_style_note":       req.UIStyleNote,
		"color_theme":         req.ColorTheme,
		"secondary_color":     req.SecondaryColor,
		"accent_color":        req.AccentColor,
		"estimated_duration":  req.EstimatedDuration,
		"developer_note":      req.DeveloperNote,
		"target_start_date":   req.TargetStartTime,
		"target_end_date":     req.TargetEndTime,
		"client_reordered":    req.ClientReordered,
		"confirmed_at":        req.ConfirmedAt,
		"confirmed_by_name":   req.ConfirmedByName,
		"roadmap_items":       req.RoadmapJSON,
		"reference_media":     req.ReferenceMediaJSON,
		"status":              req.Status,
		"position":            req.Position,
		"version":             req.Version,
		"started_at":          req.StartedAt,
		"done_at":             req.DoneAt,
		"updated_at":          req.UpdatedAt,
	})

	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		if req.Version > 1 {
			var count int64
			if err := target.WithContext(ctx).
				Model(&Request{}).
				Scopes(db.TenantScope(req.OrgID)).
				Where("id = ?", req.ID).
				Count(&count).Error; err == nil && count > 0 {
				return ErrVersionConflict
			}
		}
		return ErrRequestNotFound
	}
	return nil
}

func (r *repository) ReorderRequests(ctx context.Context, orgID string, updates []RequestReorderUpdate) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		for _, u := range updates {
			fields := map[string]any{
				"position": u.Position,
			}
			if u.ClientReordered != nil {
				fields["client_reordered"] = *u.ClientReordered
			}
			res := tx.Model(&Request{}).
				Scopes(db.TenantScope(orgID)).
				Where("id = ?", u.ID).
				Updates(fields)
			if res.Error != nil {
				return res.Error
			}
		}
		return nil
	})
}

func (r *repository) CountActiveRequests(ctx context.Context, tx *gorm.DB, orgID string) (int, error) {
	target := r.db
	if tx != nil {
		target = tx
	}
	var count int64
	err := target.WithContext(ctx).
		Model(&Request{}).
		Scopes(db.TenantScope(orgID)).
		Where("status = ?", StatusActive).
		Count(&count).Error
	if err != nil {
		return 0, err
	}
	return int(count), nil
}

func (r *repository) CountRequestsByStatus(ctx context.Context, orgID string) (map[string]int, error) {
	counts := map[string]int{
		StatusInbox:     0,
		StatusPlanned:   0,
		StatusActive:    0,
		StatusInReview:  0,
		StatusDone:      0,
		StatusParked:    0,
		StatusCancelled: 0,
	}

	type result struct {
		Status string
		Count  int
	}
	var results []result

	err := r.db.WithContext(ctx).
		Model(&Request{}).
		Scopes(db.TenantScope(orgID)).
		Select("status, count(*) as count").
		Group("status").
		Scan(&results).Error
	if err != nil {
		return nil, err
	}

	for _, res := range results {
		counts[res.Status] = res.Count
	}

	return counts, nil
}

func (r *repository) CreateStatusHistory(ctx context.Context, tx *gorm.DB, history *StatusHistory) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Create(history).Error
}

func (r *repository) ListStatusHistory(ctx context.Context, orgID, requestID string) ([]StatusHistory, error) {
	var histories []StatusHistory
	err := r.db.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Where("request_id = ?", requestID).
		Order("created_at ASC").
		Find(&histories).Error
	if err != nil {
		return nil, err
	}
	return histories, nil
}

func (r *repository) CreateComment(ctx context.Context, comment *Comment) error {
	return r.db.WithContext(ctx).Create(comment).Error
}

func (r *repository) ListComments(ctx context.Context, orgID, requestID string, includeInternal bool) ([]Comment, error) {
	var comments []Comment
	q := r.db.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Where("request_id = ?", requestID)

	if !includeInternal {
		q = q.Where("is_internal = ?", false)
	}

	err := q.Order("created_at ASC").Find(&comments).Error
	if err != nil {
		return nil, err
	}
	return comments, nil
}

func (r *repository) FindUserEmailByID(ctx context.Context, userID string) (string, error) {
	var email string
	err := r.db.WithContext(ctx).
		Table("core_users").
		Select("email").
		Where("id = ?", userID).
		Scan(&email).Error
	if err != nil {
		return "", err
	}
	return email, nil
}

func (r *repository) resolveOrgNames(ctx context.Context, orgIDs []string) map[string]string {
	out := make(map[string]string, len(orgIDs))
	if len(orgIDs) == 0 {
		return out
	}
	type orgRow struct {
		ID   string
		Name string
	}
	var rows []orgRow
	if err := r.db.WithContext(ctx).Table("core_orgs").Select("id, name").Where("id IN ?", orgIDs).Scan(&rows).Error; err == nil {
		for _, row := range rows {
			out[row.ID] = row.Name
		}
	}
	return out
}

func (r *repository) CreateConsultation(ctx context.Context, tx *gorm.DB, c *Consultation) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Create(c).Error
}

func (r *repository) GetConsultationByID(ctx context.Context, orgID, id string) (*Consultation, error) {
	return r.getConsultationByID(ctx, r.db, false, orgID, id)
}

func (r *repository) LockConsultationForUpdate(ctx context.Context, tx *gorm.DB, orgID, id string) (*Consultation, error) {
	return r.getConsultationByID(ctx, tx, true, orgID, id)
}

func (r *repository) getConsultationByID(ctx context.Context, gdb *gorm.DB, forUpdate bool, orgID, id string) (*Consultation, error) {
	var c Consultation
	q := gdb.WithContext(ctx)
	if forUpdate {
		q = q.Clauses(clause.Locking{Strength: "UPDATE"})
	}
	if orgID != "" {
		q = q.Scopes(db.TenantScope(orgID))
	}
	err := q.Where("id = ?", id).First(&c).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrConsultationNotFound
		}
		return nil, err
	}
	c.AfterFind(nil)
	if c.OrgID != "" {
		names := r.resolveOrgNames(ctx, []string{c.OrgID})
		c.OrgName = names[c.OrgID]
	}
	return &c, nil
}

func (r *repository) ListConsultations(ctx context.Context, filter ListConsultationsFilter) ([]Consultation, int64, error) {
	var items []Consultation
	var total int64

	q := r.db.WithContext(ctx).Model(&Consultation{})
	if filter.OrgID != "" {
		q = q.Scopes(db.TenantScope(filter.OrgID))
	}
	if filter.Status != "" {
		q = q.Where("status = ?", filter.Status)
	}
	if filter.Actionable {
		statuses := []string{
			ConsultationStatusRequested,
			ConsultationStatusSubmitted,
			ConsultationStatusNeedsClarification,
			ConsultationStatusScheduled,
			ConsultationStatusBriefReady,
		}
		if filter.IncludeDrafts {
			statuses = append(statuses, ConsultationStatusDraft)
		}
		q = q.Where("status IN ?", statuses)
	}
	if filter.RealOrgsOnly {
		q = q.Where("EXISTS (SELECT 1 FROM core_memberships m WHERE m.org_id = bl_consultations.org_id) OR EXISTS (SELECT 1 FROM core_invites inv WHERE inv.org_id = bl_consultations.org_id)")
	}
	if filter.Query != "" {
		term := "%" + strings.ToLower(strings.TrimSpace(filter.Query)) + "%"
		q = q.Where("LOWER(business_problem) LIKE ? OR LOWER(desired_outcome) LIKE ? OR LOWER(brief_title) LIKE ? OR LOWER(COALESCE(discovery_answers->>'business_name', '')) LIKE ?", term, term, term, term)
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	limit := filter.Limit
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	orderClause := "CASE status WHEN 'needs_clarification' THEN 1 WHEN 'submitted' THEN 2 WHEN 'requested' THEN 3 WHEN 'scheduled' THEN 4 WHEN 'brief_ready' THEN 5 WHEN 'draft' THEN 6 ELSE 7 END, created_at DESC"
	if err := q.Order(orderClause).Offset(filter.Offset).Limit(limit).Find(&items).Error; err != nil {
		return nil, 0, err
	}

	orgIDSet := make(map[string]struct{}, len(items))
	orgIDs := make([]string, 0, len(items))
	for _, it := range items {
		if it.OrgID != "" {
			if _, ok := orgIDSet[it.OrgID]; !ok {
				orgIDSet[it.OrgID] = struct{}{}
				orgIDs = append(orgIDs, it.OrgID)
			}
		}
	}
	orgNames := r.resolveOrgNames(ctx, orgIDs)
	for i := range items {
		items[i].AfterFind(nil)
		items[i].OrgName = orgNames[items[i].OrgID]
	}

	return items, total, nil
}

func (r *repository) UpdateConsultation(ctx context.Context, tx *gorm.DB, c *Consultation) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	res := target.WithContext(ctx).
		Model(&Consultation{}).
		Scopes(db.TenantScope(c.OrgID)).
		Where("id = ?", c.ID).
		Updates(map[string]any{
			"business_problem":     c.BusinessProblem,
			"desired_outcome":      c.DesiredOutcome,
			"target_deadline":      c.TargetDeadline,
			"form_schema_version":  c.FormSchemaVersion,
			"current_step":         c.CurrentStep,
			"discovery_answers":    c.DiscoveryAnswersJSON,
			"clarification_rounds": c.ClarificationRoundsJSON,
			"scheduled_note":       c.ScheduledNote,
			"brief_title":          c.BriefTitle,
			"brief_summary":        c.BriefSummary,
			"open_decisions":       c.OpenDecisions,
			"acceptance_criteria":  c.AcceptanceCriteria,
			"preliminary_estimate": c.PreliminaryEstimate,
			"proposed_roadmap":     c.ProposedRoadmapJSON,
			"client_revision_note": c.ClientRevisionNote,
			"status":               c.Status,
			"converted_request_id": c.ConvertedRequestID,
			"handled_by_name":      c.HandledByName,
			"submitted_at":         c.SubmittedAt,
			"updated_at":           c.UpdatedAt,
		})
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return ErrConsultationNotFound
	}
	return nil
}

func (r *repository) CreateChangeRequest(ctx context.Context, tx *gorm.DB, cr *ChangeRequest) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Create(cr).Error
}

func (r *repository) LockChangeRequestForUpdate(ctx context.Context, tx *gorm.DB, orgID, id string) (*ChangeRequest, error) {
	return r.getChangeRequestByID(ctx, tx, true, orgID, id)
}

func (r *repository) GetChangeRequestByID(ctx context.Context, orgID, id string) (*ChangeRequest, error) {
	return r.getChangeRequestByID(ctx, r.db, false, orgID, id)
}

func (r *repository) getChangeRequestByID(ctx context.Context, gdb *gorm.DB, forUpdate bool, orgID, id string) (*ChangeRequest, error) {
	var cr ChangeRequest
	q := gdb.WithContext(ctx)
	if forUpdate {
		q = q.Clauses(clause.Locking{Strength: "UPDATE"})
	}
	if orgID != "" {
		q = q.Scopes(db.TenantScope(orgID))
	}
	err := q.Where("id = ?", id).First(&cr).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrChangeRequestNotFound
		}
		return nil, err
	}
	if cr.OrgID != "" {
		cr.OrgName = r.resolveOrgNames(ctx, []string{cr.OrgID})[cr.OrgID]
	}
	return &cr, nil
}

func (r *repository) FindPendingChangeRequest(ctx context.Context, tx *gorm.DB, orgID, requestID, targetType, targetItemID string) (*ChangeRequest, error) {
	target := r.db
	if tx != nil {
		target = tx
	}
	var cr ChangeRequest
	err := target.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Where("request_id = ? AND target_type = ? AND target_item_id = ? AND status = ?", requestID, targetType, targetItemID, ChangeStatusPending).
		First(&cr).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &cr, nil
}

func (r *repository) ListChangeRequests(ctx context.Context, filter ListChangeRequestsFilter) ([]ChangeRequest, int64, error) {
	var items []ChangeRequest
	var total int64

	q := r.db.WithContext(ctx).Model(&ChangeRequest{})
	if filter.OrgID != "" {
		q = q.Scopes(db.TenantScope(filter.OrgID))
	}
	if filter.RequestID != "" {
		q = q.Where("request_id = ?", filter.RequestID)
	}
	if filter.Status != "" {
		q = q.Where("status = ?", filter.Status)
	}
	if filter.RealOrgsOnly {
		q = q.Where("EXISTS (SELECT 1 FROM core_memberships m WHERE m.org_id = bl_change_requests.org_id) OR EXISTS (SELECT 1 FROM core_invites inv WHERE inv.org_id = bl_change_requests.org_id)")
	}
	if filter.Query != "" {
		term := "%" + strings.ToLower(strings.TrimSpace(filter.Query)) + "%"
		q = q.Where("LOWER(target_title_snapshot) LIKE ? OR LOWER(proposed_title) LIKE ? OR LOWER(reason) LIKE ?", term, term, term)
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	limit := filter.Limit
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	if err := q.Order("CASE status WHEN 'pending' THEN 1 ELSE 2 END, created_at DESC").Offset(filter.Offset).Limit(limit).Find(&items).Error; err != nil {
		return nil, 0, err
	}

	orgIDSet := make(map[string]struct{}, len(items))
	orgIDs := make([]string, 0, len(items))
	reqIDSet := make(map[string]struct{}, len(items))
	reqIDs := make([]string, 0, len(items))
	for _, it := range items {
		if it.OrgID != "" {
			if _, ok := orgIDSet[it.OrgID]; !ok {
				orgIDSet[it.OrgID] = struct{}{}
				orgIDs = append(orgIDs, it.OrgID)
			}
		}
		if it.RequestID != "" {
			if _, ok := reqIDSet[it.RequestID]; !ok {
				reqIDSet[it.RequestID] = struct{}{}
				reqIDs = append(reqIDs, it.RequestID)
			}
		}
	}

	orgNames := r.resolveOrgNames(ctx, orgIDs)
	reqTitles := make(map[string]string, len(reqIDs))
	if len(reqIDs) > 0 {
		type reqRow struct {
			ID    string
			Title string
		}
		var rows []reqRow
		if err := r.db.WithContext(ctx).Table("bl_requests").Select("id, title").Where("id IN ?", reqIDs).Scan(&rows).Error; err == nil {
			for _, row := range rows {
				reqTitles[row.ID] = row.Title
			}
		}
	}

	for i := range items {
		items[i].OrgName = orgNames[items[i].OrgID]
		items[i].RequestTitle = reqTitles[items[i].RequestID]
	}

	return items, total, nil
}

func (r *repository) UpdateChangeRequest(ctx context.Context, tx *gorm.DB, cr *ChangeRequest) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	res := target.WithContext(ctx).
		Model(&ChangeRequest{}).
		Scopes(db.TenantScope(cr.OrgID)).
		Where("id = ?", cr.ID).
		Updates(map[string]any{
			"status":           cr.Status,
			"reviewed_by":      cr.ReviewedBy,
			"reviewed_by_name": cr.ReviewedByName,
			"review_note":      cr.ReviewNote,
			"reviewed_at":      cr.ReviewedAt,
		})
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return ErrChangeRequestNotFound
	}
	return nil
}

func (r *repository) DeletePendingChangeRequest(ctx context.Context, orgID, requestID, crID string) error {
	res := r.db.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Where("id = ? AND request_id = ? AND status = ?", crID, requestID, ChangeStatusPending).
		Delete(&ChangeRequest{})
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return ErrChangeRequestNotFound
	}
	return nil
}
