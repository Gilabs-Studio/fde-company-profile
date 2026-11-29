package core

import (
	"context"
	"encoding/csv"
	"fmt"
	"log/slog"
	"net/http"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gilabs.id/portal/api/internal/platform/httpx"
	"gorm.io/gorm"
)

// Staff activity module identifiers.
const (
	ActivityModuleBacklog     = "backlog"
	ActivityModuleMaintenance = "maintenance"
)

// Staff activity action constants recorded passively across portal modules.
const (
	ActionFeatureShipped             = "FEATURE_SHIPPED"
	ActionFeatureReopened            = "FEATURE_REOPENED"
	ActionFeatureStarted             = "FEATURE_STARTED"
	ActionFeatureAdded               = "FEATURE_ADDED"
	ActionRequestEstimateConfirmed   = "REQUEST_ESTIMATE_CONFIRMED"
	ActionRequestAcceptedPlanned     = "REQUEST_ACCEPTED_PLANNED"
	ActionRequestStartedActive       = "REQUEST_STARTED_ACTIVE"
	ActionRequestSubmittedReview     = "REQUEST_SUBMITTED_REVIEW"
	ActionRequestStatusChanged       = "REQUEST_STATUS_CHANGED"
	ActionConsultationClarification  = "CONSULTATION_CLARIFICATION_ASKED"
	ActionConsultationScheduled      = "CONSULTATION_SCHEDULED"
	ActionConsultationBriefSubmitted = "CONSULTATION_BRIEF_SUBMITTED"
	ActionChangeRequestApproved      = "CHANGE_REQUEST_APPROVED"
	ActionChangeRequestRejected      = "CHANGE_REQUEST_REJECTED"
	ActionAppTicketResolved          = "APP_TICKET_RESOLVED"
	ActionAppUpdateLogged            = "APP_UPDATE_LOGGED"
	ActionDeployQuoteSubmitted       = "DEPLOY_QUOTE_SUBMITTED"
	ActionDeployActivated            = "DEPLOY_ACTIVATED"
	ActionDeployRejected             = "DEPLOY_REJECTED"
)

// StaffActor identifies the authenticated internal staff member performing a mutation.
type StaffActor struct {
	ID    string
	Name  string
	Email string
	Role  string
}

type staffActorCtxKey struct{}

// WithStaffActor stores the authenticated staff actor inside ctx.
func WithStaffActor(ctx context.Context, actor StaffActor) context.Context {
	if ctx == nil {
		ctx = context.Background()
	}
	return context.WithValue(ctx, staffActorCtxKey{}, actor)
}

// StaffActorFromContext extracts the authenticated staff actor from ctx if present.
func StaffActorFromContext(ctx context.Context) (StaffActor, bool) {
	if ctx == nil {
		return StaffActor{}, false
	}
	actor, ok := ctx.Value(staffActorCtxKey{}).(StaffActor)
	if !ok || strings.TrimSpace(actor.ID) == "" {
		return StaffActor{}, false
	}
	return actor, true
}

// ResolveStaffActor prefers the authenticated context actor and falls back to explicit parameters.
func ResolveStaffActor(ctx context.Context, fallbackID, fallbackName string) StaffActor {
	if actor, ok := StaffActorFromContext(ctx); ok {
		if strings.TrimSpace(actor.Name) == "" {
			actor.Name = strings.TrimSpace(fallbackName)
		}
		if strings.TrimSpace(actor.Role) == "" {
			actor.Role = StaffRoleEngineer
		}
		return actor
	}
	return StaffActor{
		ID:   strings.TrimSpace(fallbackID),
		Name: strings.TrimSpace(fallbackName),
		Role: StaffRoleEngineer,
	}
}

