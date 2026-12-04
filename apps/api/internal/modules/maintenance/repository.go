package maintenance

import (
	"context"
	"errors"
	"strings"
	"time"

	"gilabs.id/portal/api/internal/platform/db"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

var (
	ErrNotFound = errors.New("MAINTENANCE_NOT_FOUND")
)

type AppFilter struct {
	OrgID        string
	Query        string
	HealthStatus string
	ExpiringDays int
	Offset       int
	Limit        int
}

type DeployRequestFilter struct {
	OrgID  string
	Status string
	Offset int
	Limit  int
}

type AppTicketFilter struct {
	OrgID  string
	AppID  string
	Status string
	Offset int
	Limit  int
}

type Repository interface {
	DB() *gorm.DB

	// Apps
	CreateApp(ctx context.Context, tx *gorm.DB, app *App) error
	GetAppByID(ctx context.Context, orgID, id string) (*App, error)
	GetAppByIDForUpdate(ctx context.Context, tx *gorm.DB, orgID, id string) (*App, error)
	ListApps(ctx context.Context, filter AppFilter) ([]App, int64, error)
	UpdateApp(ctx context.Context, tx *gorm.DB, app *App) error
	CountClientSummary(ctx context.Context, orgID string) (*ClientSummary, error)
	CountStaffSummary(ctx context.Context) (*StaffSummary, error)
	CountActiveAppsByServerID(ctx context.Context, serverID string) (int64, error)
	CountActiveAppsByServerIDTx(ctx context.Context, tx *gorm.DB, serverID string) (int64, error)

	// Deploy Requests
	LockOrgRowForUpdate(ctx context.Context, tx *gorm.DB, orgID string) error
	CreateDeployRequest(ctx context.Context, req *DeployRequest) error
	CreateDeployRequestTx(ctx context.Context, tx *gorm.DB, req *DeployRequest) error
	GetDeployRequestByID(ctx context.Context, orgID, id string) (*DeployRequest, error)
	GetDeployRequestByIDForUpdate(ctx context.Context, tx *gorm.DB, orgID, id string) (*DeployRequest, error)
	FindOpenDeployRequestByRef(ctx context.Context, orgID, requestRef string) (*DeployRequest, error)
	FindOpenDeployRequestByRefForUpdate(ctx context.Context, tx *gorm.DB, orgID, requestRef string) (*DeployRequest, error)
	ListDeployRequests(ctx context.Context, filter DeployRequestFilter) ([]DeployRequest, int64, error)
	UpdateDeployRequest(ctx context.Context, tx *gorm.DB, req *DeployRequest) error

	// Update Logs
	CreateUpdateLog(ctx context.Context, tx *gorm.DB, logEntry *UpdateLog) error
	ListRecentUpdateLogsByAppIDs(ctx context.Context, appIDs []string, perAppLimit int) (map[string][]UpdateLog, error)
	ListUpdateLogsPaginated(ctx context.Context, orgID, appID string, offset, limit int) ([]UpdateLog, int64, error)
	CountMonthlySecurityUpdates(ctx context.Context, appIDs []string, sinceUTC time.Time) (map[string]int, error)

	// App Tickets (Client Issue / Change Requests)
	CreateAppTicket(ctx context.Context, ticket *AppTicket) error
	GetAppTicketByID(ctx context.Context, orgID, id string) (*AppTicket, error)
	GetAppTicketByIDForUpdate(ctx context.Context, tx *gorm.DB, orgID, id string) (*AppTicket, error)
	ListAppTickets(ctx context.Context, filter AppTicketFilter) ([]AppTicket, int64, error)
	UpdateAppTicket(ctx context.Context, tx *gorm.DB, ticket *AppTicket) error

	// Servers (VPS)
	CreateServer(ctx context.Context, srv *Server) error
	GetServerByID(ctx context.Context, id string) (*Server, error)
	GetServerByIDForUpdate(ctx context.Context, tx *gorm.DB, id string) (*Server, error)
	ListServers(ctx context.Context) ([]Server, error)
	ListServersMap(ctx context.Context, ids []string) (map[string]Server, error)
	ListHostedAppsByServerIDs(ctx context.Context, serverIDs []string) (map[string][]ServerHostedAppBrief, error)
	UpdateServer(ctx context.Context, srv *Server) error
	DeleteServer(ctx context.Context, id string) error
	DeleteServerTx(ctx context.Context, tx *gorm.DB, id string) error
}

type repository struct {
	db *gorm.DB
}

func NewRepository(gdb *gorm.DB) Repository {
	return &repository{db: gdb}
}

func (r *repository) DB() *gorm.DB {
	return r.db
}

func (r *repository) CreateApp(ctx context.Context, tx *gorm.DB, app *App) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Create(app).Error
}

