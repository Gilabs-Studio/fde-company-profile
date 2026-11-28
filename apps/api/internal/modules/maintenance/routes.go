package maintenance

import (
	"log/slog"

	"gilabs.id/portal/api/internal/core"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// RegisterRoutes registers client and staff maintenance & VPS endpoints under /api/v1.
func (m *Module) RegisterRoutes(rg *gin.RouterGroup, db *gorm.DB) {
	l := slog.Default()
	coreRepo := core.NewRepository(db)
	coreAudit := core.NewAuditRecorder(db, l)
	mailer := core.NewMailerFromEnv(l)
	notifier := core.NewNotifier(mailer, l)
	coreSvc := core.NewService(coreRepo, coreAudit, nil, nil, notifier, nil)

	repo := NewRepository(db)
	svc := NewService(repo, coreRepo, coreAudit)
	h := NewHandler(svc)

	authMW := core.RequireAuth(coreSvc)
	staffMW := core.RequireStaff()
	orgMW := core.RequireOrg()
	readPermMW := core.RequirePermission(core.PermMaintenanceRead)
	reqPermMW := core.RequirePermission(core.PermMaintenanceRequest)
	managePermMW := core.RequirePermission(core.PermMaintenanceManage)

	// Catalog (public/client-safe reference tiers)
	rg.GET("/maintenance/tiers", h.ListTiers)

	// Client Maintenance Routes
	clientGroup := rg.Group("/maintenance", authMW, orgMW, readPermMW)
	{
		clientGroup.GET("/summary", h.ClientSummary)
		clientGroup.GET("/apps", h.ClientListApps)
		clientGroup.GET("/apps/:id", h.ClientGetApp)
		clientGroup.GET("/apps/:id/updates", h.ClientListAppUpdates)
		clientGroup.GET("/apps/:id/tickets", h.ClientListAppTickets)
		clientGroup.POST("/apps/:id/tickets", reqPermMW, h.ClientCreateAppTicket)
		clientGroup.GET("/deploy-requests", h.ClientListDeployRequests)
		clientGroup.POST("/deploy-requests", reqPermMW, h.ClientCreateDeployRequest)
		clientGroup.POST("/deploy-requests/:id/approve", reqPermMW, h.ClientApproveDeployRequest)
		clientGroup.POST("/deploy-requests/:id/cancel", reqPermMW, h.ClientCancelDeployRequest)
	}

	// Staff & Engineer Maintenance & VPS Routes
	staffGroup := rg.Group("/staff/maintenance", authMW, staffMW, managePermMW)
	{
		staffGroup.GET("/summary", h.StaffSummary)
		staffGroup.GET("/apps", h.StaffListApps)
		staffGroup.GET("/apps/:id", h.StaffGetApp)
		staffGroup.GET("/apps/:id/updates", h.StaffListAppUpdates)
		staffGroup.POST("/apps", h.StaffCreateApp)
		staffGroup.PATCH("/apps/:id", h.StaffUpdateApp)
		staffGroup.POST("/apps/:id/updates", h.StaffLogAppUpdate)

		staffGroup.GET("/tickets", h.StaffListAppTickets)
		staffGroup.POST("/tickets/:id/resolve", h.StaffResolveAppTicket)

		staffGroup.GET("/deploy-requests", h.StaffListDeployRequests)
		staffGroup.PATCH("/deploy-requests/:id/readiness", h.StaffUpdateDeployReadiness)
		staffGroup.POST("/deploy-requests/:id/quote", h.StaffSubmitDeployQuote)
		staffGroup.POST("/deploy-requests/:id/reject", h.StaffRejectDeployRequest)
		staffGroup.POST("/deploy-requests/:id/activate", h.StaffActivateDeployRequest)

		staffGroup.GET("/servers", h.StaffListServers)
		staffGroup.POST("/servers", h.StaffCreateServer)
		staffGroup.PATCH("/servers/:id", h.StaffUpdateServer)
		staffGroup.DELETE("/servers/:id", h.StaffDeleteServer)
	}
}