// HumanizeStaffActivityAction returns a concise Indonesian label for an activity action code.
func HumanizeStaffActivityAction(action string) string {
	switch action {
	case ActionFeatureShipped:
		return "Menyelesaikan Fitur"
	case ActionFeatureReopened:
		return "Membuka Kembali Fitur"
	case ActionFeatureStarted:
		return "Mulai Mengerjakan Fitur"
	case ActionFeatureAdded:
		return "Menambah Fitur Roadmap"
	case ActionRequestEstimateConfirmed:
		return "Konfirmasi Estimasi & Jadwal"
	case ActionRequestAcceptedPlanned:
		return "Menyetujui Request ke Terencana"
	case ActionRequestStartedActive:
		return "Memulai Pengerjaan Project"
	case ActionRequestSubmittedReview:
		return "Mengajukan Hasil ke Review Klien"
	case ActionRequestStatusChanged:
		return "Mengubah Status Project"
	case ActionConsultationClarification:
		return "Meminta Klarifikasi Konsultasi"
	case ActionConsultationScheduled:
		return "Menjadwalkan Konsultasi"
	case ActionConsultationBriefSubmitted:
		return "Mengirim Brief Konsultasi"
	case ActionChangeRequestApproved:
		return "Menyetujui Perubahan Scope"
	case ActionChangeRequestRejected:
		return "Menolak Perubahan Scope"
	case ActionAppTicketResolved:
		return "Menyelesaikan Tiket Aplikasi"
	case ActionAppUpdateLogged:
		return "Mencatat Pembaruan Aplikasi"
	case ActionDeployQuoteSubmitted:
		return "Mengirim Penawaran Deploy"
	case ActionDeployActivated:
		return "Mengaktifkan Deploy Aplikasi"
	case ActionDeployRejected:
		return "Menolak Pengajuan Deploy"
	default:
		return action
	}
}

// StaffActivityLog maps to core_staff_activity_logs for passive developer contribution tracking.
type StaffActivityLog struct {
	ID            string    `gorm:"primaryKey;column:id" json:"id"`
	ActorID       string    `gorm:"column:actor_id;not null;index" json:"actor_id"`
	ActorName     string    `gorm:"column:actor_name;not null" json:"actor_name"`
	ActorEmail    string    `gorm:"column:actor_email;not null;default:''" json:"actor_email"`
	ActorRole     string    `gorm:"column:actor_role;not null;default:'staff_engineer'" json:"actor_role"`
	OrgID         string    `gorm:"column:org_id;not null;default:''" json:"org_id"`
	OrgName       string    `gorm:"column:org_name;not null;default:''" json:"org_name"`
	Module        string    `gorm:"column:module;not null" json:"module"`
	Action        string    `gorm:"column:action;not null" json:"action"`
	ProjectRef    string    `gorm:"column:project_ref;not null;default:''" json:"project_ref"`
	ProjectNumber string    `gorm:"column:project_number;not null;default:''" json:"project_number"`
	ProjectTitle  string    `gorm:"column:project_title;not null;default:''" json:"project_title"`
	ItemRef       string    `gorm:"column:item_ref;not null;default:''" json:"item_ref"`
	ItemTitle     string    `gorm:"column:item_title;not null;default:''" json:"item_title"`
	ItemKind      string    `gorm:"column:item_kind;not null;default:''" json:"item_kind"`
	Priority      string    `gorm:"column:priority;not null;default:''" json:"priority"`
	ContextText   string    `gorm:"column:context_text;not null;default:''" json:"context_text"`
	OutcomeNote   string    `gorm:"column:outcome_note;not null;default:''" json:"outcome_note"`
	CreatedAt     time.Time `gorm:"column:created_at;index" json:"created_at"`
}

func (StaffActivityLog) TableName() string {
	return "core_staff_activity_logs"
}

// RecordStaffActivityInput defines fields passed by modules when recording a passive developer action.
type RecordStaffActivityInput struct {
	ActorID       string
	ActorName     string
	ActorEmail    string
	ActorRole     string
	OrgID         string
	OrgName       string
	Module        string
	Action        string
	ProjectRef    string
	ProjectNumber string
	ProjectTitle  string
	ItemRef       string
	ItemTitle     string
	ItemKind      string
	Priority      string
	ContextText   string
	OutcomeNote   string
	CreatedAt     time.Time
}

func cleanBoundedText(raw string, maxRunes int) string {
	cleaned := strings.ReplaceAll(raw, "\r\n", "\n")
	cleaned = strings.ReplaceAll(cleaned, "\r", "\n")
	cleaned = strings.TrimSpace(cleaned)
	if maxRunes <= 0 || utf8.RuneCountInString(cleaned) <= maxRunes {
		return cleaned
	}
	var b strings.Builder
	b.Grow(maxRunes)
	count := 0
	for _, r := range cleaned {
		if count >= maxRunes {
			break
		}
		b.WriteRune(r)
		count++
	}
	return strings.TrimSpace(b.String())
}

