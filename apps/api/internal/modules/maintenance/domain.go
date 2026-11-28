package maintenance

import (
	"database/sql/driver"
	"encoding/json"
	"errors"
	"time"
)

const (
	HostingTypeGiLabs = "gilabs"
	HostingTypeClient = "client"

	TierStatic   = "static"
	TierBasic    = "basic"
	TierStandard = "standard"
	TierBusiness = "business"
	TierCritical = "critical"

	HealthHealthy     = "healthy"
	HealthAttention   = "attention"
	HealthIncident    = "incident"
	HealthMaintenance = "maintenance"

	UptimeUp       = "up"
	UptimeDegraded = "degraded"
	UptimeDown     = "down"
	UptimeUnknown  = "unknown"

	AppStatusActive   = "active"
	AppStatusPaused   = "paused"
	AppStatusArchived = "archived"

	ServerStatusHealthy     = "healthy"
	ServerStatusWarning     = "warning"
	ServerStatusMaintenance = "maintenance"
	ServerStatusOffline     = "offline"

	DeployStatusRequested = "requested"
	DeployStatusQuoted    = "quoted"
	DeployStatusApproved  = "approved"
	DeployStatusLive      = "live"
	DeployStatusRejected  = "rejected"
	DeployStatusCancelled = "cancelled"

	UpdateKindSecurity = "security"
	UpdateKindVersion  = "version"
	UpdateKindBackup   = "backup"
	UpdateKindSSL      = "ssl"
	UpdateKindIncident = "incident"
)

// TierSpec describes one hypothetical maintenance tier shown in the catalog and used by complexity recommendations.
type TierSpec struct {
	Code            string `json:"code"`
	Name            string `json:"name"`
	BillingCycle    string `json:"billing_cycle"` // "yearly" or "monthly"
	MinMonthlyIDR   int64  `json:"min_monthly_idr"`
	MaxMonthlyIDR   int64  `json:"max_monthly_idr"`
	DefaultMonthly  int64  `json:"default_monthly_idr"`
	DefaultSetupIDR int64  `json:"default_setup_idr"`
	IncludedHours   int    `json:"included_hours"`
	Examples        string `json:"examples"`
	Summary         string `json:"summary"`
}

// GetTierCatalog returns the 5 maintenance tiers starting from Rp1jt/year for static sites up to Rp17jt/month.
// Seluruh angka merupakan estimasi paket (bukan janji harga final sebelum penawaran).
func GetTierCatalog() []TierSpec {
	return []TierSpec{
		{
			Code:            TierStatic,
			Name:            "Statis",
			BillingCycle:    "yearly",
			MinMonthlyIDR:   1000000,
			MaxMonthlyIDR:   1000000,
			DefaultMonthly:  1000000,
			DefaultSetupIDR: 500000,
			IncludedHours:   2,
			Examples:        "Landing page statis, company profile, portofolio",
			Summary:         "Khusus situs statis: pemantauan uptime, perpanjangan SSL otomatis, pengingat domain, dan jatah perbaikan kecil 2 jam/tahun.",
		},
		{
			Code:            TierBasic,
			Name:            "Dasar",
			BillingCycle:    "monthly",
			MinMonthlyIDR:   1000000,
			MaxMonthlyIDR:   2500000,
			DefaultMonthly:  1500000,
			DefaultSetupIDR: 1000000,
			IncludedHours:   2,
			Examples:        "Website dinamis ringan, CMS, blog perusahaan",
			Summary:         "Pemantauan uptime, pengingat SSL dan domain, pembaruan keamanan berkala, backup, jatah perbaikan kecil 2 jam/bulan.",
		},
		{
			Code:            TierStandard,
			Name:            "Standar",
			BillingCycle:    "monthly",
			MinMonthlyIDR:   3000000,
			MaxMonthlyIDR:   6000000,
			DefaultMonthly:  4500000,
			DefaultSetupIDR: 2000000,
			IncludedHours:   6,
			Examples:        "Website dinamis, aplikasi 1-2 modul",
			Summary:         "Patch bulanan terjadwal, pemantauan error, uji restore berkala, jatah penyesuaian 6 jam/bulan.",
		},
		{
			Code:            TierBusiness,
			Name:            "Bisnis",
			BillingCycle:    "monthly",
			MinMonthlyIDR:   7000000,
			MaxMonthlyIDR:   12000000,
			DefaultMonthly:  9500000,
			DefaultSetupIDR: 3500000,
			IncludedHours:   12,
			Examples:        "POS, CRM, HRIS, integrasi pihak ketiga",
			Summary:         "Respons insiden terprioritas, laporan bulanan, jatah penyesuaian 12 jam/bulan.",
		},
		{
			Code:            TierCritical,
			Name:            "Kritis",
			BillingCycle:    "monthly",
			MinMonthlyIDR:   13000000,
			MaxMonthlyIDR:   17000000,
			DefaultMonthly:  15000000,
			DefaultSetupIDR: 5000000,
			IncludedHours:   20,
			Examples:        "ERP kompleks, data sensitif",
			Summary:         "Pemantauan ketat, jendela rilis terjadwal, jalur eskalasi, jatah penyesuaian 20 jam/bulan.",
		},
	}
}

