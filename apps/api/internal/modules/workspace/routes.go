package workspace

import (
	"github.com/gin-gonic/gin"
	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/platform/config"
	"gorm.io/gorm"
)

// RegisterRoutes registers workspace live chat HTTP and SSE routes.
func (m *Module) RegisterRoutes(rg *gin.RouterGroup, db *gorm.DB) {
	repo := NewRepository(db)
	hub := NewHub()
	if cfg := config.Current(); cfg != nil {
		hub.ConfigureLimits(cfg.SSEMaxConnsPerOrg, cfg.SSEMaxConnsTotal)
	}
	core.DefaultEventHub().OnShutdown(hub.Shutdown)

	svc := NewService(repo, hub)
	h := NewHandler(svc)

	coreSvc := core.GetDefaultService(db)

	authMW := core.RequireAuth(coreSvc)
	staffMW := core.RequireStaff()
	orgMW := core.RequireOrg()

	wsGroup := rg.Group("/workspace", authMW, orgMW)
	{
		wsGroup.GET("/threads", h.ListThreads)
		wsGroup.GET("/messages", h.ListMessages)
		wsGroup.POST("/messages", h.SendMessage)
		wsGroup.GET("/stream", h.Stream)
	}

	staffGroup := rg.Group("/staff/workspace", authMW, staffMW, core.RequirePermission(core.PermBacklogRead))
	{
		staffGroup.GET("/orgs", h.StaffListOrgs)
		staffGroup.GET("/threads", h.StaffListThreads)
		staffGroup.GET("/messages", h.StaffListMessages)
		staffGroup.POST("/messages", h.StaffSendMessage)
		staffGroup.GET("/stream", h.StaffStream)
	}
}