// RecordStaffActivity persists a bounded, flat developer activity row into core_staff_activity_logs.
// Best-effort: failures are logged and never abort business transactions.
func RecordStaffActivity(ctx context.Context, db *gorm.DB, in RecordStaffActivityInput) {
	if db == nil {
		return
	}
	if ctx == nil {
		ctx = context.Background()
	}

	actor := ResolveStaffActor(ctx, in.ActorID, in.ActorName)
	if strings.TrimSpace(in.ActorEmail) != "" {
		actor.Email = strings.TrimSpace(in.ActorEmail)
	}
	if strings.TrimSpace(in.ActorRole) != "" {
		actor.Role = strings.TrimSpace(in.ActorRole)
	}
	if strings.TrimSpace(actor.ID) == "" {
		return
	}

	if actor.Email == "" || actor.Name == "" || actor.Role == "" {
		var u struct {
			Name      string `gorm:"column:name"`
			Email     string `gorm:"column:email"`
			StaffRole string `gorm:"column:staff_role"`
		}
		if err := db.WithContext(ctx).
			Table("core_users").
			Select("name, email, staff_role").
			Where("id = ?", actor.ID).
			Take(&u).Error; err == nil {
			if actor.Name == "" {
				actor.Name = u.Name
			}
			if actor.Email == "" {
				actor.Email = u.Email
			}
			if actor.Role == "" && u.StaffRole != "" {
				actor.Role = u.StaffRole
			}
		}
	}
	if actor.Name == "" {
		actor.Name = "Developer GiLabs"
	}
	if actor.Role == "" {
		actor.Role = StaffRoleEngineer
	}

	orgID := strings.TrimSpace(in.OrgID)
	orgName := strings.TrimSpace(in.OrgName)
	if orgID != "" && orgName == "" {
		var orgRow struct {
			Name string `gorm:"column:name"`
		}
		if err := db.WithContext(ctx).
			Table("core_orgs").
			Select("name").
			Where("id = ?", orgID).
			Take(&orgRow).Error; err == nil {
			orgName = orgRow.Name
		}
	}

	id, err := uuid.NewV7()
	if err != nil {
		id = uuid.New()
	}
	createdAt := in.CreatedAt.UTC()
	if createdAt.IsZero() {
		createdAt = time.Now().UTC()
	}

	entry := StaffActivityLog{
		ID:            id.String(),
		ActorID:       actor.ID,
		ActorName:     cleanBoundedText(actor.Name, 120),
		ActorEmail:    cleanBoundedText(actor.Email, 160),
		ActorRole:     cleanBoundedText(actor.Role, 40),
		OrgID:         orgID,
		OrgName:       cleanBoundedText(orgName, 160),
		Module:        cleanBoundedText(in.Module, 40),
		Action:        cleanBoundedText(in.Action, 60),
		ProjectRef:    strings.TrimSpace(in.ProjectRef),
		ProjectNumber: cleanBoundedText(in.ProjectNumber, 40),
		ProjectTitle:  cleanBoundedText(in.ProjectTitle, 160),
		ItemRef:       strings.TrimSpace(in.ItemRef),
		ItemTitle:     cleanBoundedText(in.ItemTitle, 200),
		ItemKind:      cleanBoundedText(in.ItemKind, 40),
		Priority:      cleanBoundedText(in.Priority, 40),
		ContextText:   cleanBoundedText(in.ContextText, 1000),
		OutcomeNote:   cleanBoundedText(in.OutcomeNote, 600),
		CreatedAt:     createdAt,
	}

	if err := db.WithContext(ctx).Create(&entry).Error; err != nil {
		slog.Warn("Failed to record staff activity log",
			slog.String("action", entry.Action),
			slog.String("actor_id", entry.ActorID),
			slog.Any("error", err),
		)
		return
	}

	DefaultEventHub().PublishAdmin("staff_activity.created", orgID, map[string]any{
		"action":   entry.Action,
		"actor_id": entry.ActorID,
		"module":   entry.Module,
	})
}

// --- Query, Aggregation, and Streaming CSV Export ---

// StaffActivityPeriodInfo describes the resolved Asia/Jakarta reporting window.
type StaffActivityPeriodInfo struct {
	Mode     string `json:"mode"`
	FromDate string `json:"from_date"`
	ToDate   string `json:"to_date"`
	Label    string `json:"label"`
}

// StaffActivitySummary aggregates headline counters across the filtered window.
type StaffActivitySummary struct {
	TotalActions            int64 `json:"total_actions"`
	FeaturesShipped         int64 `json:"features_shipped"`
	EstimatesAndReviews     int64 `json:"estimates_and_reviews"`
	ConsultationsAndChanges int64 `json:"consultations_and_changes"`
	MaintenanceActions      int64 `json:"maintenance_actions"`
}

