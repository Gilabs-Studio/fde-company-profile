package workspace

import (
	"log/slog"

	"github.com/gin-gonic/gin"
	"gilabs.id/portal/api/internal/core"
	"gorm.io/gorm"
)

// RegisterRoutes registers workspace live chat HTTP and SSE routes.
func (m *Module) RegisterRoutes(rg *gin.RouterGroup, db *gorm.DB) {
	repo := NewRepository(db)
	hub := NewHub()
	svc := NewService(repo, hub)
	h := NewHandler(svc)

	coreRepo := core.NewRepository(db)
	coreAudit := core.NewAuditRecorder(db, nil)
	coreNumbering := core.NewNumberingService(db)
	coreOrgs := core.NewOrgsService(db)
	mailer := core.NewMailerFromEnv(slog.Default())
	notifier := core.NewNotifier(mailer, slog.Default())
	coreSvc := core.NewService(coreRepo, coreAudit, coreNumbering, coreOrgs, notifier, nil)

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
