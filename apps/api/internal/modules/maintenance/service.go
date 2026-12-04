package maintenance

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/platform/resilience"
	"github.com/google/uuid"
	"golang.org/x/sync/singleflight"
	"gorm.io/gorm"
)

var (
	ErrInvalidInput        = errors.New("INVALID_INPUT")
	ErrInvalidTransition   = errors.New("INVALID_STATUS_TRANSITION")
	ErrDuplicateDeployReq  = errors.New("DUPLICATE_DEPLOY_REQUEST")
	ErrReadinessIncomplete = errors.New("READINESS_CHECKLIST_INCOMPLETE")
	ErrInvoiceUnpaid       = errors.New("MAINTENANCE_INVOICE_UNPAID")
	ErrServerInUse         = errors.New("SERVER_HAS_ACTIVE_APPS")
	ErrOwnerRequired       = errors.New("CLIENT_OWNER_REQUIRED")
)

type Service struct {
	repo         Repository
	coreRepo     *core.Repository
	audit        *core.AuditRecorder
	approveGroup singleflight.Group
}

func NewService(repo Repository, coreRepo *core.Repository, audit *core.AuditRecorder) *Service {
	return &Service{
		repo:     repo,
		coreRepo: coreRepo,
		audit:    audit,
	}
}

func newUUID() string {
	id, err := uuid.NewV7()
	if err != nil {
		return uuid.NewString()
	}
	return id.String()
}

func parseOptionalDate(raw string) (*time.Time, error) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return nil, nil
	}
	if len(trimmed) < 10 {
		return nil, ErrInvalidInput
	}
	t, err := time.Parse("2006-01-02", trimmed[:10])
	if err != nil {
		return nil, ErrInvalidInput
	}
	return &t, nil
}

func jakartaMonthStartUTC(now time.Time) time.Time {
	loc := resilience.JakartaLocation()
	localNow := now.In(loc)
	startLocal := time.Date(localNow.Year(), localNow.Month(), 1, 0, 0, 0, 0, loc)
	return startLocal.UTC()
}

func (s *Service) resolveOrgName(ctx context.Context, orgID string) string {
	if s.coreRepo == nil || orgID == "" {
		return ""
	}
	org, err := s.coreRepo.FindOrgByID(ctx, orgID)
	if err != nil || org == nil {
		return ""
	}
	return org.Name
}

func normalizeHostingType(v string) string {
	switch strings.ToLower(strings.TrimSpace(v)) {
	case HostingTypeClient:
		return HostingTypeClient
	default:
		return HostingTypeGiLabs
	}
}

func normalizeTier(v string) string {
	switch strings.ToLower(strings.TrimSpace(v)) {
	case TierStatic:
		return TierStatic
	case TierStandard:
		return TierStandard
	case TierBusiness:
		return TierBusiness
	case TierCritical:
		return TierCritical
	default:
		return TierBasic
	}
}

func normalizeHealthStatus(v string) string {
	switch strings.ToLower(strings.TrimSpace(v)) {
	case HealthAttention:
		return HealthAttention
	case HealthIncident:
		return HealthIncident
	case HealthMaintenance:
		return HealthMaintenance
	default:
		return HealthHealthy
	}
}

func normalizeUptimeStatus(v string) string {
	switch strings.ToLower(strings.TrimSpace(v)) {
	case UptimeDegraded:
		return UptimeDegraded
	case UptimeDown:
		return UptimeDown
	case UptimeUnknown:
		return UptimeUnknown
	default:
		return UptimeUp
	}
}

func normalizeAppStatus(v string) string {
	switch strings.ToLower(strings.TrimSpace(v)) {
	case AppStatusPaused:
		return AppStatusPaused
	case AppStatusArchived:
		return AppStatusArchived
	default:
		return AppStatusActive
	}
}

func normalizeServerStatus(v string) string {
	switch strings.ToLower(strings.TrimSpace(v)) {
	case ServerStatusWarning:
		return ServerStatusWarning
	case ServerStatusMaintenance:
		return ServerStatusMaintenance
	case ServerStatusOffline:
		return ServerStatusOffline
	default:
		return ServerStatusHealthy
	}
}

func normalizeUpdateKind(v string) string {
	switch strings.ToLower(strings.TrimSpace(v)) {
	case UpdateKindFeature:
		return UpdateKindFeature
	case UpdateKindImprovement:
		return UpdateKindImprovement
	case UpdateKindBugfix:
		return UpdateKindBugfix
	case UpdateKindSecurity:
		return UpdateKindSecurity
	case UpdateKindVersion:
		return UpdateKindVersion
	case UpdateKindBackup:
		return UpdateKindBackup
	case UpdateKindSSL:
		return UpdateKindSSL
	case UpdateKindIncident:
		return UpdateKindIncident
	default:
		return ""
	}
}

func toClientAppView(app App, monthlySecCount int, updates []UpdateLog) ClientAppView {
	if updates == nil {
		updates = []UpdateLog{}
	}
	return ClientAppView{
		ID:                   app.ID,
		OrgID:                app.OrgID,
		RequestRef:           app.RequestRef,
		RequestTitleSnapshot: app.RequestTitleSnapshot,
		Name:                 app.Name,
		LogoURL:              app.LogoURL,
		AppURL:               app.AppURL,
		HostingType:          app.HostingType,
		Tier:                 app.Tier,
		MonthlyPriceIDR:      app.MonthlyPriceIDR,
		ThirdPartyCostIDR:    app.ThirdPartyCostIDR,
		IncludedHours:        app.IncludedHours,
		UsedHours:            app.UsedHours,
		CurrentVersion:       app.CurrentVersion,
		HealthStatus:         app.HealthStatus,
		UptimeStatus:         app.UptimeStatus,
		SecurityUpdatesMonth: monthlySecCount,
		LastSecurityUpdateAt: app.LastSecurityUpdateAt,
		LastDeployedAt:       app.LastDeployedAt,
		SSLExpiresAt:         app.SSLExpiresAt,
		DomainExpiresAt:      app.DomainExpiresAt,
		Status:               app.Status,
		RecentUpdates:        updates,
		CreatedAt:            app.CreatedAt,
		UpdatedAt:            app.UpdatedAt,
	}
}

func toClientDeployView(req DeployRequest, invoiceStatus string) ClientDeployRequestView {
	return ClientDeployRequestView{
		ID:                    req.ID,
		OrgID:                 req.OrgID,
		RequestRef:            req.RequestRef,
		RequestTitleSnapshot:  req.RequestTitleSnapshot,
		AppName:               req.AppName,
		HostingType:           req.HostingType,
		RequestedTier:         req.RequestedTier,
		RequestedSpec:         req.RequestedSpec,
		Domain:                req.Domain,
		TargetGoLiveDate:      req.TargetGoLiveDate,
		EmergencyContact:      req.EmergencyContact,
		ClientNote:            req.ClientNote,
		QuotedTier:            req.QuotedTier,
		SetupFeeIDR:           req.SetupFeeIDR,
		MonthlyPriceIDR:       req.MonthlyPriceIDR,
		ThirdPartyEstIDR:      req.ThirdPartyEstIDR,
		IncludedHours:         req.IncludedHours,
		StaffQuoteNote:        req.StaffQuoteNote,
		QuotedAt:              req.QuotedAt,
		QuotedByName:          req.QuotedByName,
		ApprovedAt:            req.ApprovedAt,
		InvoiceRef:            req.InvoiceRef,
		InvoiceNumberSnapshot: req.InvoiceNumberSnapshot,
		InvoiceStatus:         invoiceStatus,
		AppID:                 req.AppID,
		Status:                req.Status,
		CreatedAt:             req.CreatedAt,
		UpdatedAt:             req.UpdatedAt,
	}
}

// --- Summaries & Catalog ---

func (s *Service) GetClientSummary(ctx context.Context, orgID string) (*ClientSummary, error) {
	return s.repo.CountClientSummary(ctx, orgID)
}

func (s *Service) GetStaffSummary(ctx context.Context) (*StaffSummary, error) {
	return s.repo.CountStaffSummary(ctx)
}

// --- Client Apps ---

func (s *Service) ListClientApps(ctx context.Context, orgID string, offset, limit int) ([]ClientAppView, int64, error) {
	apps, total, err := s.repo.ListApps(ctx, AppFilter{OrgID: orgID, Offset: offset, Limit: limit})
	if err != nil {
		return nil, 0, err
	}

	appIDs := make([]string, len(apps))
	for i, a := range apps {
		appIDs[i] = a.ID
	}
	logsMap, err := s.repo.ListRecentUpdateLogsByAppIDs(ctx, appIDs, 5)
	if err != nil {
		return nil, 0, err
	}
	secCounts, err := s.repo.CountMonthlySecurityUpdates(ctx, appIDs, jakartaMonthStartUTC(time.Now().UTC()))
	if err != nil {
		return nil, 0, err
	}

	views := make([]ClientAppView, len(apps))
	for i, a := range apps {
		cnt := secCounts[a.ID]
		views[i] = toClientAppView(a, cnt, logsMap[a.ID])
	}
	return views, total, nil
}