// StaffActivityDeveloperSummary aggregates per-developer counts computed in SQL.
type StaffActivityDeveloperSummary struct {
	ActorID              string `json:"actor_id"`
	ActorName            string `json:"actor_name"`
	ActorEmail           string `json:"actor_email"`
	ActorRole            string `json:"actor_role"`
	TotalActions         int64  `json:"total_actions"`
	FeaturesShipped      int64  `json:"features_shipped"`
	EstimatesConfirmed   int64  `json:"estimates_confirmed"`
	ReviewsSubmitted     int64  `json:"reviews_submitted"`
	ConsultationsHandled int64  `json:"consultations_handled"`
	MaintenanceActions   int64  `json:"maintenance_actions"`
}

// StaffActorOption populates the Admin developer filter dropdown.
type StaffActorOption struct {
	ID        string `json:"id"`
	Name      string `json:"name"`
	Email     string `json:"email"`
	StaffRole string `json:"staff_role"`
}

// StaffActivityItemView is a lean paginated log row with SQL-truncated previews.
type StaffActivityItemView struct {
	ID             string    `json:"id"`
	ActorID        string    `json:"actor_id"`
	ActorName      string    `json:"actor_name"`
	ActorEmail     string    `json:"actor_email"`
	ActorRole      string    `json:"actor_role"`
	OrgID          string    `json:"org_id"`
	OrgName        string    `json:"org_name"`
	Module         string    `json:"module"`
	Action         string    `json:"action"`
	ActionLabel    string    `json:"action_label"`
	ProjectRef     string    `json:"project_ref"`
	ProjectNumber  string    `json:"project_number"`
	ProjectTitle   string    `json:"project_title"`
	ItemRef        string    `json:"item_ref"`
	ItemTitle      string    `json:"item_title"`
	ItemKind       string    `json:"item_kind"`
	Priority       string    `json:"priority"`
	ContextPreview string    `json:"context_preview"`
	OutcomePreview string    `json:"outcome_preview"`
	CreatedAt      time.Time `json:"created_at"`
}

// StaffActivityListResult is the payload returned by GET /api/v1/staff/activity-logs.
type StaffActivityListResult struct {
	Period       StaffActivityPeriodInfo         `json:"period"`
	Summary      StaffActivitySummary            `json:"summary"`
	Developers   []StaffActivityDeveloperSummary `json:"developers"`
	StaffOptions []StaffActorOption              `json:"staff_options"`
	Items        []StaffActivityItemView         `json:"items"`
}

// StaffActivityFilter defines query filters for listing or exporting staff activity logs.
type StaffActivityFilter struct {
	Period   string
	From     string
	To       string
	ActorID  string
	Module   string
	Category string
	Query    string
	Page     int
	PerPage  int
}

var idMonthsFull = []string{
	"Januari", "Februari", "Maret", "April", "Mei", "Juni",
	"Juli", "Agustus", "September", "Oktober", "November", "Desember",
}

// ResolveActivityDateRange converts period presets or custom YYYY-MM-DD dates into UTC bounds
// aligned to Asia/Jakarta (WIB, UTC+7).
func ResolveActivityDateRange(period, fromStr, toStr string, now time.Time) (time.Time, time.Time, StaffActivityPeriodInfo) {
	wibNow := now.In(jakartaTZ)
	mode := strings.ToLower(strings.TrimSpace(period))

	startWIB := time.Date(wibNow.Year(), wibNow.Month(), 1, 0, 0, 0, 0, jakartaTZ)
	endExclusiveWIB := startWIB.AddDate(0, 1, 0)
	label := fmt.Sprintf("Bulan Ini (%s %d)", idMonthsFull[int(startWIB.Month())-1], startWIB.Year())

	switch mode {
	case "last_month":
		endExclusiveWIB = startWIB
		startWIB = startWIB.AddDate(0, -1, 0)
		label = fmt.Sprintf("Bulan Lalu (%s %d)", idMonthsFull[int(startWIB.Month())-1], startWIB.Year())
	case "this_year":
		startWIB = time.Date(wibNow.Year(), 1, 1, 0, 0, 0, 0, jakartaTZ)
		endExclusiveWIB = startWIB.AddDate(1, 0, 0)
		label = fmt.Sprintf("Tahun Ini (%d)", startWIB.Year())
	case "custom":
		fParsed, fErr := time.ParseInLocation("2006-01-02", strings.TrimSpace(fromStr), jakartaTZ)
		tParsed, tErr := time.ParseInLocation("2006-01-02", strings.TrimSpace(toStr), jakartaTZ)
		if fErr == nil && tErr == nil {
			if tParsed.Before(fParsed) {
				fParsed, tParsed = tParsed, fParsed
			}
			startWIB = fParsed
			endExclusiveWIB = tParsed.AddDate(0, 0, 1)
			label = fmt.Sprintf("%s s.d. %s", fParsed.Format("02 Jan 2006"), tParsed.Format("02 Jan 2006"))
		} else if fErr == nil {
			startWIB = fParsed
			endExclusiveWIB = fParsed.AddDate(0, 0, 1)
			label = fmt.Sprintf("Sejak %s", fParsed.Format("02 Jan 2006"))
		} else if tErr == nil {
			startWIB = time.Date(tParsed.Year(), tParsed.Month(), 1, 0, 0, 0, 0, jakartaTZ)
			endExclusiveWIB = tParsed.AddDate(0, 0, 1)
			label = fmt.Sprintf("%s s.d. %s", startWIB.Format("02 Jan 2006"), tParsed.Format("02 Jan 2006"))
		} else {
			mode = "this_month"
		}
	default:
		mode = "this_month"
	}

	lastInclusiveWIB := endExclusiveWIB.Add(-time.Second)
	info := StaffActivityPeriodInfo{
		Mode:     mode,
		FromDate: startWIB.Format("2006-01-02"),
		ToDate:   lastInclusiveWIB.Format("2006-01-02"),
		Label:    label,
	}
	return startWIB.UTC(), endExclusiveWIB.UTC(), info
}