func (r *repository) GetAppByID(ctx context.Context, orgID, id string) (*App, error) {
	return r.getAppByID(ctx, r.db, false, orgID, id)
}

func (r *repository) GetAppByIDForUpdate(ctx context.Context, tx *gorm.DB, orgID, id string) (*App, error) {
	return r.getAppByID(ctx, tx, true, orgID, id)
}

func (r *repository) getAppByID(ctx context.Context, gdb *gorm.DB, forUpdate bool, orgID, id string) (*App, error) {
	var app App
	q := gdb.WithContext(ctx).Model(&App{})
	if forUpdate {
		q = q.Clauses(clause.Locking{Strength: "UPDATE"})
	}
	if orgID != "" {
		q = q.Scopes(db.TenantScope(orgID))
	}
	if err := q.First(&app, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &app, nil
}

func (r *repository) ListApps(ctx context.Context, filter AppFilter) ([]App, int64, error) {
	var apps []App
	var total int64

	q := r.db.WithContext(ctx).Model(&App{})
	if filter.OrgID != "" {
		q = q.Scopes(db.TenantScope(filter.OrgID))
	}
	if filter.HealthStatus != "" && filter.HealthStatus != "all" {
		q = q.Where("health_status = ?", filter.HealthStatus)
	}
	if filter.Query != "" {
		like := "%" + strings.ToLower(strings.TrimSpace(filter.Query)) + "%"
		q = q.Where(
			"LOWER(name) LIKE ? OR LOWER(org_name_snapshot) LIKE ? OR LOWER(app_url) LIKE ? OR LOWER(stack) LIKE ?",
			like, like, like, like,
		)
	}
	if filter.ExpiringDays > 0 {
		cutoff := time.Now().UTC().AddDate(0, 0, filter.ExpiringDays).Format("2006-01-02")
		q = q.Where(
			"(ssl_expires_at IS NOT NULL AND ssl_expires_at <= ?) OR (domain_expires_at IS NOT NULL AND domain_expires_at <= ?)",
			cutoff, cutoff,
		)
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	limit := filter.Limit
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	offset := filter.Offset
	if offset < 0 {
		offset = 0
	}

	err := q.Order("CASE WHEN status = 'active' THEN 0 ELSE 1 END, updated_at DESC").
		Offset(offset).
		Limit(limit).
		Find(&apps).Error
	return apps, total, err
}

func (r *repository) UpdateApp(ctx context.Context, tx *gorm.DB, app *App) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Save(app).Error
}

func (r *repository) CountClientSummary(ctx context.Context, orgID string) (*ClientSummary, error) {
	var summary ClientSummary
	row := struct {
		ActiveAppsCount      int64 `gorm:"column:active_apps_count"`
		QuotedRequestsCount  int64 `gorm:"column:quoted_requests_count"`
		PendingRequestsCount int64 `gorm:"column:pending_requests_count"`
	}{}
	err := r.db.WithContext(ctx).Raw(`
		SELECT
			(SELECT COUNT(*) FROM mt_apps WHERE org_id = ? AND status = ?) AS active_apps_count,
			dr.quoted_requests_count,
			dr.pending_requests_count
		FROM (
			SELECT
				COUNT(*) FILTER (WHERE status = ?) AS quoted_requests_count,
				COUNT(*) FILTER (WHERE status IN (?, ?, ?)) AS pending_requests_count
			FROM mt_deploy_requests
			WHERE org_id = ?
		) dr`,
		orgID, AppStatusActive,
		DeployStatusQuoted,
		DeployStatusRequested, DeployStatusQuoted, DeployStatusApproved,
		orgID,
	).Scan(&row).Error
	if err != nil {
		return nil, err
	}
	summary.ActiveAppsCount = row.ActiveAppsCount
	summary.QuotedRequestsCount = row.QuotedRequestsCount
	summary.PendingRequestsCount = row.PendingRequestsCount
	return &summary, nil
}

func (r *repository) CountStaffSummary(ctx context.Context) (*StaffSummary, error) {
	var summary StaffSummary
	row := struct {
		TotalApps          int64 `gorm:"column:total_apps"`
		HealthyApps        int64 `gorm:"column:healthy_apps"`
		AttentionApps      int64 `gorm:"column:attention_apps"`
		PendingDeployCount int64 `gorm:"column:pending_deploy_count"`
		TotalServers       int64 `gorm:"column:total_servers"`
		HealthyServers     int64 `gorm:"column:healthy_servers"`
	}{}
	err := r.db.WithContext(ctx).Raw(`
		SELECT
			a.total_apps,
			a.healthy_apps,
			a.attention_apps,
			dr.pending_deploy_count,
			s.total_servers,
			s.healthy_servers
		FROM (
			SELECT
				COUNT(*) FILTER (WHERE status != ?) AS total_apps,
				COUNT(*) FILTER (WHERE status = ? AND health_status = ?) AS healthy_apps,
				COUNT(*) FILTER (WHERE status = ? AND health_status != ?) AS attention_apps
			FROM mt_apps
		) a,
		(
			SELECT COUNT(*) FILTER (WHERE status IN (?, ?)) AS pending_deploy_count
			FROM mt_deploy_requests
		) dr,
		(
			SELECT
				COUNT(*) AS total_servers,
				COUNT(*) FILTER (WHERE status = ?) AS healthy_servers
			FROM mt_servers
		) s`,
		AppStatusArchived,
		AppStatusActive, HealthHealthy,
		AppStatusActive, HealthHealthy,
		DeployStatusRequested, DeployStatusApproved,
		ServerStatusHealthy,
	).Scan(&row).Error
	if err != nil {
		return nil, err
	}
	summary.TotalApps = row.TotalApps
	summary.HealthyApps = row.HealthyApps
	summary.AttentionApps = row.AttentionApps
	summary.PendingDeployCount = row.PendingDeployCount
	summary.TotalServers = row.TotalServers
	summary.HealthyServers = row.HealthyServers
	return &summary, nil
}

func (r *repository) CountActiveAppsByServerID(ctx context.Context, serverID string) (int64, error) {
	return r.CountActiveAppsByServerIDTx(ctx, nil, serverID)
}

func (r *repository) CountActiveAppsByServerIDTx(ctx context.Context, tx *gorm.DB, serverID string) (int64, error) {
	target := r.db
	if tx != nil {
		target = tx
	}
	var count int64
	err := target.WithContext(ctx).
		Model(&App{}).
		Where("server_id = ? AND status != ?", serverID, AppStatusArchived).
		Count(&count).Error
	return count, err
}

func (r *repository) LockOrgRowForUpdate(ctx context.Context, tx *gorm.DB, orgID string) error {
	if orgID == "" || tx == nil {
		return nil
	}
	return tx.WithContext(ctx).Exec("SELECT id FROM core_orgs WHERE id = ? FOR UPDATE", orgID).Error
}

func (r *repository) CreateDeployRequest(ctx context.Context, req *DeployRequest) error {
	return r.CreateDeployRequestTx(ctx, nil, req)
}

func (r *repository) CreateDeployRequestTx(ctx context.Context, tx *gorm.DB, req *DeployRequest) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Create(req).Error
}