func (s *Service) GetClientApp(ctx context.Context, orgID, id string) (*ClientAppView, error) {
	app, err := s.repo.GetAppByID(ctx, orgID, id)
	if err != nil {
		return nil, err
	}
	logsMap, err := s.repo.ListRecentUpdateLogsByAppIDs(ctx, []string{app.ID}, 50)
	if err != nil {
		return nil, err
	}
	secCounts, err := s.repo.CountMonthlySecurityUpdates(ctx, []string{app.ID}, jakartaMonthStartUTC(time.Now().UTC()))
	if err != nil {
		return nil, err
	}
	view := toClientAppView(*app, secCounts[app.ID], logsMap[app.ID])
	return &view, nil
}

// --- Client Deploy Requests ---

func (s *Service) ListClientDeployRequests(ctx context.Context, orgID string, offset, limit int) ([]ClientDeployRequestView, int64, error) {
	items, total, err := s.repo.ListDeployRequests(ctx, DeployRequestFilter{OrgID: orgID, Offset: offset, Limit: limit})
	if err != nil {
		return nil, 0, err
	}
	invRefs := make([]string, 0, len(items))
	for _, it := range items {
		if it.InvoiceRef != "" {
			invRefs = append(invRefs, it.InvoiceRef)
		}
	}
	statuses := core.CheckMaintenanceInvoiceStatuses(ctx, invRefs)
	views := make([]ClientDeployRequestView, len(items))
	for i, item := range items {
		invStatus := ""
		if item.InvoiceRef != "" {
			if st, ok := statuses[item.InvoiceRef]; ok {
				invStatus = st
			} else if len(statuses) == 0 {
				if st, err := core.CheckMaintenanceInvoiceStatus(ctx, item.OrgID, item.InvoiceRef); err == nil {
					invStatus = st
				}
			}
		}
		views[i] = toClientDeployView(item, invStatus)
	}
	return views, total, nil
}

func (s *Service) CreateDeployRequest(
	ctx context.Context,
	orgID, userID, actorName string,
	input CreateDeployRequestInput,
	ip, ua string,
) (*ClientDeployRequestView, error) {
	appName := strings.TrimSpace(input.AppName)
	if appName == "" {
		return nil, ErrInvalidInput
	}

	reqRef := strings.TrimSpace(input.RequestRef)
	goLiveDate, err := parseOptionalDate(input.TargetGoLiveDate)
	if err != nil {
		return nil, ErrInvalidInput
	}

	orgName := s.resolveOrgName(ctx, orgID)
	now := time.Now().UTC()

	reqTier := ""
	if strings.TrimSpace(input.RequestedTier) != "" {
		reqTier = normalizeTier(input.RequestedTier)
	}

	req := DeployRequest{
		ID:                   newUUID(),
		OrgID:                orgID,
		OrgNameSnapshot:      orgName,
		RequestRef:           reqRef,
		RequestTitleSnapshot: strings.TrimSpace(input.RequestTitleSnapshot),
		AppName:              appName,
		HostingType:          normalizeHostingType(input.HostingType),
		RequestedTier:        reqTier,
		RequestedSpec:        strings.TrimSpace(input.RequestedSpec),
		Domain:               strings.TrimSpace(input.Domain),
		TargetGoLiveDate:     goLiveDate,
		EmergencyContact:     strings.TrimSpace(input.EmergencyContact),
		ClientNote:           strings.TrimSpace(input.ClientNote),
		Status:               DeployStatusRequested,
		CreatedBy:            userID,
		CreatedAt:            now,
		UpdatedAt:            now,
	}

	if err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if reqRef != "" {
			if err := s.repo.LockOrgRowForUpdate(ctx, tx, orgID); err != nil {
				return err
			}
			existing, err := s.repo.FindOpenDeployRequestByRefForUpdate(ctx, tx, orgID, reqRef)
			if err != nil {
				return err
			}
			if existing != nil {
				return ErrDuplicateDeployReq
			}
		}
		if err := s.repo.CreateDeployRequestTx(ctx, tx, &req); err != nil {
			return err
		}
		if s.audit != nil {
			details, _ := json.Marshal(map[string]any{"app_name": appName, "request_ref": reqRef})
			_ = s.audit.Log(ctx, tx, &orgID, &userID, "MAINTENANCE_DEPLOY_REQUEST_CREATE", "deploy_request", req.ID, details, ip, ua)
		}
		return nil
	}); err != nil {
		return nil, err
	}

	core.EmitNotificationToStaff(ctx, s.repo.DB(), orgID, userID, false, core.EmitNotificationInput{
		OrgID:           orgID,
		OrgNameSnapshot: orgName,
		Category:        core.NotifCategoryMaintenance,
		GroupKey:        "maintenance:deploy:" + req.ID,
		Title:           "Pengajuan deploy baru: " + appName,
		BodyPreview:     fmt.Sprintf("%s mengajukan deploy & maintenance untuk %s.", orgName, appName),
		TargetURL:       "/apps",
		ActorName:       actorName,
	})
	core.EmitNotificationToOrgMembers(ctx, s.repo.DB(), orgID, "", core.EmitNotificationInput{
		OrgID:           orgID,
		OrgNameSnapshot: orgName,
		Category:        core.NotifCategoryMaintenance,
		GroupKey:        "maintenance:deploy:" + req.ID,
		Title:           "Pengajuan deploy diterima: " + appName,
		BodyPreview:     fmt.Sprintf("Pengajuan deploy %s sedang ditinjau tim GiLabs untuk penawaran paket.", appName),
		TargetURL:       "/apps",
		ActorName:       actorName,
		SkipEmail:       true,
	})
	core.DefaultEventHub().PublishOrgAndStaff(orgID, "maintenance.updated", map[string]any{"deploy_request_id": req.ID, "status": req.Status})

	view := toClientDeployView(req, "")
	return &view, nil
}

func (s *Service) ApproveDeployQuote(
	ctx context.Context,
	orgID, id, userID, payerEmail, actorName, clientRole, staffRole, ip, ua string,
) (*ApproveDeployResponse, error) {
	if staffRole == "" && clientRole != core.RoleClientOwner {
		return nil, ErrOwnerRequired
	}

	val, err, _ := s.approveGroup.Do(orgID+":"+id, func() (any, error) {
		req, err := s.repo.GetDeployRequestByID(ctx, orgID, id)
		if err != nil {
			return nil, err
		}
		if req.Status == DeployStatusApproved && req.InvoiceRef != "" {
			invStatus, _ := core.CheckMaintenanceInvoiceStatus(ctx, req.OrgID, req.InvoiceRef)
			view := toClientDeployView(*req, invStatus)
			return &ApproveDeployResponse{
				DeployRequest: &view,
				InvoiceID:     req.InvoiceRef,
				InvoiceNumber: req.InvoiceNumberSnapshot,
			}, nil
		}
		if req.Status != DeployStatusQuoted {
			return nil, ErrInvalidTransition
		}

		if _, ok := resilience.CheckedAddInt64(req.SetupFeeIDR, req.MonthlyPriceIDR); !ok {
			return nil, ErrInvalidInput
		}

		tierSpec, _ := FindTierSpec(req.QuotedTier)
		tierLabel := tierSpec.Name
		if tierLabel == "" {
			tierLabel = req.QuotedTier
		}

		var invoiceItems []core.MaintenanceInvoiceItem
		if req.SetupFeeIDR > 0 {
			invoiceItems = append(invoiceItems, core.MaintenanceInvoiceItem{
				Description: fmt.Sprintf("Biaya Setup & Deploy: %s", req.AppName),
				Qty:         1,
				UnitPrice:   req.SetupFeeIDR,
			})
		}
		if req.MonthlyPriceIDR > 0 {
			invoiceItems = append(invoiceItems, core.MaintenanceInvoiceItem{
				Description: fmt.Sprintf("Maintenance Paket %s: %s (1 Bulan)", tierLabel, req.AppName),
				Qty:         1,
				UnitPrice:   req.MonthlyPriceIDR,
			})
		}
		if len(invoiceItems) == 0 {
			invoiceItems = append(invoiceItems, core.MaintenanceInvoiceItem{
				Description: fmt.Sprintf("Aktivasi Deploy & Maintenance: %s", req.AppName),
				Qty:         1,
				UnitPrice:   0,
			})
		}

		invRes, err := core.IssueMaintenanceInvoice(ctx, orgID, payerEmail, userID, ip, ua, invoiceItems)
		if err != nil {
			return nil, fmt.Errorf("issuing maintenance invoice: %w", err)
		}

		var (
			updated           *DeployRequest
			alreadyTransition bool
		)
		if err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
			locked, err := s.repo.GetDeployRequestByIDForUpdate(ctx, tx, orgID, id)
			if err != nil {
				return err
			}
			if locked.Status == DeployStatusApproved && locked.InvoiceRef != "" {
				alreadyTransition = true
				updated = locked
				return nil
			}
			if locked.Status != DeployStatusQuoted {
				return ErrInvalidTransition
			}

			now := time.Now().UTC()
			locked.Status = DeployStatusApproved
			locked.ApprovedAt = &now
			locked.UpdatedAt = now
			if invRes != nil {
				locked.InvoiceRef = invRes.InvoiceID
				locked.InvoiceNumberSnapshot = invRes.InvoiceNumber
			}

			if err := s.repo.UpdateDeployRequest(ctx, tx, locked); err != nil {
				return err
			}
			if s.audit != nil {
				details, _ := json.Marshal(map[string]any{"invoice_ref": locked.InvoiceRef, "invoice_number": locked.InvoiceNumberSnapshot})
				_ = s.audit.Log(ctx, tx, &orgID, &userID, "MAINTENANCE_DEPLOY_APPROVE", "deploy_request", locked.ID, details, ip, ua)
			}
			updated = locked
			return nil
		}); err != nil {
			return nil, err
		}

		if !alreadyTransition && updated != nil {
			core.EmitNotificationToStaff(ctx, s.repo.DB(), orgID, userID, false, core.EmitNotificationInput{
				OrgID:           orgID,
				OrgNameSnapshot: updated.OrgNameSnapshot,
				Category:        core.NotifCategoryMaintenance,
				GroupKey:        "maintenance:deploy:" + updated.ID,
				Title:           "Penawaran deploy disetujui: " + updated.AppName,
				BodyPreview:     fmt.Sprintf("Klien menyetujui paket %s. Tagihan %s diterbitkan.", tierLabel, updated.InvoiceNumberSnapshot),
				TargetURL:       "/apps",
				ActorName:       actorName,
			})
			core.DefaultEventHub().PublishOrgAndStaff(orgID, "maintenance.updated", map[string]any{"deploy_request_id": updated.ID, "status": updated.Status})
		}

		invStatus := ""
		if invRes != nil {
			invStatus = invRes.Status
		} else if updated.InvoiceRef != "" {
			invStatus, _ = core.CheckMaintenanceInvoiceStatus(ctx, updated.OrgID, updated.InvoiceRef)
		}
		view := toClientDeployView(*updated, invStatus)
		resp := &ApproveDeployResponse{DeployRequest: &view}
		if invRes != nil {
			resp.InvoiceID = invRes.InvoiceID
			resp.InvoiceNumber = invRes.InvoiceNumber
			resp.PaymentURL = invRes.PaymentURL
		} else if updated.InvoiceRef != "" {
			resp.InvoiceID = updated.InvoiceRef
			resp.InvoiceNumber = updated.InvoiceNumberSnapshot
		}
		return resp, nil
	})
	if err != nil {
		return nil, err
	}
	return val.(*ApproveDeployResponse), nil
}