func buildActivityWhereClause(fromUTC, toUTC time.Time, filter StaffActivityFilter, includeActorFilter bool) (string, []any) {
	clauses := []string{"created_at >= ? AND created_at < ?"}
	args := []any{fromUTC, toUTC}

	if includeActorFilter {
		if actorID := strings.TrimSpace(filter.ActorID); actorID != "" && actorID != "all" {
			clauses = append(clauses, "actor_id = ?")
			args = append(args, actorID)
		}
	}

	if mod := strings.TrimSpace(filter.Module); mod != "" && mod != "all" {
		clauses = append(clauses, "module = ?")
		args = append(args, mod)
	}

	switch strings.TrimSpace(filter.Category) {
	case "shipped":
		clauses = append(clauses, "action IN (?, ?, ?, ?, ?)")
		args = append(args, ActionFeatureShipped, ActionFeatureReopened, ActionAppTicketResolved, ActionAppUpdateLogged, ActionDeployActivated)
	case "accept_review":
		clauses = append(clauses, "action IN (?, ?, ?, ?, ?)")
		args = append(args, ActionRequestEstimateConfirmed, ActionRequestAcceptedPlanned, ActionRequestStartedActive, ActionRequestSubmittedReview, ActionRequestStatusChanged)
	case "consultation_scope":
		clauses = append(clauses, "action IN (?, ?, ?, ?, ?, ?, ?)")
		args = append(args,
			ActionConsultationClarification,
			ActionConsultationScheduled,
			ActionConsultationBriefSubmitted,
			ActionChangeRequestApproved,
			ActionChangeRequestRejected,
			ActionFeatureAdded,
			ActionFeatureStarted,
		)
	case "maintenance":
		clauses = append(clauses, "module = ?")
		args = append(args, ActivityModuleMaintenance)
	}

	if q := strings.TrimSpace(filter.Query); q != "" {
		like := "%" + strings.ToLower(q) + "%"
		clauses = append(clauses, "(LOWER(actor_name) LIKE ? OR LOWER(org_name) LIKE ? OR LOWER(project_number) LIKE ? OR LOWER(project_title) LIKE ? OR LOWER(item_title) LIKE ? OR LOWER(context_text) LIKE ? OR LOWER(outcome_note) LIKE ?)")
		args = append(args, like, like, like, like, like, like, like)
	}

	return strings.Join(clauses, " AND "), args
}

// SanitizeCSVCell neutralizes spreadsheet formula injection prefixes and normalizes line breaks.
func SanitizeCSVCell(s string) string {
	s = strings.ReplaceAll(s, "\r\n", "\n")
	s = strings.ReplaceAll(s, "\r", "\n")
	if s == "" {
		return s
	}
	switch s[0] {
	case '=', '+', '-', '@', '\t':
		return "'" + s
	}
	return s
}