func (r *repository) GetDeployRequestByID(ctx context.Context, orgID, id string) (*DeployRequest, error) {
	return r.getDeployRequestByID(ctx, r.db, false, orgID, id)
}

func (r *repository) GetDeployRequestByIDForUpdate(ctx context.Context, tx *gorm.DB, orgID, id string) (*DeployRequest, error) {
	return r.getDeployRequestByID(ctx, tx, true, orgID, id)
}

func (r *repository) getDeployRequestByID(ctx context.Context, gdb *gorm.DB, forUpdate bool, orgID, id string) (*DeployRequest, error) {
	var req DeployRequest
	q := gdb.WithContext(ctx).Model(&DeployRequest{})
	if forUpdate {
		q = q.Clauses(clause.Locking{Strength: "UPDATE"})
	}
	if orgID != "" {
		q = q.Scopes(db.TenantScope(orgID))
	}
	if err := q.First(&req, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &req, nil
}

func (r *repository) FindOpenDeployRequestByRef(ctx context.Context, orgID, requestRef string) (*DeployRequest, error) {
	return r.findOpenDeployRequestByRef(ctx, r.db, false, orgID, requestRef)
}

func (r *repository) FindOpenDeployRequestByRefForUpdate(ctx context.Context, tx *gorm.DB, orgID, requestRef string) (*DeployRequest, error) {
	return r.findOpenDeployRequestByRef(ctx, tx, true, orgID, requestRef)
}

func (r *repository) findOpenDeployRequestByRef(ctx context.Context, gdb *gorm.DB, forUpdate bool, orgID, requestRef string) (*DeployRequest, error) {
	if strings.TrimSpace(requestRef) == "" {
		return nil, nil
	}
	var req DeployRequest
	q := gdb.WithContext(ctx).Scopes(db.TenantScope(orgID))
	if forUpdate {
		q = q.Clauses(clause.Locking{Strength: "UPDATE"})
	}
	err := q.
		Where("request_ref = ? AND status IN ?", requestRef, []string{DeployStatusRequested, DeployStatusQuoted, DeployStatusApproved, DeployStatusLive}).
		First(&req).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &req, nil
}

func (r *repository) ListDeployRequests(ctx context.Context, filter DeployRequestFilter) ([]DeployRequest, int64, error) {
	var items []DeployRequest
	var total int64

	q := r.db.WithContext(ctx).Model(&DeployRequest{})
	if filter.OrgID != "" {
		q = q.Scopes(db.TenantScope(filter.OrgID))
	}
	if filter.Status != "" && filter.Status != "all" {
		q = q.Where("status = ?", filter.Status)
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	limit := filter.Limit
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	offset := filter.Offset
	if offset < 0 {
		offset = 0
	}

	err := q.Order("CASE WHEN status IN ('requested','approved') THEN 0 WHEN status = 'quoted' THEN 1 ELSE 2 END, created_at DESC").
		Offset(offset).
		Limit(limit).
		Find(&items).Error
	return items, total, err
}

func (r *repository) UpdateDeployRequest(ctx context.Context, tx *gorm.DB, req *DeployRequest) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Save(req).Error
}

func (r *repository) CreateUpdateLog(ctx context.Context, tx *gorm.DB, logEntry *UpdateLog) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Create(logEntry).Error
}