func (s *Service) CancelDeployRequest(ctx context.Context, orgID, id, userID, ip, ua string) (*ClientDeployRequestView, error) {
	req, err := s.repo.GetDeployRequestByID(ctx, orgID, id)
	if err != nil {
		return nil, err
	}
	if req.Status != DeployStatusRequested && req.Status != DeployStatusQuoted {
		return nil, ErrInvalidTransition
	}

	req.Status = DeployStatusCancelled
	req.UpdatedAt = time.Now().UTC()
	if err := s.repo.UpdateDeployRequest(ctx, nil, req); err != nil {
		return nil, err
	}

	if s.audit != nil {
		_ = s.audit.Log(ctx, nil, &orgID, &userID, "MAINTENANCE_DEPLOY_CANCEL", "deploy_request", req.ID, nil, ip, ua)
	}
	core.DefaultEventHub().PublishOrgAndStaff(orgID, "maintenance.updated", map[string]any{"deploy_request_id": req.ID, "status": req.Status})

	view := toClientDeployView(*req, "")
	return &view, nil
}

// --- Staff Apps ---

func (s *Service) ListStaffApps(ctx context.Context, filter AppFilter) ([]StaffAppView, int64, error) {
	apps, total, err := s.repo.ListApps(ctx, filter)
	if err != nil {
		return nil, 0, err
	}

	appIDs := make([]string, len(apps))
	serverIDSet := make(map[string]struct{})
	for i, a := range apps {
		appIDs[i] = a.ID
		if a.ServerID != "" {
			serverIDSet[a.ServerID] = struct{}{}
		}
	}
	serverIDs := make([]string, 0, len(serverIDSet))
	for sid := range serverIDSet {
		serverIDs = append(serverIDs, sid)
	}

	serversMap, err := s.repo.ListServersMap(ctx, serverIDs)
	if err != nil {
		return nil, 0, err
	}
	logsMap, err := s.repo.ListRecentUpdateLogsByAppIDs(ctx, appIDs, 5)
	if err != nil {
		return nil, 0, err
	}
	secCounts, err := s.repo.CountMonthlySecurityUpdates(ctx, appIDs, jakartaMonthStartUTC(time.Now().UTC()))
	if err != nil {
		return nil, 0, err
	}

	views := make([]StaffAppView, len(apps))
	for i, a := range apps {
		a.SecurityUpdatesMonth = secCounts[a.ID]
		updates := logsMap[a.ID]
		if updates == nil {
			updates = []UpdateLog{}
		}
		v := StaffAppView{
			App:           a,
			RecentUpdates: updates,
		}
		if srv, ok := serversMap[a.ServerID]; ok {
			v.ServerName = srv.Name
			v.ServerIP = srv.IPAddress
		}
		views[i] = v
	}
	return views, total, nil
}

func (s *Service) GetStaffApp(ctx context.Context, id string) (*StaffAppView, error) {
	app, err := s.repo.GetAppByID(ctx, "", id)
	if err != nil {
		return nil, err
	}
	logsMap, err := s.repo.ListRecentUpdateLogsByAppIDs(ctx, []string{app.ID}, 50)
	if err != nil {
		return nil, err
	}
	secCounts, err := s.repo.CountMonthlySecurityUpdates(ctx, []string{app.ID}, jakartaMonthStartUTC(time.Now().UTC()))
	if err != nil {
		return nil, err
	}
	app.SecurityUpdatesMonth = secCounts[app.ID]
	updates := logsMap[app.ID]
	if updates == nil {
		updates = []UpdateLog{}
	}
	view := StaffAppView{
		App:           *app,
		RecentUpdates: updates,
	}
	if app.ServerID != "" {
		if srv, err := s.repo.GetServerByID(ctx, app.ServerID); err == nil {
			view.ServerName = srv.Name
			view.ServerIP = srv.IPAddress
		}
	}
	return &view, nil
}

func (s *Service) CreateStaffApp(ctx context.Context, staffID string, input CreateAppInput, ip, ua string) (*StaffAppView, error) {
	name := strings.TrimSpace(input.Name)
	orgID := strings.TrimSpace(input.OrgID)
	if name == "" || orgID == "" {
		return nil, ErrInvalidInput
	}

	orgName := s.resolveOrgName(ctx, orgID)
	if orgName == "" {
		return nil, ErrInvalidInput
	}

	if strings.TrimSpace(input.ServerID) != "" {
		if _, err := s.repo.GetServerByID(ctx, strings.TrimSpace(input.ServerID)); err != nil {
			return nil, ErrInvalidInput
		}
	}

	sslDate, err := parseOptionalDate(input.SSLExpiresAt)
	if err != nil {
		return nil, ErrInvalidInput
	}
	domDate, err := parseOptionalDate(input.DomainExpiresAt)
	if err != nil {
		return nil, ErrInvalidInput
	}

	tier := normalizeTier(input.Tier)
	spec, _ := FindTierSpec(tier)
	monthlyPrice := spec.DefaultMonthly
	if input.MonthlyPriceIDR != nil && *input.MonthlyPriceIDR >= 0 {
		monthlyPrice = *input.MonthlyPriceIDR
	}
	includedHours := spec.IncludedHours
	if input.IncludedHours != nil && *input.IncludedHours >= 0 {
		includedHours = *input.IncludedHours
	}
	var thirdParty int64
	if input.ThirdPartyCostIDR != nil && *input.ThirdPartyCostIDR >= 0 {
		thirdParty = *input.ThirdPartyCostIDR
	}
	curVer := strings.TrimSpace(input.CurrentVersion)
	if curVer == "" {
		curVer = "v1.0.0"
	}

	now := time.Now().UTC()
	app := App{
		ID:                   newUUID(),
		OrgID:                orgID,
		OrgNameSnapshot:      orgName,
		RequestRef:           strings.TrimSpace(input.RequestRef),
		RequestTitleSnapshot: strings.TrimSpace(input.RequestTitle),
		ServerID:             strings.TrimSpace(input.ServerID),
		Name:                 name,
		LogoURL:              strings.TrimSpace(input.LogoURL),
		AppURL:               strings.TrimSpace(input.AppURL),
		RepoURL:              strings.TrimSpace(input.RepoURL),
		Stack:                strings.TrimSpace(input.Stack),
		HostingType:          normalizeHostingType(input.HostingType),
		Tier:                 tier,
		MonthlyPriceIDR:      monthlyPrice,
		ThirdPartyCostIDR:    thirdParty,
		IncludedHours:        includedHours,
		UsedHours:            0,
		CurrentVersion:       curVer,
		LatestVersion:        strings.TrimSpace(input.LatestVersion),
		HealthStatus:         normalizeHealthStatus(input.HealthStatus),
		UptimeStatus:         normalizeUptimeStatus(input.UptimeStatus),
		LastDeployedAt:       &now,
		SSLExpiresAt:         sslDate,
		DomainExpiresAt:      domDate,
		Status:               AppStatusActive,
		Notes:                strings.TrimSpace(input.Notes),
		CreatedAt:            now,
		UpdatedAt:            now,
	}

	if err := s.repo.CreateApp(ctx, nil, &app); err != nil {
		return nil, err
	}

	if s.audit != nil {
		details, _ := json.Marshal(map[string]any{"name": app.Name, "tier": app.Tier})
		_ = s.audit.Log(ctx, nil, &orgID, &staffID, "MAINTENANCE_APP_CREATE", "app", app.ID, details, ip, ua)
	}
	core.DefaultEventHub().PublishOrgAndStaff(orgID, "maintenance.updated", map[string]any{"app_id": app.ID})

	view := StaffAppView{App: app, RecentUpdates: []UpdateLog{}}
	if app.ServerID != "" {
		if srv, err := s.repo.GetServerByID(ctx, app.ServerID); err == nil {
			view.ServerName = srv.Name
			view.ServerIP = srv.IPAddress
		}
	}
	return &view, nil
}