// ListStaffActivityLogs returns SQL-aggregated summary, developer breakdown, and paginated lean logs.
func (s *Service) ListStaffActivityLogs(ctx context.Context, filter StaffActivityFilter) (*StaffActivityListResult, int64, error) {
	page := filter.Page
	if page < 1 {
		page = 1
	}
	perPage := filter.PerPage
	if perPage < 1 || perPage > 100 {
		perPage = 25
	}

	fromUTC, toUTC, periodInfo := ResolveActivityDateRange(filter.Period, filter.From, filter.To, time.Now())
	db := s.repo.DB().WithContext(ctx)

	whereAll, argsAll := buildActivityWhereClause(fromUTC, toUTC, filter, true)
	whereBreakdown, argsBreakdown := buildActivityWhereClause(fromUTC, toUTC, filter, false)

	var summary StaffActivitySummary
	summarySQL := `
		SELECT
			COUNT(*) AS total_actions,
			COALESCE(SUM(CASE WHEN action IN ('FEATURE_SHIPPED','APP_TICKET_RESOLVED','APP_UPDATE_LOGGED','DEPLOY_ACTIVATED') THEN 1 ELSE 0 END), 0) AS features_shipped,
			COALESCE(SUM(CASE WHEN action IN ('REQUEST_ESTIMATE_CONFIRMED','REQUEST_ACCEPTED_PLANNED','REQUEST_STARTED_ACTIVE','REQUEST_SUBMITTED_REVIEW','REQUEST_STATUS_CHANGED') THEN 1 ELSE 0 END), 0) AS estimates_and_reviews,
			COALESCE(SUM(CASE WHEN action IN ('CONSULTATION_CLARIFICATION_ASKED','CONSULTATION_SCHEDULED','CONSULTATION_BRIEF_SUBMITTED','CHANGE_REQUEST_APPROVED','CHANGE_REQUEST_REJECTED','FEATURE_ADDED','FEATURE_STARTED') THEN 1 ELSE 0 END), 0) AS consultations_and_changes,
			COALESCE(SUM(CASE WHEN module = 'maintenance' THEN 1 ELSE 0 END), 0) AS maintenance_actions
		FROM core_staff_activity_logs
		WHERE ` + whereAll
	if err := db.Raw(summarySQL, argsAll...).Scan(&summary).Error; err != nil {
		return nil, 0, err
	}

	var developers []StaffActivityDeveloperSummary
	devSQL := `
		SELECT
			actor_id,
			MAX(actor_name) AS actor_name,
			MAX(actor_email) AS actor_email,
			MAX(actor_role) AS actor_role,
			COUNT(*) AS total_actions,
			COALESCE(SUM(CASE WHEN action IN ('FEATURE_SHIPPED','APP_TICKET_RESOLVED','APP_UPDATE_LOGGED','DEPLOY_ACTIVATED') THEN 1 ELSE 0 END), 0) AS features_shipped,
			COALESCE(SUM(CASE WHEN action IN ('REQUEST_ESTIMATE_CONFIRMED','REQUEST_ACCEPTED_PLANNED') THEN 1 ELSE 0 END), 0) AS estimates_confirmed,
			COALESCE(SUM(CASE WHEN action = 'REQUEST_SUBMITTED_REVIEW' THEN 1 ELSE 0 END), 0) AS reviews_submitted,
			COALESCE(SUM(CASE WHEN action IN ('CONSULTATION_CLARIFICATION_ASKED','CONSULTATION_SCHEDULED','CONSULTATION_BRIEF_SUBMITTED','CHANGE_REQUEST_APPROVED','CHANGE_REQUEST_REJECTED') THEN 1 ELSE 0 END), 0) AS consultations_handled,
			COALESCE(SUM(CASE WHEN module = 'maintenance' THEN 1 ELSE 0 END), 0) AS maintenance_actions
		FROM core_staff_activity_logs
		WHERE ` + whereBreakdown + `
		GROUP BY actor_id
		ORDER BY features_shipped DESC, total_actions DESC, actor_name ASC`
	if err := db.Raw(devSQL, argsBreakdown...).Scan(&developers).Error; err != nil {
		return nil, 0, err
	}
	if developers == nil {
		developers = []StaffActivityDeveloperSummary{}
	}

	var staffOptions []StaffActorOption
	if err := db.Raw(`
		SELECT id, name, email, staff_role
		FROM core_users
		WHERE deleted_at IS NULL AND staff_role IN (?, ?)
		ORDER BY CASE WHEN staff_role = 'staff_engineer' THEN 0 ELSE 1 END ASC, name ASC`,
		StaffRoleEngineer, StaffRoleAdmin,
	).Scan(&staffOptions).Error; err != nil {
		return nil, 0, err
	}
	if staffOptions == nil {
		staffOptions = []StaffActorOption{}
	}

	var total int64
	countSQL := `SELECT COUNT(*) FROM core_staff_activity_logs WHERE ` + whereAll
	if err := db.Raw(countSQL, argsAll...).Scan(&total).Error; err != nil {
		return nil, 0, err
	}

	offset := (page - 1) * perPage
	type rawItem struct {
		ID             string    `gorm:"column:id"`
		ActorID        string    `gorm:"column:actor_id"`
		ActorName      string    `gorm:"column:actor_name"`
		ActorEmail     string    `gorm:"column:actor_email"`
		ActorRole      string    `gorm:"column:actor_role"`
		OrgID          string    `gorm:"column:org_id"`
		OrgName        string    `gorm:"column:org_name"`
		Module         string    `gorm:"column:module"`
		Action         string    `gorm:"column:action"`
		ProjectRef     string    `gorm:"column:project_ref"`
		ProjectNumber  string    `gorm:"column:project_number"`
		ProjectTitle   string    `gorm:"column:project_title"`
		ItemRef        string    `gorm:"column:item_ref"`
		ItemTitle      string    `gorm:"column:item_title"`
		ItemKind       string    `gorm:"column:item_kind"`
		Priority       string    `gorm:"column:priority"`
		ContextPreview string    `gorm:"column:context_preview"`
		OutcomePreview string    `gorm:"column:outcome_preview"`
		CreatedAt      time.Time `gorm:"column:created_at"`
	}
	var rawItems []rawItem
	listSQL := `
		SELECT
			id, actor_id, actor_name, actor_email, actor_role,
			org_id, org_name, module, action,
			project_ref, project_number, project_title,
			item_ref, item_title, item_kind, priority,
			LEFT(context_text, 240) AS context_preview,
			LEFT(outcome_note, 240) AS outcome_preview,
			created_at
		FROM core_staff_activity_logs
		WHERE ` + whereAll + `
		ORDER BY created_at DESC, id DESC
		LIMIT ? OFFSET ?`
	listArgs := append(append([]any{}, argsAll...), perPage, offset)
	if err := db.Raw(listSQL, listArgs...).Scan(&rawItems).Error; err != nil {
		return nil, 0, err
	}

	items := make([]StaffActivityItemView, 0, len(rawItems))
	for _, r := range rawItems {
		items = append(items, StaffActivityItemView{
			ID:             r.ID,
			ActorID:        r.ActorID,
			ActorName:      r.ActorName,
			ActorEmail:     r.ActorEmail,
			ActorRole:      r.ActorRole,
			OrgID:          r.OrgID,
			OrgName:        r.OrgName,
			Module:         r.Module,
			Action:         r.Action,
			ActionLabel:    HumanizeStaffActivityAction(r.Action),
			ProjectRef:     r.ProjectRef,
			ProjectNumber:  r.ProjectNumber,
			ProjectTitle:   r.ProjectTitle,
			ItemRef:        r.ItemRef,
			ItemTitle:      r.ItemTitle,
			ItemKind:       r.ItemKind,
			Priority:       r.Priority,
			ContextPreview: r.ContextPreview,
			OutcomePreview: r.OutcomePreview,
			CreatedAt:      r.CreatedAt,
		})
	}

	return &StaffActivityListResult{
		Period:       periodInfo,
		Summary:      summary,
		Developers:   developers,
		StaffOptions: staffOptions,
		Items:        items,
	}, total, nil
}