func (r *repository) ListRecentUpdateLogsByAppIDs(ctx context.Context, appIDs []string, perAppLimit int) (map[string][]UpdateLog, error) {
	out := make(map[string][]UpdateLog)
	if len(appIDs) == 0 {
		return out, nil
	}
	if perAppLimit <= 0 {
		perAppLimit = 5
	}

	var rows []UpdateLog
	if err := r.db.WithContext(ctx).Raw(`
		SELECT id, org_id, app_id, kind, version_label, summary, actor_name, created_at
		FROM (
			SELECT id, org_id, app_id, kind, version_label, summary, actor_name, created_at,
				ROW_NUMBER() OVER (PARTITION BY app_id ORDER BY created_at DESC, id DESC) AS rn
			FROM mt_update_logs
			WHERE app_id IN ?
		) ranked
		WHERE rn <= ?
		ORDER BY created_at DESC, id DESC`,
		appIDs, perAppLimit,
	).Scan(&rows).Error; err != nil {
		return nil, err
	}

	for _, row := range rows {
		out[row.AppID] = append(out[row.AppID], row)
	}
	return out, nil
}

func (r *repository) CountMonthlySecurityUpdates(ctx context.Context, appIDs []string, sinceUTC time.Time) (map[string]int, error) {
	counts := make(map[string]int)
	if len(appIDs) == 0 {
		return counts, nil
	}

	var rows []struct {
		AppID string
		Cnt   int
	}
	err := r.db.WithContext(ctx).
		Model(&UpdateLog{}).
		Select("app_id, COUNT(*) AS cnt").
		Where("app_id IN ? AND kind = ? AND created_at >= ?", appIDs, UpdateKindSecurity, sinceUTC).
		Group("app_id").
		Scan(&rows).Error
	if err != nil {
		return nil, err
	}
	for _, r := range rows {
		counts[r.AppID] = r.Cnt
	}
	return counts, nil
}

func (r *repository) CreateServer(ctx context.Context, srv *Server) error {
	return r.db.WithContext(ctx).Create(srv).Error
}

func (r *repository) GetServerByID(ctx context.Context, id string) (*Server, error) {
	return r.getServerByID(ctx, r.db, false, id)
}

func (r *repository) GetServerByIDForUpdate(ctx context.Context, tx *gorm.DB, id string) (*Server, error) {
	return r.getServerByID(ctx, tx, true, id)
}