func (s *Service) UpdateStaffApp(ctx context.Context, id, staffID string, input UpdateAppInput, ip, ua string) (*StaffAppView, error) {
	app, err := s.repo.GetAppByID(ctx, "", id)
	if err != nil {
		return nil, err
	}

	if input.ServerID != nil {
		sid := strings.TrimSpace(*input.ServerID)
		if sid != "" {
			if _, err := s.repo.GetServerByID(ctx, sid); err != nil {
				return nil, ErrInvalidInput
			}
		}
		app.ServerID = sid
	}
	if input.Name != nil && strings.TrimSpace(*input.Name) != "" {
		app.Name = strings.TrimSpace(*input.Name)
	}
	if input.LogoURL != nil {
		app.LogoURL = strings.TrimSpace(*input.LogoURL)
	}
	if input.AppURL != nil {
		app.AppURL = strings.TrimSpace(*input.AppURL)
	}
	if input.RepoURL != nil {
		app.RepoURL = strings.TrimSpace(*input.RepoURL)
	}
	if input.Stack != nil {
		app.Stack = strings.TrimSpace(*input.Stack)
	}
	if input.HostingType != nil {
		app.HostingType = normalizeHostingType(*input.HostingType)
	}
	if input.Tier != nil {
		app.Tier = normalizeTier(*input.Tier)
	}
	if input.MonthlyPriceIDR != nil && *input.MonthlyPriceIDR >= 0 {
		app.MonthlyPriceIDR = *input.MonthlyPriceIDR
	}
	if input.ThirdPartyCostIDR != nil && *input.ThirdPartyCostIDR >= 0 {
		app.ThirdPartyCostIDR = *input.ThirdPartyCostIDR
	}
	if input.IncludedHours != nil && *input.IncludedHours >= 0 {
		app.IncludedHours = *input.IncludedHours
	}
	if input.UsedHours != nil && *input.UsedHours >= 0 {
		app.UsedHours = *input.UsedHours
	}
	if input.CurrentVersion != nil && strings.TrimSpace(*input.CurrentVersion) != "" {
		app.CurrentVersion = strings.TrimSpace(*input.CurrentVersion)
	}
	if input.LatestVersion != nil {
		app.LatestVersion = strings.TrimSpace(*input.LatestVersion)
	}
	if input.HealthStatus != nil {
		app.HealthStatus = normalizeHealthStatus(*input.HealthStatus)
	}
	if input.UptimeStatus != nil {
		app.UptimeStatus = normalizeUptimeStatus(*input.UptimeStatus)
	}
	if input.SSLExpiresAt != nil {
		d, err := parseOptionalDate(*input.SSLExpiresAt)
		if err != nil {
			return nil, ErrInvalidInput
		}
		app.SSLExpiresAt = d
	}
	if input.DomainExpiresAt != nil {
		d, err := parseOptionalDate(*input.DomainExpiresAt)
		if err != nil {
			return nil, ErrInvalidInput
		}
		app.DomainExpiresAt = d
	}
	if input.Status != nil {
		app.Status = normalizeAppStatus(*input.Status)
	}
	if input.Notes != nil {
		app.Notes = strings.TrimSpace(*input.Notes)
	}
	app.UpdatedAt = time.Now().UTC()

	if err := s.repo.UpdateApp(ctx, nil, app); err != nil {
		return nil, err
	}

	if s.audit != nil {
		details, _ := json.Marshal(map[string]any{"health_status": app.HealthStatus, "status": app.Status})
		_ = s.audit.Log(ctx, nil, &app.OrgID, &staffID, "MAINTENANCE_APP_UPDATE", "app", app.ID, details, ip, ua)
	}
	core.DefaultEventHub().PublishOrgAndStaff(app.OrgID, "maintenance.updated", map[string]any{"app_id": app.ID})

	logsMap, _ := s.repo.ListRecentUpdateLogsByAppIDs(ctx, []string{app.ID}, 5)
	secCounts, _ := s.repo.CountMonthlySecurityUpdates(ctx, []string{app.ID}, jakartaMonthStartUTC(time.Now().UTC()))
	app.SecurityUpdatesMonth = secCounts[app.ID]
	view := StaffAppView{App: *app, RecentUpdates: logsMap[app.ID]}
	if view.RecentUpdates == nil {
		view.RecentUpdates = []UpdateLog{}
	}
	if app.ServerID != "" {
		if srv, err := s.repo.GetServerByID(ctx, app.ServerID); err == nil {
			view.ServerName = srv.Name
			view.ServerIP = srv.IPAddress
		}
	}
	return &view, nil
}

func (s *Service) LogAppUpdate(
	ctx context.Context,
	appID, staffID, actorName string,
	input CreateUpdateLogInput,
	ip, ua string,
) (*UpdateLog, error) {
	kind := normalizeUpdateKind(input.Kind)
	summary := strings.TrimSpace(input.Summary)
	if kind == "" || summary == "" {
		return nil, ErrInvalidInput
	}

	app, err := s.repo.GetAppByID(ctx, "", appID)
	if err != nil {
		return nil, err
	}

	now := time.Now().UTC()
	logEntry := UpdateLog{
		ID:           newUUID(),
		OrgID:        app.OrgID,
		AppID:        app.ID,
		Kind:         kind,
		VersionLabel: strings.TrimSpace(input.VersionLabel),
		Summary:      summary,
		ActorName:    actorName,
		CreatedAt:    now,
	}

	err = s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := s.repo.CreateUpdateLog(ctx, tx, &logEntry); err != nil {
			return err
		}

		switch kind {
		case UpdateKindSecurity:
			app.LastSecurityUpdateAt = &now
			if logEntry.VersionLabel != "" {
				app.CurrentVersion = logEntry.VersionLabel
			}
		case UpdateKindVersion, UpdateKindFeature, UpdateKindImprovement, UpdateKindBugfix:
			if logEntry.VersionLabel != "" {
				app.CurrentVersion = logEntry.VersionLabel
			}
			app.LastDeployedAt = &now
		case UpdateKindBackup:
			app.LastBackupAt = &now
		}
		app.UpdatedAt = now

		if err := s.repo.UpdateApp(ctx, tx, app); err != nil {
			return err
		}

		if s.audit != nil {
			details, _ := json.Marshal(map[string]any{"kind": kind, "version_label": logEntry.VersionLabel})
			_ = s.audit.Log(ctx, tx, &app.OrgID, &staffID, "MAINTENANCE_LOG_CREATE", "app", app.ID, details, ip, ua)
		}
		return nil
	})
	if err != nil {
		return nil, err
	}

	// Sync security_updates_month cache on app row
	if secCounts, err := s.repo.CountMonthlySecurityUpdates(ctx, []string{app.ID}, jakartaMonthStartUTC(now)); err == nil {
		app.SecurityUpdatesMonth = secCounts[app.ID]
		_ = s.repo.UpdateApp(ctx, nil, app)
	}

	core.EmitNotificationToOrgMembers(ctx, s.repo.DB(), app.OrgID, staffID, core.EmitNotificationInput{
		OrgID:           app.OrgID,
		OrgNameSnapshot: app.OrgNameSnapshot,
		Category:        core.NotifCategoryMaintenance,
		GroupKey:        "maintenance:app:" + app.ID,
		Title:           "Pembaruan aplikasi: " + app.Name,
		BodyPreview:     summary,
		TargetURL:       "/apps",
		ActorName:       actorName,
		SkipEmail:       true,
	})
	core.DefaultEventHub().PublishOrgAndStaff(app.OrgID, "maintenance.updated", map[string]any{"app_id": app.ID})

	actor := core.ResolveStaffActor(ctx, staffID, actorName)
	updateItemTitle := kind
	if logEntry.VersionLabel != "" {
		updateItemTitle = kind + " " + logEntry.VersionLabel
	}
	core.RecordStaffActivity(ctx, s.repo.DB(), core.RecordStaffActivityInput{
		ActorID:      actor.ID,
		ActorName:    actor.Name,
		ActorEmail:   actor.Email,
		ActorRole:    actor.Role,
		OrgID:        app.OrgID,
		OrgName:      app.OrgNameSnapshot,
		Module:       core.ActivityModuleMaintenance,
		Action:       core.ActionAppUpdateLogged,
		ProjectRef:   app.ID,
		ProjectTitle: app.Name,
		ItemRef:      logEntry.ID,
		ItemTitle:    updateItemTitle,
		ItemKind:     kind,
		ContextText:  app.Notes,
		OutcomeNote:  summary,
	})

	return &logEntry, nil
}