// StreamStaffActivityLogsCSV streams matching activity rows directly from a forward-only SQL cursor
// into the HTTP response writer with O(1) Go memory footprint.
func (s *Service) StreamStaffActivityLogsCSV(c *gin.Context, filter StaffActivityFilter) error {
	ctx := c.Request.Context()
	fromUTC, toUTC, periodInfo := ResolveActivityDateRange(filter.Period, filter.From, filter.To, time.Now())
	whereAll, argsAll := buildActivityWhereClause(fromUTC, toUTC, filter, true)

	querySQL := `
		SELECT
			created_at, actor_id, actor_name, actor_email, actor_role,
			module, action, org_id, org_name,
			project_number, project_title, priority,
			item_kind, item_title, context_text, outcome_note
		FROM core_staff_activity_logs
		WHERE ` + whereAll + `
		ORDER BY created_at ASC, id ASC
		LIMIT 100000`

	rows, err := s.repo.DB().WithContext(ctx).Raw(querySQL, argsAll...).Rows()
	if err != nil {
		return err
	}
	defer rows.Close()

	filename := fmt.Sprintf("gilabs-kontribusi-developer-%s-sd-%s.csv", periodInfo.FromDate, periodInfo.ToDate)
	c.Header("Content-Type", "text/csv; charset=utf-8")
	c.Header("Content-Disposition", fmt.Sprintf(`attachment; filename="%s"`, filename))
	c.Header("Cache-Control", "no-store")
	c.Header("X-Accel-Buffering", "no")
	c.Status(http.StatusOK)

	// UTF-8 BOM ensures Microsoft Excel and Google Sheets decode Indonesian characters properly.
	_, _ = c.Writer.Write([]byte{0xEF, 0xBB, 0xBF})

	csvWriter := csv.NewWriter(c.Writer)
	_ = csvWriter.Write([]string{
		"waktu_wib",
		"timestamp_utc",
		"developer_id",
		"developer_nama",
		"developer_email",
		"peran_staf",
		"modul",
		"kode_aksi",
		"label_aksi",
		"klien_org_id",
		"klien_nama",
		"nomor_project",
		"judul_project",
		"prioritas",
		"jenis_item",
		"judul_fitur_atau_item",
		"konteks_deskripsi_kerja",
		"catatan_hasil_developer",
	})

	rowCount := 0
	for rows.Next() {
		var (
			createdAt     time.Time
			actorID       string
			actorName     string
			actorEmail    string
			actorRole     string
			module        string
			action        string
			orgID         string
			orgName       string
			projectNumber string
			projectTitle  string
			priority      string
			itemKind      string
			itemTitle     string
			contextText   string
			outcomeNote   string
		)
		if err := rows.Scan(
			&createdAt, &actorID, &actorName, &actorEmail, &actorRole,
			&module, &action, &orgID, &orgName,
			&projectNumber, &projectTitle, &priority,
			&itemKind, &itemTitle, &contextText, &outcomeNote,
		); err != nil {
			return err
		}

		utcTime := createdAt.UTC()
		wibTime := utcTime.In(jakartaTZ)
		_ = csvWriter.Write([]string{
			SanitizeCSVCell(wibTime.Format("2006-01-02 15:04:05 WIB")),
			SanitizeCSVCell(utcTime.Format(time.RFC3339)),
			SanitizeCSVCell(actorID),
			SanitizeCSVCell(actorName),
			SanitizeCSVCell(actorEmail),
			SanitizeCSVCell(actorRole),
			SanitizeCSVCell(module),
			SanitizeCSVCell(action),
			SanitizeCSVCell(HumanizeStaffActivityAction(action)),
			SanitizeCSVCell(orgID),
			SanitizeCSVCell(orgName),
			SanitizeCSVCell(projectNumber),
			SanitizeCSVCell(projectTitle),
			SanitizeCSVCell(priority),
			SanitizeCSVCell(itemKind),
			SanitizeCSVCell(itemTitle),
			SanitizeCSVCell(contextText),
			SanitizeCSVCell(outcomeNote),
		})

		rowCount++
		if rowCount%100 == 0 {
			csvWriter.Flush()
			c.Writer.Flush()
		}
	}
	if err := rows.Err(); err != nil {
		return err
	}

	csvWriter.Flush()
	c.Writer.Flush()
	return csvWriter.Error()
}