// FindTierSpec finds a tier specification by code.
func FindTierSpec(code string) (TierSpec, bool) {
	for _, t := range GetTierCatalog() {
		if t.Code == code {
			return t, true
		}
	}
	return TierSpec{}, false
}

// ComplexityAssessment stores the staff checklist used to suggest a maintenance tier and monthly price.
type ComplexityAssessment struct {
	ModuleLevel           string `json:"module_level"`            // "1_2", "3_5", "6_plus"
	IntegrationLevel      string `json:"integration_level"`       // "none", "1_2", "3_plus"
	SensitiveData         bool   `json:"sensitive_data"`          // true/false
	UserScale             string `json:"user_scale"`              // "small", "medium", "large"
	UptimeNeed            string `json:"uptime_need"`             // "standard", "extended", "high"
	Score                 int    `json:"score"`                   // computed score
	RecommendedTier       string `json:"recommended_tier"`        // computed tier code
	RecommendedMonthlyIDR int64  `json:"recommended_monthly_idr"` // computed monthly price
}

// Value implements driver.Valuer for PostgreSQL JSONB persistence.
func (a ComplexityAssessment) Value() (driver.Value, error) {
	b, err := json.Marshal(a)
	if err != nil {
		return nil, err
	}
	return string(b), nil
}

// Scan implements sql.Scanner for PostgreSQL JSONB persistence.
func (a *ComplexityAssessment) Scan(value any) error {
	if value == nil {
		*a = ComplexityAssessment{}
		return nil
	}
	var bytes []byte
	switch v := value.(type) {
	case []byte:
		bytes = v
	case string:
		bytes = []byte(v)
	default:
		return errors.New("unsupported ComplexityAssessment scan source")
	}
	if len(bytes) == 0 {
		*a = ComplexityAssessment{}
		return nil
	}
	return json.Unmarshal(bytes, a)
}

// ComputeComplexityRecommendation computes the score, recommended tier, and default monthly price.
func ComputeComplexityRecommendation(a ComplexityAssessment) ComplexityAssessment {
	score := 0

	switch a.ModuleLevel {
	case "3_5":
		score += 2
	case "6_plus":
		score += 4
	default:
		a.ModuleLevel = "1_2"
	}

	switch a.IntegrationLevel {
	case "1_2":
		score += 1
	case "3_plus":
		score += 3
	default:
		a.IntegrationLevel = "none"
	}

	if a.SensitiveData {
		score += 2
	}

	switch a.UserScale {
	case "medium":
		score += 1
	case "large":
		score += 2
	default:
		a.UserScale = "small"
	}

	switch a.UptimeNeed {
	case "extended":
		score += 1
	case "high":
		score += 2
	default:
		a.UptimeNeed = "standard"
	}

	tierCode := TierBasic
	switch {
	case score >= 10:
		tierCode = TierCritical
	case score >= 6:
		tierCode = TierBusiness
	case score >= 3:
		tierCode = TierStandard
	}

	spec, _ := FindTierSpec(tierCode)
	a.Score = score
	a.RecommendedTier = tierCode
	a.RecommendedMonthlyIDR = spec.DefaultMonthly
	return a
}