// --- Staff Deploy Requests ---

func (s *Service) ListStaffDeployRequests(ctx context.Context, filter DeployRequestFilter) ([]StaffDeployRequestView, int64, error) {
	items, total, err := s.repo.ListDeployRequests(ctx, filter)
	if err != nil {
		return nil, 0, err
	}

	invRefs := make([]string, 0, len(items))
	serverIDs := make([]string, 0)
	for _, it := range items {
		if it.ServerID != "" {
			serverIDs = append(serverIDs, it.ServerID)
		}
		if it.InvoiceRef != "" {
			invRefs = append(invRefs, it.InvoiceRef)
		}
	}
	serversMap, _ := s.repo.ListServersMap(ctx, serverIDs)
	statuses := core.CheckMaintenanceInvoiceStatuses(ctx, invRefs)

	views := make([]StaffDeployRequestView, len(items))
	for i, it := range items {
		invStatus := ""
		if it.InvoiceRef != "" {
			if st, ok := statuses[it.InvoiceRef]; ok {
				invStatus = st
			} else if len(statuses) == 0 {
				if st, err := core.CheckMaintenanceInvoiceStatus(ctx, it.OrgID, it.InvoiceRef); err == nil {
					invStatus = st
				}
			}
		}
		srvName := ""
		if srv, ok := serversMap[it.ServerID]; ok {
			srvName = srv.Name
		}
		views[i] = StaffDeployRequestView{
			DeployRequest: it,
			InvoiceStatus: invStatus,
			ServerName:    srvName,
		}
	}
	return views, total, nil
}

func (s *Service) UpdateDeployReadiness(ctx context.Context, id, staffID string, input UpdateReadinessInput, ip, ua string) (*StaffDeployRequestView, error) {
	req, err := s.repo.GetDeployRequestByID(ctx, "", id)
	if err != nil {
		return nil, err
	}

	if input.ReadyBackup != nil {
		req.ReadyBackup = *input.ReadyBackup
	}
	if input.ReadyMonitoring != nil {
		req.ReadyMonitoring = *input.ReadyMonitoring
	}
	if input.ReadySecurity != nil {
		req.ReadySecurity = *input.ReadySecurity
	}
	if input.ReadyDocs != nil {
		req.ReadyDocs = *input.ReadyDocs
	}
	if input.Assessment != nil {
		req.Assessment = ComputeComplexityRecommendation(*input.Assessment)
	}
	req.UpdatedAt = time.Now().UTC()

	if err := s.repo.UpdateDeployRequest(ctx, nil, req); err != nil {
		return nil, err
	}

	if s.audit != nil {
		_ = s.audit.Log(ctx, nil, &req.OrgID, &staffID, "MAINTENANCE_DEPLOY_READINESS", "deploy_request", req.ID, nil, ip, ua)
	}
	core.DefaultEventHub().PublishOrgAndStaff(req.OrgID, "maintenance.updated", map[string]any{"deploy_request_id": req.ID})

	invStatus := ""
	if req.InvoiceRef != "" {
		invStatus, _ = core.CheckMaintenanceInvoiceStatus(ctx, req.OrgID, req.InvoiceRef)
	}
	return &StaffDeployRequestView{DeployRequest: *req, InvoiceStatus: invStatus}, nil
}

func (s *Service) SubmitDeployQuote(
	ctx context.Context,
	id, staffID, staffName string,
	input SubmitDeployQuoteInput,
	ip, ua string,
) (*StaffDeployRequestView, error) {
	req, err := s.repo.GetDeployRequestByID(ctx, "", id)
	if err != nil {
		return nil, err
	}
	if req.Status != DeployStatusRequested && req.Status != DeployStatusQuoted {
		return nil, ErrInvalidTransition
	}

	assessment := ComputeComplexityRecommendation(input.Assessment)
	tier := normalizeTier(input.QuotedTier)
	spec, _ := FindTierSpec(tier)

	monthly := input.MonthlyPriceIDR
	if monthly < 0 {
		return nil, ErrInvalidInput
	}
	if monthly == 0 {
		monthly = spec.DefaultMonthly
	}
	setupFee := input.SetupFeeIDR
	if setupFee < 0 {
		return nil, ErrInvalidInput
	}
	thirdParty := input.ThirdPartyEstIDR
	if thirdParty < 0 {
		return nil, ErrInvalidInput
	}
	hours := input.IncludedHours
	if hours <= 0 {
		hours = spec.IncludedHours
	}

	if input.ReadyBackup != nil {
		req.ReadyBackup = *input.ReadyBackup
	}
	if input.ReadyMonitoring != nil {
		req.ReadyMonitoring = *input.ReadyMonitoring
	}
	if input.ReadySecurity != nil {
		req.ReadySecurity = *input.ReadySecurity
	}
	if input.ReadyDocs != nil {
		req.ReadyDocs = *input.ReadyDocs
	}

	now := time.Now().UTC()
	req.Assessment = assessment
	req.QuotedTier = tier
	req.SetupFeeIDR = setupFee
	req.MonthlyPriceIDR = monthly
	req.ThirdPartyEstIDR = thirdParty
	req.IncludedHours = hours
	req.StaffQuoteNote = strings.TrimSpace(input.StaffQuoteNote)
	req.QuotedAt = &now
	req.QuotedByName = staffName
	req.Status = DeployStatusQuoted
	req.UpdatedAt = now

	if err := s.repo.UpdateDeployRequest(ctx, nil, req); err != nil {
		return nil, err
	}

	if s.audit != nil {
		details, _ := json.Marshal(map[string]any{"quoted_tier": tier, "setup_fee_idr": setupFee, "monthly_price_idr": monthly})
		_ = s.audit.Log(ctx, nil, &req.OrgID, &staffID, "MAINTENANCE_DEPLOY_QUOTE", "deploy_request", req.ID, details, ip, ua)
	}

	periodUnit := "bulan"
	if tier == TierStatic {
		periodUnit = "tahun"
	}
	core.EmitNotificationToOrgMembers(ctx, s.repo.DB(), req.OrgID, staffID, core.EmitNotificationInput{
		OrgID:           req.OrgID,
		OrgNameSnapshot: req.OrgNameSnapshot,
		Category:        core.NotifCategoryMaintenance,
		GroupKey:        "maintenance:deploy:" + req.ID,
		Title:           "Penawaran deploy siap ditinjau: " + req.AppName,
		BodyPreview:     fmt.Sprintf("Paket %s · %s/%s", spec.Name, core.FormatRupiahID(monthly), periodUnit),
		TargetURL:       "/apps",
		ActorName:       staffName,
		SkipEmail:       true,
	})
	core.DefaultEventHub().PublishOrgAndStaff(req.OrgID, "maintenance.updated", map[string]any{"deploy_request_id": req.ID, "status": req.Status})

	quoteActor := core.ResolveStaffActor(ctx, staffID, staffName)
	core.RecordStaffActivity(ctx, s.repo.DB(), core.RecordStaffActivityInput{
		ActorID:      quoteActor.ID,
		ActorName:    quoteActor.Name,
		ActorEmail:   quoteActor.Email,
		ActorRole:    quoteActor.Role,
		OrgID:        req.OrgID,
		OrgName:      req.OrgNameSnapshot,
		Module:       core.ActivityModuleMaintenance,
		Action:       core.ActionDeployQuoteSubmitted,
		ProjectRef:   req.ID,
		ProjectTitle: req.AppName,
		ItemKind:     "deploy",
		ContextText:  req.ClientNote,
		OutcomeNote:  fmt.Sprintf("Paket %s · %s", spec.Name, core.FormatRupiahID(monthly)),
	})

	return &StaffDeployRequestView{DeployRequest: *req}, nil
}