// --- HTTP Handlers ---

func parseStaffActivityFilter(c *gin.Context) StaffActivityFilter {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ := strconv.Atoi(c.DefaultQuery("per_page", "25"))
	if page < 1 {
		page = 1
	}
	if perPage < 1 || perPage > 100 {
		perPage = 25
	}
	return StaffActivityFilter{
		Period:   c.DefaultQuery("period", "this_month"),
		From:     c.Query("from"),
		To:       c.Query("to"),
		ActorID:  c.DefaultQuery("actor_id", "all"),
		Module:   c.DefaultQuery("module", "all"),
		Category: c.DefaultQuery("category", "all"),
		Query:    c.Query("q"),
		Page:     page,
		PerPage:  perPage,
	}
}

// StaffListActivityLogs serves paginated developer contribution logs and SQL-aggregated summaries for admins.
func (h *Handler) StaffListActivityLogs(c *gin.Context) {
	filter := parseStaffActivityFilter(c)
	res, total, err := h.service.ListStaffActivityLogs(c.Request.Context(), filter)
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal memuat log kontribusi developer.",
			"Failed to load developer activity logs.",
			nil,
		)
		return
	}
	httpx.Ok(c, res, &httpx.Meta{
		Page:    filter.Page,
		PerPage: filter.PerPage,
		Total:   total,
	})
}

// StaffExportActivityLogsCSV streams filtered developer activity logs as an AI-ready CSV file.
func (h *Handler) StaffExportActivityLogsCSV(c *gin.Context) {
	filter := parseStaffActivityFilter(c)
	if err := h.service.StreamStaffActivityLogsCSV(c, filter); err != nil {
		if !c.Writer.Written() {
			httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
				"Gagal mengekspor log kontribusi developer.",
				"Failed to export developer activity logs.",
				nil,
			)
		}
	}
}