// Server represents a VPS node managed by GiLabs engineers.
type Server struct {
	ID             string    `gorm:"primaryKey" json:"id"`
	Name           string    `gorm:"not null" json:"name"`
	Provider       string    `gorm:"not null;default:''" json:"provider"`
	Region         string    `gorm:"not null;default:''" json:"region"`
	IPAddress      string    `gorm:"column:ip_address;not null;default:''" json:"ip_address"`
	VCPU           int       `gorm:"column:vcpu;not null;default:2" json:"vcpu"`
	RAMGB          int       `gorm:"column:ram_gb;not null;default:4" json:"ram_gb"`
	DiskGB         int       `gorm:"column:disk_gb;not null;default:50" json:"disk_gb"`
	OSInfo         string    `gorm:"column:os_info;not null;default:''" json:"os_info"`
	MonthlyCostIDR int64     `gorm:"column:monthly_cost_idr;not null;default:0" json:"monthly_cost_idr"`
	Status         string    `gorm:"not null;default:'healthy'" json:"status"`
	Notes          string    `gorm:"not null;default:''" json:"notes"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

func (Server) TableName() string {
	return "mt_servers"
}

// App represents a deployed application under maintenance.
type App struct {
	ID                   string     `gorm:"primaryKey" json:"id"`
	OrgID                string     `gorm:"not null;index" json:"org_id"`
	OrgNameSnapshot      string     `gorm:"not null;default:''" json:"org_name_snapshot"`
	RequestRef           string     `gorm:"not null;default:'';index" json:"request_ref"`
	RequestTitleSnapshot string     `gorm:"not null;default:''" json:"request_title_snapshot"`
	ServerID             string     `gorm:"not null;default:'';index" json:"server_id"`
	Name                 string     `gorm:"not null" json:"name"`
	LogoURL              string     `gorm:"not null;default:''" json:"logo_url"`
	AppURL               string     `gorm:"not null;default:''" json:"app_url"`
	RepoURL              string     `gorm:"not null;default:''" json:"repo_url"`
	Stack                string     `gorm:"not null;default:''" json:"stack"`
	HostingType          string     `gorm:"not null;default:'gilabs'" json:"hosting_type"`
	Tier                 string     `gorm:"not null;default:'basic'" json:"tier"`
	MonthlyPriceIDR      int64      `gorm:"column:monthly_price_idr;not null;default:1500000" json:"monthly_price_idr"`
	ThirdPartyCostIDR    int64      `gorm:"column:third_party_cost_idr;not null;default:0" json:"third_party_cost_idr"`
	IncludedHours        int        `gorm:"not null;default:2" json:"included_hours"`
	UsedHours            int        `gorm:"not null;default:0" json:"used_hours"`
	CurrentVersion       string     `gorm:"not null;default:'v1.0.0'" json:"current_version"`
	LatestVersion        string     `gorm:"not null;default:''" json:"latest_version"`
	HealthStatus         string     `gorm:"not null;default:'healthy'" json:"health_status"`
	UptimeStatus         string     `gorm:"not null;default:'up'" json:"uptime_status"`
	SecurityUpdatesMonth int        `gorm:"not null;default:0" json:"security_updates_month"`
	LastSecurityUpdateAt *time.Time `json:"last_security_update_at,omitempty"`
	LastDeployedAt       *time.Time `json:"last_deployed_at,omitempty"`
	LastBackupAt         *time.Time `json:"last_backup_at,omitempty"`
	SSLExpiresAt         *time.Time `gorm:"column:ssl_expires_at;type:date" json:"ssl_expires_at,omitempty"`
	DomainExpiresAt      *time.Time `gorm:"column:domain_expires_at;type:date" json:"domain_expires_at,omitempty"`
	Status               string     `gorm:"not null;default:'active'" json:"status"`
	Notes                string     `gorm:"not null;default:''" json:"notes"`
	CreatedAt            time.Time  `json:"created_at"`
	UpdatedAt            time.Time  `json:"updated_at"`
}

func (App) TableName() string {
	return "mt_apps"
}

// DeployRequest represents a client's request to deploy and maintain an application.
type DeployRequest struct {
	ID                    string               `gorm:"primaryKey" json:"id"`
	OrgID                 string               `gorm:"not null;index" json:"org_id"`
	OrgNameSnapshot       string               `gorm:"not null;default:''" json:"org_name_snapshot"`
	RequestRef            string               `gorm:"not null;default:'';index" json:"request_ref"`
	RequestTitleSnapshot  string               `gorm:"not null;default:''" json:"request_title_snapshot"`
	AppName               string               `gorm:"not null" json:"app_name"`
	HostingType           string               `gorm:"not null;default:'gilabs'" json:"hosting_type"`
	Domain                string               `gorm:"not null;default:''" json:"domain"`
	TargetGoLiveDate      *time.Time           `gorm:"type:date" json:"target_go_live_date,omitempty"`
	EmergencyContact      string               `gorm:"not null;default:''" json:"emergency_contact"`
	ClientNote            string               `gorm:"not null;default:''" json:"client_note"`
	Assessment            ComplexityAssessment `gorm:"type:jsonb;not null;default:'{}'" json:"assessment"`
	ReadyBackup           bool                 `gorm:"not null;default:false" json:"ready_backup"`
	ReadyMonitoring       bool                 `gorm:"not null;default:false" json:"ready_monitoring"`
	ReadySecurity         bool                 `gorm:"not null;default:false" json:"ready_security"`
	ReadyDocs             bool                 `gorm:"not null;default:false" json:"ready_docs"`
	QuotedTier            string               `gorm:"not null;default:''" json:"quoted_tier"`
	SetupFeeIDR           int64                `gorm:"column:setup_fee_idr;not null;default:0" json:"setup_fee_idr"`
	MonthlyPriceIDR       int64                `gorm:"column:monthly_price_idr;not null;default:0" json:"monthly_price_idr"`
	ThirdPartyEstIDR      int64                `gorm:"column:third_party_est_idr;not null;default:0" json:"third_party_est_idr"`
	IncludedHours         int                  `gorm:"not null;default:0" json:"included_hours"`
	StaffQuoteNote        string               `gorm:"not null;default:''" json:"staff_quote_note"`
	QuotedAt              *time.Time           `json:"quoted_at,omitempty"`
	QuotedByName          string               `gorm:"not null;default:''" json:"quoted_by_name"`
	ApprovedAt            *time.Time           `json:"approved_at,omitempty"`
	InvoiceRef            string               `gorm:"not null;default:''" json:"invoice_ref"`
	InvoiceNumberSnapshot string               `gorm:"not null;default:''" json:"invoice_number_snapshot"`
	ServerID              string               `gorm:"not null;default:''" json:"server_id"`
	AppID                 string               `gorm:"not null;default:''" json:"app_id"`
	Status                string               `gorm:"not null;default:'requested';index" json:"status"`
	CreatedBy             string               `gorm:"not null;default:''" json:"created_by"`
	CreatedAt             time.Time            `json:"created_at"`
	UpdatedAt             time.Time            `json:"updated_at"`
}

func (DeployRequest) TableName() string {
	return "mt_deploy_requests"
}

// UpdateLog records a maintenance event applied to an application.
type UpdateLog struct {
	ID           string    `gorm:"primaryKey" json:"id"`
	OrgID        string    `gorm:"not null;index" json:"org_id"`
	AppID        string    `gorm:"not null;index" json:"app_id"`
	Kind         string    `gorm:"not null;default:'security'" json:"kind"`
	VersionLabel string    `gorm:"not null;default:''" json:"version_label"`
	Summary      string    `gorm:"not null" json:"summary"`
	ActorName    string    `gorm:"not null;default:''" json:"actor_name"`
	CreatedAt    time.Time `json:"created_at"`
}

func (UpdateLog) TableName() string {
	return "mt_update_logs"
}

// --- API Views ---

// ClientAppView exposes only non-internal fields to client users (omits server_id, repo_url, notes).
type ClientAppView struct {
	ID                   string      `json:"id"`
	OrgID                string      `json:"org_id"`
	RequestRef           string      `json:"request_ref,omitempty"`
	RequestTitleSnapshot string      `json:"request_title_snapshot,omitempty"`
	Name                 string      `json:"name"`
	LogoURL              string      `json:"logo_url,omitempty"`
	AppURL               string      `json:"app_url,omitempty"`
	HostingType          string      `json:"hosting_type"`
	Tier                 string      `json:"tier"`
	MonthlyPriceIDR      int64       `json:"monthly_price_idr"`
	ThirdPartyCostIDR    int64       `json:"third_party_cost_idr"`
	IncludedHours        int         `json:"included_hours"`
	UsedHours            int         `json:"used_hours"`
	CurrentVersion       string      `json:"current_version"`
	HealthStatus         string      `json:"health_status"`
	UptimeStatus         string      `json:"uptime_status"`
	SecurityUpdatesMonth int         `json:"security_updates_month"`
	LastSecurityUpdateAt *time.Time  `json:"last_security_update_at,omitempty"`
	LastDeployedAt       *time.Time  `json:"last_deployed_at,omitempty"`
	SSLExpiresAt         *time.Time  `json:"ssl_expires_at,omitempty"`
	DomainExpiresAt      *time.Time  `json:"domain_expires_at,omitempty"`
	Status               string      `json:"status"`
	RecentUpdates        []UpdateLog `json:"recent_updates"`
	CreatedAt            time.Time   `json:"created_at"`
	UpdatedAt            time.Time   `json:"updated_at"`
}

// StaffAppView enriches App with VPS metadata and recent update logs for staff & engineers.
type StaffAppView struct {
	App
	ServerName    string      `json:"server_name,omitempty"`
	ServerIP      string      `json:"server_ip,omitempty"`
	RecentUpdates []UpdateLog `json:"recent_updates"`
}

// ClientDeployRequestView exposes deploy request status and invoice summary to clients without internal fields.
type ClientDeployRequestView struct {
	ID                    string     `json:"id"`
	OrgID                 string     `json:"org_id"`
	RequestRef            string     `json:"request_ref,omitempty"`
	RequestTitleSnapshot  string     `json:"request_title_snapshot,omitempty"`
	AppName               string     `json:"app_name"`
	HostingType           string     `json:"hosting_type"`
	Domain                string     `json:"domain,omitempty"`
	TargetGoLiveDate      *time.Time `json:"target_go_live_date,omitempty"`
	EmergencyContact      string     `json:"emergency_contact,omitempty"`
	ClientNote            string     `json:"client_note,omitempty"`
	QuotedTier            string     `json:"quoted_tier,omitempty"`
	SetupFeeIDR           int64      `json:"setup_fee_idr"`
	MonthlyPriceIDR       int64      `json:"monthly_price_idr"`
	ThirdPartyEstIDR      int64      `json:"third_party_est_idr"`
	IncludedHours         int        `json:"included_hours"`
	StaffQuoteNote        string     `json:"staff_quote_note,omitempty"`
	QuotedAt              *time.Time `json:"quoted_at,omitempty"`
	QuotedByName          string     `json:"quoted_by_name,omitempty"`
	ApprovedAt            *time.Time `json:"approved_at,omitempty"`
	InvoiceRef            string     `json:"invoice_ref,omitempty"`
	InvoiceNumberSnapshot string     `json:"invoice_number_snapshot,omitempty"`
	InvoiceStatus         string     `json:"invoice_status,omitempty"`
	AppID                 string     `json:"app_id,omitempty"`
	Status                string     `json:"status"`
	CreatedAt             time.Time  `json:"created_at"`
	UpdatedAt             time.Time  `json:"updated_at"`
}

// StaffDeployRequestView enriches DeployRequest with live invoice status and readiness summary.
type StaffDeployRequestView struct {
	DeployRequest
	InvoiceStatus string `json:"invoice_status,omitempty"`
	ServerName    string `json:"server_name,omitempty"`
}

// ServerHostedAppBrief summarizes one active app hosted on a VPS.
type ServerHostedAppBrief struct {
	ID           string `json:"id"`
	Name         string `json:"name"`
	OrgName      string `json:"org_name"`
	HealthStatus string `json:"health_status"`
}

// ServerSummaryView enriches a VPS record with hosted app count and brief list.
type ServerSummaryView struct {
	Server
	AppsCount  int                    `json:"apps_count"`
	HostedApps []ServerHostedAppBrief `json:"hosted_apps"`
}

// ClientSummary provides lightweight badge counts for client navigation.
type ClientSummary struct {
	ActiveAppsCount      int64 `json:"active_apps_count"`
	QuotedRequestsCount  int64 `json:"quoted_requests_count"`
	PendingRequestsCount int64 `json:"pending_requests_count"`
}

// StaffSummary provides lightweight badge & metric counts for staff navigation and header.
type StaffSummary struct {
	TotalApps          int64 `json:"total_apps"`
	HealthyApps        int64 `json:"healthy_apps"`
	AttentionApps      int64 `json:"attention_apps"`
	PendingDeployCount int64 `json:"pending_deploy_count"`
	TotalServers       int64 `json:"total_servers"`
	HealthyServers     int64 `json:"healthy_servers"`
}

// --- DTO Inputs ---

type CreateDeployRequestInput struct {
	RequestRef           string `json:"request_ref"`
	RequestTitleSnapshot string `json:"request_title_snapshot"`
	AppName              string `json:"app_name" binding:"required"`
	HostingType          string `json:"hosting_type"`
	Domain               string `json:"domain"`
	TargetGoLiveDate     string `json:"target_go_live_date"`
	EmergencyContact     string `json:"emergency_contact"`
	ClientNote           string `json:"client_note"`
}

type UpdateReadinessInput struct {
	ReadyBackup     *bool                 `json:"ready_backup"`
	ReadyMonitoring *bool                 `json:"ready_monitoring"`
	ReadySecurity   *bool                 `json:"ready_security"`
	ReadyDocs       *bool                 `json:"ready_docs"`
	Assessment      *ComplexityAssessment `json:"assessment"`
}

type SubmitDeployQuoteInput struct {
	Assessment       ComplexityAssessment `json:"assessment"`
	ReadyBackup      *bool                `json:"ready_backup"`
	ReadyMonitoring  *bool                `json:"ready_monitoring"`
	ReadySecurity    *bool                `json:"ready_security"`
	ReadyDocs        *bool                `json:"ready_docs"`
	QuotedTier       string               `json:"quoted_tier" binding:"required"`
	SetupFeeIDR      int64                `json:"setup_fee_idr"`
	MonthlyPriceIDR  int64                `json:"monthly_price_idr"`
	ThirdPartyEstIDR int64                `json:"third_party_est_idr"`
	IncludedHours    int                  `json:"included_hours"`
	StaffQuoteNote   string               `json:"staff_quote_note"`
}

type RejectDeployRequestInput struct {
	Note string `json:"note" binding:"required"`
}

type ActivateDeployRequestInput struct {
	ServerID        string `json:"server_id"`
	AppURL          string `json:"app_url"`
	RepoURL         string `json:"repo_url"`
	Stack           string `json:"stack"`
	CurrentVersion  string `json:"current_version"`
	SSLExpiresAt    string `json:"ssl_expires_at"`
	DomainExpiresAt string `json:"domain_expires_at"`
	Notes           string `json:"notes"`
}

type ApproveDeployResponse struct {
	DeployRequest *ClientDeployRequestView `json:"deploy_request"`
	InvoiceID     string                   `json:"invoice_id,omitempty"`
	InvoiceNumber string                   `json:"invoice_number,omitempty"`
	PaymentURL    string                   `json:"payment_url,omitempty"`
}

type CreateAppInput struct {
	OrgID             string `json:"org_id" binding:"required"`
	RequestRef        string `json:"request_ref"`
	RequestTitle      string `json:"request_title_snapshot"`
	ServerID          string `json:"server_id"`
	Name              string `json:"name" binding:"required"`
	LogoURL           string `json:"logo_url"`
	AppURL            string `json:"app_url"`
	RepoURL           string `json:"repo_url"`
	Stack             string `json:"stack"`
	HostingType       string `json:"hosting_type"`
	Tier              string `json:"tier"`
	MonthlyPriceIDR   *int64 `json:"monthly_price_idr"`
	ThirdPartyCostIDR *int64 `json:"third_party_cost_idr"`
	IncludedHours     *int   `json:"included_hours"`
	CurrentVersion    string `json:"current_version"`
	LatestVersion     string `json:"latest_version"`
	HealthStatus      string `json:"health_status"`
	UptimeStatus      string `json:"uptime_status"`
	SSLExpiresAt      string `json:"ssl_expires_at"`
	DomainExpiresAt   string `json:"domain_expires_at"`
	Notes             string `json:"notes"`
}

type UpdateAppInput struct {
	ServerID          *string `json:"server_id"`
	Name              *string `json:"name"`
	LogoURL           *string `json:"logo_url"`
	AppURL            *string `json:"app_url"`
	RepoURL           *string `json:"repo_url"`
	Stack             *string `json:"stack"`
	HostingType       *string `json:"hosting_type"`
	Tier              *string `json:"tier"`
	MonthlyPriceIDR   *int64  `json:"monthly_price_idr"`
	ThirdPartyCostIDR *int64  `json:"third_party_cost_idr"`
	IncludedHours     *int    `json:"included_hours"`
	UsedHours         *int    `json:"used_hours"`
	CurrentVersion    *string `json:"current_version"`
	LatestVersion     *string `json:"latest_version"`
	HealthStatus      *string `json:"health_status"`
	UptimeStatus      *string `json:"uptime_status"`
	SSLExpiresAt      *string `json:"ssl_expires_at"`
	DomainExpiresAt   *string `json:"domain_expires_at"`
	Status            *string `json:"status"`
	Notes             *string `json:"notes"`
}

type CreateUpdateLogInput struct {
	Kind         string `json:"kind" binding:"required"`
	VersionLabel string `json:"version_label"`
	Summary      string `json:"summary" binding:"required"`
}

type CreateServerInput struct {
	Name           string `json:"name" binding:"required"`
	Provider       string `json:"provider"`
	Region         string `json:"region"`
	IPAddress      string `json:"ip_address"`
	VCPU           int    `json:"vcpu"`
	RAMGB          int    `json:"ram_gb"`
	DiskGB         int    `json:"disk_gb"`
	OSInfo         string `json:"os_info"`
	MonthlyCostIDR int64  `json:"monthly_cost_idr"`
	Status         string `json:"status"`
	Notes          string `json:"notes"`
}

type UpdateServerInput struct {
	Name           *string `json:"name"`
	Provider       *string `json:"provider"`
	Region         *string `json:"region"`
	IPAddress      *string `json:"ip_address"`
	VCPU           *int    `json:"vcpu"`
	RAMGB          *int    `json:"ram_gb"`
	DiskGB         *int    `json:"disk_gb"`
	OSInfo         *string `json:"os_info"`
	MonthlyCostIDR *int64  `json:"monthly_cost_idr"`
	Status         *string `json:"status"`
	Notes          *string `json:"notes"`
}