func (r *repository) getServerByID(ctx context.Context, gdb *gorm.DB, forUpdate bool, id string) (*Server, error) {
	var srv Server
	q := gdb.WithContext(ctx).Model(&Server{})
	if forUpdate {
		q = q.Clauses(clause.Locking{Strength: "UPDATE"})
	}
	if err := q.First(&srv, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &srv, nil
}

func (r *repository) ListServers(ctx context.Context) ([]Server, error) {
	var servers []Server
	err := r.db.WithContext(ctx).Order("name ASC").Find(&servers).Error
	return servers, err
}

func (r *repository) ListServersMap(ctx context.Context, ids []string) (map[string]Server, error) {
	out := make(map[string]Server)
	if len(ids) == 0 {
		return out, nil
	}
	var servers []Server
	if err := r.db.WithContext(ctx).Where("id IN ?", ids).Find(&servers).Error; err != nil {
		return nil, err
	}
	for _, s := range servers {
		out[s.ID] = s
	}
	return out, nil
}

func (r *repository) ListHostedAppsByServerIDs(ctx context.Context, serverIDs []string) (map[string][]ServerHostedAppBrief, error) {
	out := make(map[string][]ServerHostedAppBrief)
	if len(serverIDs) == 0 {
		return out, nil
	}
	var apps []App
	if err := r.db.WithContext(ctx).
		Where("server_id IN ? AND status != ?", serverIDs, AppStatusArchived).
		Order("name ASC").
		Find(&apps).Error; err != nil {
		return nil, err
	}
	for _, a := range apps {
		out[a.ServerID] = append(out[a.ServerID], ServerHostedAppBrief{
			ID:           a.ID,
			Name:         a.Name,
			OrgName:      a.OrgNameSnapshot,
			HealthStatus: a.HealthStatus,
		})
	}
	return out, nil
}

func (r *repository) UpdateServer(ctx context.Context, srv *Server) error {
	return r.db.WithContext(ctx).Save(srv).Error
}

func (r *repository) DeleteServer(ctx context.Context, id string) error {
	return r.DeleteServerTx(ctx, nil, id)
}

func (r *repository) DeleteServerTx(ctx context.Context, tx *gorm.DB, id string) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	res := target.WithContext(ctx).Delete(&Server{}, "id = ?", id)
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *repository) ListUpdateLogsPaginated(ctx context.Context, orgID, appID string, offset, limit int) ([]UpdateLog, int64, error) {
	var items []UpdateLog
	var total int64

	q := r.db.WithContext(ctx).Model(&UpdateLog{}).Where("app_id = ?", appID)
	if orgID != "" {
		q = q.Scopes(db.TenantScope(orgID))
	}
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if limit <= 0 {
		limit = 10
	}
	if limit > 50 {
		limit = 50
	}
	if err := q.Order("created_at DESC, id DESC").Offset(offset).Limit(limit).Find(&items).Error; err != nil {
		return nil, 0, err
	}
	return items, total, nil
}

func (r *repository) CreateAppTicket(ctx context.Context, ticket *AppTicket) error {
	return r.db.WithContext(ctx).Create(ticket).Error
}

func (r *repository) GetAppTicketByID(ctx context.Context, orgID, id string) (*AppTicket, error) {
	return r.getAppTicketByID(ctx, r.db, false, orgID, id)
}

func (r *repository) GetAppTicketByIDForUpdate(ctx context.Context, tx *gorm.DB, orgID, id string) (*AppTicket, error) {
	return r.getAppTicketByID(ctx, tx, true, orgID, id)
}

func (r *repository) getAppTicketByID(ctx context.Context, gdb *gorm.DB, forUpdate bool, orgID, id string) (*AppTicket, error) {
	var ticket AppTicket
	q := gdb.WithContext(ctx).Model(&AppTicket{})
	if forUpdate {
		q = q.Clauses(clause.Locking{Strength: "UPDATE"})
	}
	if orgID != "" {
		q = q.Scopes(db.TenantScope(orgID))
	}
	if err := q.First(&ticket, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &ticket, nil
}

func (r *repository) ListAppTickets(ctx context.Context, filter AppTicketFilter) ([]AppTicket, int64, error) {
	var items []AppTicket
	var total int64

	q := r.db.WithContext(ctx).Model(&AppTicket{})
	if filter.OrgID != "" {
		q = q.Scopes(db.TenantScope(filter.OrgID))
	}
	if filter.AppID != "" {
		q = q.Where("app_id = ?", filter.AppID)
	}
	if filter.Status != "" && filter.Status != "all" {
		q = q.Where("status = ?", filter.Status)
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
	if err := q.Order("created_at DESC, id DESC").Offset(filter.Offset).Limit(limit).Find(&items).Error; err != nil {
		return nil, 0, err
	}
	return items, total, nil
}

func (r *repository) UpdateAppTicket(ctx context.Context, tx *gorm.DB, ticket *AppTicket) error {
	target := r.db
	if tx != nil {
		target = tx
	}
	return target.WithContext(ctx).Save(ticket).Error
}