func (s *Service) RejectDeployRequest(ctx context.Context, id, staffID, staffName string, input RejectDeployRequestInput, ip, ua string) (*StaffDeployRequestView, error) {
	note := strings.TrimSpace(input.Note)
	if note == "" {
		return nil, ErrInvalidInput
	}
	req, err := s.repo.GetDeployRequestByID(ctx, "", id)
	if err != nil {
		return nil, err
	}
	if req.Status == DeployStatusLive || req.Status == DeployStatusCancelled {
		return nil, ErrInvalidTransition
	}

	req.Status = DeployStatusRejected
	req.StaffQuoteNote = note
	req.UpdatedAt = time.Now().UTC()
	if err := s.repo.UpdateDeployRequest(ctx, nil, req); err != nil {
		return nil, err
	}

	if s.audit != nil {
		details, _ := json.Marshal(map[string]any{"note": note})
		_ = s.audit.Log(ctx, nil, &req.OrgID, &staffID, "MAINTENANCE_DEPLOY_REJECT", "deploy_request", req.ID, details, ip, ua)
	}

	core.EmitNotificationToOrgMembers(ctx, s.repo.DB(), req.OrgID, staffID, core.EmitNotificationInput{
		OrgID:           req.OrgID,
		OrgNameSnapshot: req.OrgNameSnapshot,
		Category:        core.NotifCategoryMaintenance,
		GroupKey:        "maintenance:deploy:" + req.ID,
		Title:           "Pengajuan deploy ditolak: " + req.AppName,
		BodyPreview:     note,
		TargetURL:       "/apps",
		ActorName:       staffName,
		SkipEmail:       true,
	})
	core.DefaultEventHub().PublishOrgAndStaff(req.OrgID, "maintenance.updated", map[string]any{"deploy_request_id": req.ID, "status": req.Status})

	rejectActor := core.ResolveStaffActor(ctx, staffID, staffName)
	core.RecordStaffActivity(ctx, s.repo.DB(), core.RecordStaffActivityInput{
		ActorID:      rejectActor.ID,
		ActorName:    rejectActor.Name,
		ActorEmail:   rejectActor.Email,
		ActorRole:    rejectActor.Role,
		OrgID:        req.OrgID,
		OrgName:      req.OrgNameSnapshot,
		Module:       core.ActivityModuleMaintenance,
		Action:       core.ActionDeployRejected,
		ProjectRef:   req.ID,
		ProjectTitle: req.AppName,
		ItemKind:     "deploy",
		ContextText:  req.ClientNote,
		OutcomeNote:  note,
	})

	return &StaffDeployRequestView{DeployRequest: *req}, nil
}

func (s *Service) ActivateDeployRequest(
	ctx context.Context,
	id, staffID, staffName string,
	input ActivateDeployRequestInput,
	ip, ua string,
) (*StaffAppView, error) {
	sslDate, err := parseOptionalDate(input.SSLExpiresAt)
	if err != nil {
		return nil, ErrInvalidInput
	}
	domDate, err := parseOptionalDate(input.DomainExpiresAt)
	if err != nil {
		return nil, ErrInvalidInput
	}

	reqPre, err := s.repo.GetDeployRequestByID(ctx, "", id)
	if err != nil {
		return nil, err
	}
	if reqPre.InvoiceRef != "" {
		invStatus, err := core.CheckMaintenanceInvoiceStatus(ctx, reqPre.OrgID, reqPre.InvoiceRef)
		if err != nil {
			return nil, fmt.Errorf("checking maintenance invoice status: %w", err)
		}
		if invStatus != "" && invStatus != "paid" {
			return nil, ErrInvoiceUnpaid
		}
	}

	serverID := strings.TrimSpace(input.ServerID)
	var serverName, serverIP string
	if serverID != "" {
		srv, err := s.repo.GetServerByID(ctx, serverID)
		if err != nil {
			return nil, ErrInvalidInput
		}
		serverName = srv.Name
		serverIP = srv.IPAddress
	}

	curVer := strings.TrimSpace(input.CurrentVersion)
	if curVer == "" {
		curVer = "v1.0.0"
	}

	var (
		req        *DeployRequest
		app        App
		initialLog UpdateLog
	)

	err = s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var err error
		req, err = s.repo.GetDeployRequestByIDForUpdate(ctx, tx, "", id)
		if err != nil {
			return err
		}
		if req.Status != DeployStatusApproved {
			return ErrInvalidTransition
		}
		if !req.ReadyBackup || !req.ReadyMonitoring || !req.ReadySecurity || !req.ReadyDocs {
			return ErrReadinessIncomplete
		}

		appURL := strings.TrimSpace(input.AppURL)
		if appURL == "" && req.Domain != "" {
			if strings.HasPrefix(req.Domain, "http://") || strings.HasPrefix(req.Domain, "https://") {
				appURL = req.Domain
			} else {
				appURL = "https://" + req.Domain
			}
		}

		now := time.Now().UTC()
		tier := normalizeTier(req.QuotedTier)
		spec, _ := FindTierSpec(tier)
		hours := req.IncludedHours
		if hours <= 0 {
			hours = spec.IncludedHours
		}

		app = App{
			ID:                   newUUID(),
			OrgID:                req.OrgID,
			OrgNameSnapshot:      req.OrgNameSnapshot,
			RequestRef:           req.RequestRef,
			RequestTitleSnapshot: req.RequestTitleSnapshot,
			ServerID:             serverID,
			Name:                 req.AppName,
			AppURL:               appURL,
			RepoURL:              strings.TrimSpace(input.RepoURL),
			Stack:                strings.TrimSpace(input.Stack),
			HostingType:          req.HostingType,
			Tier:                 tier,
			MonthlyPriceIDR:      req.MonthlyPriceIDR,
			ThirdPartyCostIDR:    req.ThirdPartyEstIDR,
			IncludedHours:        hours,
			UsedHours:            0,
			CurrentVersion:       curVer,
			HealthStatus:         HealthHealthy,
			UptimeStatus:         UptimeUp,
			LastDeployedAt:       &now,
			LastBackupAt:         &now,
			SSLExpiresAt:         sslDate,
			DomainExpiresAt:      domDate,
			Status:               AppStatusActive,
			Notes:                strings.TrimSpace(input.Notes),
			CreatedAt:            now,
			UpdatedAt:            now,
		}

		initialLog = UpdateLog{
			ID:           newUUID(),
			OrgID:        req.OrgID,
			AppID:        app.ID,
			Kind:         UpdateKindVersion,
			VersionLabel: curVer,
			Summary:      "Aplikasi resmi tayang dan periode maintenance dimulai.",
			ActorName:    staffName,
			CreatedAt:    now,
		}

		if err := s.repo.CreateApp(ctx, tx, &app); err != nil {
			return err
		}
		if err := s.repo.CreateUpdateLog(ctx, tx, &initialLog); err != nil {
			return err
		}
		req.Status = DeployStatusLive
		req.ServerID = serverID
		req.AppID = app.ID
		req.UpdatedAt = now
		if err := s.repo.UpdateDeployRequest(ctx, tx, req); err != nil {
			return err
		}
		if s.audit != nil {
			details, _ := json.Marshal(map[string]any{"app_id": app.ID, "server_id": serverID})
			_ = s.audit.Log(ctx, tx, &req.OrgID, &staffID, "MAINTENANCE_DEPLOY_ACTIVATE", "deploy_request", req.ID, details, ip, ua)
		}
		return nil
	})
	if err != nil {
		return nil, err
	}

	core.EmitNotificationToOrgMembers(ctx, s.repo.DB(), req.OrgID, staffID, core.EmitNotificationInput{
		OrgID:           req.OrgID,
		OrgNameSnapshot: req.OrgNameSnapshot,
		Category:        core.NotifCategoryMaintenance,
		GroupKey:        "maintenance:app:" + app.ID,
		Title:           "Aplikasi resmi tayang: " + app.Name,
		BodyPreview:     "Aplikasi aktif dipantau di menu Aplikasi.",
		TargetURL:       "/apps",
		ActorName:       staffName,
		SkipEmail:       true,
	})
	core.DefaultEventHub().PublishOrgAndStaff(req.OrgID, "maintenance.updated", map[string]any{"app_id": app.ID, "deploy_request_id": req.ID, "status": req.Status})

	actActor := core.ResolveStaffActor(ctx, staffID, staffName)
	core.RecordStaffActivity(ctx, s.repo.DB(), core.RecordStaffActivityInput{
		ActorID:      actActor.ID,
		ActorName:    actActor.Name,
		ActorEmail:   actActor.Email,
		ActorRole:    actActor.Role,
		OrgID:        req.OrgID,
		OrgName:      req.OrgNameSnapshot,
		Module:       core.ActivityModuleMaintenance,
		Action:       core.ActionDeployActivated,
		ProjectRef:   app.ID,
		ProjectTitle: app.Name,
		ItemRef:      req.ID,
		ItemTitle:    "Aktivasi Deploy " + curVer,
		ItemKind:     "deploy",
		ContextText:  app.AppURL,
		OutcomeNote:  app.Notes,
	})

	return &StaffAppView{
		App:           app,
		ServerName:    serverName,
		ServerIP:      serverIP,
		RecentUpdates: []UpdateLog{initialLog},
	}, nil
}

// --- Engineer VPS Fleet Management ---

func (s *Service) ListServers(ctx context.Context) ([]ServerSummaryView, error) {
	servers, err := s.repo.ListServers(ctx)
	if err != nil {
		return nil, err
	}
	ids := make([]string, len(servers))
	for i, srv := range servers {
		ids[i] = srv.ID
	}
	hostedMap, err := s.repo.ListHostedAppsByServerIDs(ctx, ids)
	if err != nil {
		return nil, err
	}

	views := make([]ServerSummaryView, len(servers))
	for i, srv := range servers {
		hosted := hostedMap[srv.ID]
		if hosted == nil {
			hosted = []ServerHostedAppBrief{}
		}
		views[i] = ServerSummaryView{
			Server:     srv,
			AppsCount:  len(hosted),
			HostedApps: hosted,
		}
	}
	return views, nil
}

func (s *Service) CreateServer(ctx context.Context, staffID string, input CreateServerInput, ip, ua string) (*ServerSummaryView, error) {
	name := strings.TrimSpace(input.Name)
	if name == "" || input.VCPU < 1 || input.RAMGB < 1 || input.DiskGB < 1 || input.MonthlyCostIDR < 0 {
		return nil, ErrInvalidInput
	}

	now := time.Now().UTC()
	srv := Server{
		ID:             newUUID(),
		Name:           name,
		Provider:       strings.TrimSpace(input.Provider),
		Region:         strings.TrimSpace(input.Region),
		IPAddress:      strings.TrimSpace(input.IPAddress),
		VCPU:           input.VCPU,
		RAMGB:          input.RAMGB,
		DiskGB:         input.DiskGB,
		OSInfo:         strings.TrimSpace(input.OSInfo),
		MonthlyCostIDR: input.MonthlyCostIDR,
		Status:         normalizeServerStatus(input.Status),
		Notes:          strings.TrimSpace(input.Notes),
		CreatedAt:      now,
		UpdatedAt:      now,
	}

	if err := s.repo.CreateServer(ctx, &srv); err != nil {
		return nil, err
	}

	if s.audit != nil {
		details, _ := json.Marshal(map[string]any{"name": srv.Name, "provider": srv.Provider})
		_ = s.audit.Log(ctx, nil, nil, &staffID, "MAINTENANCE_SERVER_CREATE", "server", srv.ID, details, ip, ua)
	}
	core.DefaultEventHub().PublishStaff("maintenance.updated", "", map[string]any{"server_id": srv.ID})

	return &ServerSummaryView{
		Server:     srv,
		AppsCount:  0,
		HostedApps: []ServerHostedAppBrief{},
	}, nil
}

func (s *Service) UpdateServer(ctx context.Context, id, staffID string, input UpdateServerInput, ip, ua string) (*ServerSummaryView, error) {
	srv, err := s.repo.GetServerByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if input.Name != nil {
		n := strings.TrimSpace(*input.Name)
		if n == "" {
			return nil, ErrInvalidInput
		}
		srv.Name = n
	}
	if input.Provider != nil {
		srv.Provider = strings.TrimSpace(*input.Provider)
	}
	if input.Region != nil {
		srv.Region = strings.TrimSpace(*input.Region)
	}
	if input.IPAddress != nil {
		srv.IPAddress = strings.TrimSpace(*input.IPAddress)
	}
	if input.VCPU != nil {
		if *input.VCPU < 1 {
			return nil, ErrInvalidInput
		}
		srv.VCPU = *input.VCPU
	}
	if input.RAMGB != nil {
		if *input.RAMGB < 1 {
			return nil, ErrInvalidInput
		}
		srv.RAMGB = *input.RAMGB
	}
	if input.DiskGB != nil {
		if *input.DiskGB < 1 {
			return nil, ErrInvalidInput
		}
		srv.DiskGB = *input.DiskGB
	}
	if input.OSInfo != nil {
		srv.OSInfo = strings.TrimSpace(*input.OSInfo)
	}
	if input.MonthlyCostIDR != nil {
		if *input.MonthlyCostIDR < 0 {
			return nil, ErrInvalidInput
		}
		srv.MonthlyCostIDR = *input.MonthlyCostIDR
	}
	if input.Status != nil {
		srv.Status = normalizeServerStatus(*input.Status)
	}
	if input.Notes != nil {
		srv.Notes = strings.TrimSpace(*input.Notes)
	}
	srv.UpdatedAt = time.Now().UTC()

	if err := s.repo.UpdateServer(ctx, srv); err != nil {
		return nil, err
	}

	if s.audit != nil {
		_ = s.audit.Log(ctx, nil, nil, &staffID, "MAINTENANCE_SERVER_UPDATE", "server", srv.ID, nil, ip, ua)
	}
	core.DefaultEventHub().PublishStaff("maintenance.updated", "", map[string]any{"server_id": srv.ID})

	hostedMap, _ := s.repo.ListHostedAppsByServerIDs(ctx, []string{srv.ID})
	hosted := hostedMap[srv.ID]
	if hosted == nil {
		hosted = []ServerHostedAppBrief{}
	}
	return &ServerSummaryView{
		Server:     *srv,
		AppsCount:  len(hosted),
		HostedApps: hosted,
	}, nil
}

func (s *Service) DeleteServer(ctx context.Context, id, staffID, ip, ua string) error {
	if err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if _, err := s.repo.GetServerByIDForUpdate(ctx, tx, id); err != nil {
			return err
		}
		activeCount, err := s.repo.CountActiveAppsByServerIDTx(ctx, tx, id)
		if err != nil {
			return err
		}
		if activeCount > 0 {
			return ErrServerInUse
		}
		if err := s.repo.DeleteServerTx(ctx, tx, id); err != nil {
			return err
		}
		if s.audit != nil {
			_ = s.audit.Log(ctx, tx, nil, &staffID, "MAINTENANCE_SERVER_DELETE", "server", id, nil, ip, ua)
		}
		return nil
	}); err != nil {
		return err
	}
	core.DefaultEventHub().PublishStaff("maintenance.updated", "", map[string]any{"server_id": id})
	return nil
}

func normalizeTicketKind(v string) string {
	switch strings.ToLower(strings.TrimSpace(v)) {
	case TicketKindBug:
		return TicketKindBug
	case TicketKindImprovement:
		return TicketKindImprovement
	default:
		return ""
	}
}

func toAppTicketView(t AppTicket) AppTicketView {
	var attachments []TicketAttachment
	if strings.TrimSpace(t.AttachmentsJSON) != "" {
		_ = json.Unmarshal([]byte(t.AttachmentsJSON), &attachments)
	}
	if attachments == nil {
		attachments = []TicketAttachment{}
	}
	return AppTicketView{
		ID:                  t.ID,
		OrgID:               t.OrgID,
		AppID:               t.AppID,
		AppNameSnapshot:     t.AppNameSnapshot,
		OrgNameSnapshot:     t.OrgNameSnapshot,
		Kind:                t.Kind,
		Title:               t.Title,
		Description:         t.Description,
		Attachments:         attachments,
		Status:              t.Status,
		ReporterName:        t.ReporterName,
		ResolvedByName:      t.ResolvedByName,
		ResolutionNote:      t.ResolutionNote,
		ResolvedUpdateLogID: t.ResolvedUpdateLogID,
		ResolvedAt:          t.ResolvedAt,
		CreatedAt:           t.CreatedAt,
		UpdatedAt:           t.UpdatedAt,
	}
}

func (s *Service) ListClientAppUpdates(ctx context.Context, orgID, appID string, offset, limit int) ([]UpdateLog, int64, error) {
	if _, err := s.repo.GetAppByID(ctx, orgID, appID); err != nil {
		return nil, 0, err
	}
	items, total, err := s.repo.ListUpdateLogsPaginated(ctx, orgID, appID, offset, limit)
	if err != nil {
		return nil, 0, err
	}
	if items == nil {
		items = []UpdateLog{}
	}
	return items, total, nil
}

func (s *Service) ListStaffAppUpdates(ctx context.Context, appID string, offset, limit int) ([]UpdateLog, int64, error) {
	if _, err := s.repo.GetAppByID(ctx, "", appID); err != nil {
		return nil, 0, err
	}
	items, total, err := s.repo.ListUpdateLogsPaginated(ctx, "", appID, offset, limit)
	if err != nil {
		return nil, 0, err
	}
	if items == nil {
		items = []UpdateLog{}
	}
	return items, total, nil
}

func (s *Service) CreateClientAppTicket(
	ctx context.Context,
	orgID, appID, userID, actorName string,
	input CreateAppTicketInput,
	ip, ua string,
) (*AppTicketView, error) {
	kind := normalizeTicketKind(input.Kind)
	title := strings.TrimSpace(input.Title)
	if kind == "" || title == "" {
		return nil, ErrInvalidInput
	}

	app, err := s.repo.GetAppByID(ctx, orgID, appID)
	if err != nil {
		return nil, err
	}

	attachments := input.Attachments
	if len(attachments) > 6 {
		attachments = attachments[:6]
	}
	if attachments == nil {
		attachments = []TicketAttachment{}
	}
	attBytes, _ := json.Marshal(attachments)

	now := time.Now().UTC()
	ticket := AppTicket{
		ID:              newUUID(),
		OrgID:           app.OrgID,
		AppID:           app.ID,
		AppNameSnapshot: app.Name,
		OrgNameSnapshot: app.OrgNameSnapshot,
		Kind:            kind,
		Title:           title,
		Description:     strings.TrimSpace(input.Description),
		AttachmentsJSON: string(attBytes),
		Status:          TicketStatusOpen,
		ReporterUserID:  userID,
		ReporterName:    actorName,
		CreatedAt:       now,
		UpdatedAt:       now,
	}

	if err := s.repo.CreateAppTicket(ctx, &ticket); err != nil {
		return nil, err
	}

	if s.audit != nil {
		details, _ := json.Marshal(map[string]any{"kind": kind, "app_id": app.ID, "title": title})
		_ = s.audit.Log(ctx, nil, &orgID, &userID, "MAINTENANCE_TICKET_CREATE", "app_ticket", ticket.ID, details, ip, ua)
	}

	label := "Laporan masalah"
	if kind == TicketKindImprovement {
		label = "Permintaan perubahan"
	}
	bodyPreview := title
	if len(attachments) > 0 {
		bodyPreview = fmt.Sprintf("%s (+%d lampiran)", title, len(attachments))
	}
	core.EmitNotificationToStaff(ctx, s.repo.DB(), app.OrgID, userID, false, core.EmitNotificationInput{
		OrgID:           app.OrgID,
		OrgNameSnapshot: app.OrgNameSnapshot,
		Category:        core.NotifCategoryMaintenance,
		GroupKey:        "maintenance:ticket:" + ticket.ID,
		Title:           label + " baru: " + app.Name,
		BodyPreview:     bodyPreview,
		TargetURL:       "/apps/" + app.ID,
		ActorName:       actorName,
		SkipEmail:       true,
	})
	core.DefaultEventHub().PublishOrgAndStaff(app.OrgID, "maintenance.updated", map[string]any{"app_id": app.ID, "ticket_id": ticket.ID})

	view := toAppTicketView(ticket)
	return &view, nil
}

func (s *Service) ListClientAppTickets(ctx context.Context, orgID, appID string, offset, limit int) ([]AppTicketView, int64, error) {
	if _, err := s.repo.GetAppByID(ctx, orgID, appID); err != nil {
		return nil, 0, err
	}
	rows, total, err := s.repo.ListAppTickets(ctx, AppTicketFilter{
		OrgID:  orgID,
		AppID:  appID,
		Offset: offset,
		Limit:  limit,
	})
	if err != nil {
		return nil, 0, err
	}
	out := make([]AppTicketView, 0, len(rows))
	for _, row := range rows {
		out = append(out, toAppTicketView(row))
	}
	return out, total, nil
}

func (s *Service) ListStaffAppTickets(ctx context.Context, filter AppTicketFilter) ([]AppTicketView, int64, error) {
	rows, total, err := s.repo.ListAppTickets(ctx, filter)
	if err != nil {
		return nil, 0, err
	}
	out := make([]AppTicketView, 0, len(rows))
	for _, row := range rows {
		out = append(out, toAppTicketView(row))
	}
	return out, total, nil
}

func (s *Service) ResolveStaffAppTicket(
	ctx context.Context,
	ticketID, staffID, actorName string,
	input ResolveAppTicketInput,
	ip, ua string,
) (*ResolveAppTicketResult, error) {
	summary := strings.TrimSpace(input.Summary)
	if summary == "" {
		return nil, ErrInvalidInput
	}

	var (
		ticket   *AppTicket
		app      *App
		logEntry UpdateLog
		kind     string
		verLabel string
		now      = time.Now().UTC()
	)

	err := s.repo.DB().WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var err error
		ticket, err = s.repo.GetAppTicketByIDForUpdate(ctx, tx, "", ticketID)
		if err != nil {
			return err
		}
		if ticket.Status == TicketStatusResolved {
			return ErrInvalidTransition
		}

		app, err = s.repo.GetAppByIDForUpdate(ctx, tx, "", ticket.AppID)
		if err != nil {
			return err
		}

		kind = normalizeUpdateKind(input.Kind)
		if kind == "" {
			if ticket.Kind == TicketKindImprovement {
				kind = UpdateKindImprovement
			} else {
				kind = UpdateKindBugfix
			}
		}

		verLabel = strings.TrimSpace(input.VersionLabel)
		if verLabel == "" {
			verLabel = app.CurrentVersion
		}

		logEntry = UpdateLog{
			ID:           newUUID(),
			OrgID:        app.OrgID,
			AppID:        app.ID,
			Kind:         kind,
			VersionLabel: verLabel,
			Summary:      summary,
			ActorName:    actorName,
			CreatedAt:    now,
		}

		if err := s.repo.CreateUpdateLog(ctx, tx, &logEntry); err != nil {
			return err
		}

		ticket.Status = TicketStatusResolved
		ticket.ResolvedByName = actorName
		ticket.ResolutionNote = summary
		ticket.ResolvedUpdateLogID = logEntry.ID
		ticket.ResolvedAt = &now
		ticket.UpdatedAt = now
		if err := s.repo.UpdateAppTicket(ctx, tx, ticket); err != nil {
			return err
		}

		switch kind {
		case UpdateKindSecurity:
			app.LastSecurityUpdateAt = &now
			if verLabel != "" {
				app.CurrentVersion = verLabel
			}
		case UpdateKindVersion, UpdateKindFeature, UpdateKindImprovement, UpdateKindBugfix:
			if verLabel != "" {
				app.CurrentVersion = verLabel
			}
			app.LastDeployedAt = &now
		case UpdateKindBackup:
			app.LastBackupAt = &now
		}
		app.UpdatedAt = now
		if err := s.repo.UpdateApp(ctx, tx, app); err != nil {
			return err
		}

		if s.audit != nil {
			details, _ := json.Marshal(map[string]any{
				"ticket_id":     ticket.ID,
				"update_log_id": logEntry.ID,
				"kind":          kind,
				"version_label": verLabel,
			})
			_ = s.audit.Log(ctx, tx, &app.OrgID, &staffID, "MAINTENANCE_TICKET_RESOLVE", "app_ticket", ticket.ID, details, ip, ua)
		}
		return nil
	})
	if err != nil {
		return nil, err
	}

	if secCounts, err := s.repo.CountMonthlySecurityUpdates(ctx, []string{app.ID}, jakartaMonthStartUTC(now)); err == nil {
		app.SecurityUpdatesMonth = secCounts[app.ID]
		_ = s.repo.UpdateApp(ctx, nil, app)
	}

	core.EmitNotificationToOrgMembers(ctx, s.repo.DB(), app.OrgID, staffID, core.EmitNotificationInput{
		OrgID:           app.OrgID,
		OrgNameSnapshot: app.OrgNameSnapshot,
		Category:        core.NotifCategoryMaintenance,
		GroupKey:        "maintenance:app:" + app.ID,
		Title:           "Selesai ditangani: " + app.Name,
		BodyPreview:     summary,
		TargetURL:       "/apps/" + app.ID,
		ActorName:       actorName,
		SkipEmail:       true,
	})
	core.DefaultEventHub().PublishOrgAndStaff(app.OrgID, "maintenance.updated", map[string]any{"app_id": app.ID, "ticket_id": ticket.ID})

	resolveActor := core.ResolveStaffActor(ctx, staffID, actorName)
	core.RecordStaffActivity(ctx, s.repo.DB(), core.RecordStaffActivityInput{
		ActorID:      resolveActor.ID,
		ActorName:    resolveActor.Name,
		ActorEmail:   resolveActor.Email,
		ActorRole:    resolveActor.Role,
		OrgID:        app.OrgID,
		OrgName:      app.OrgNameSnapshot,
		Module:       core.ActivityModuleMaintenance,
		Action:       core.ActionAppTicketResolved,
		ProjectRef:   app.ID,
		ProjectTitle: app.Name,
		ItemRef:      ticket.ID,
		ItemTitle:    ticket.Title,
		ItemKind:     ticket.Kind,
		ContextText:  ticket.Description,
		OutcomeNote:  summary + " (" + verLabel + ")",
	})

	return &ResolveAppTicketResult{
		Ticket:    toAppTicketView(*ticket),
		UpdateLog: logEntry,
	}, nil
}
