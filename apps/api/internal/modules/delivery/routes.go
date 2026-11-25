package delivery

import (
	"log/slog"

	"github.com/gin-gonic/gin"
	"gilabs.id/portal/api/internal/core"
	"gorm.io/gorm"
)

// RegisterRoutes registers HTTP routes for the delivery module.
func (m *Module) RegisterRoutes(rg *gin.RouterGroup, db *gorm.DB) {
	l := slog.Default()
	coreRepo := core.NewRepository(db)
	coreAudit := core.NewAuditRecorder(db, l)
	mailer := core.NewMailerFromEnv(l)
	notifier := core.NewNotifier(mailer, l)
	coreSvc := core.NewService(coreRepo, coreAudit, nil, nil, notifier, nil)

	repo := NewRepository(db)
	svc := NewService(repo, coreAudit, notifier)
	handler := NewHandler(svc)

	authMW := core.RequireAuth(coreSvc)
	staffMW := core.RequireStaff()
	orgMW := core.RequireOrg()

	// --- Rute Klien (/api/v1/releases) ---
	releasesGroup := rg.Group("/releases", authMW, orgMW)
	{
		releasesGroup.GET("", handler.List)
		releasesGroup.GET("/:id", handler.Get)
	}

	// --- Rute Staf Organisasi (/api/v1/staff/orgs/:id/releases) ---
	staffOrgsReleases := rg.Group("/staff/orgs/:id/releases", authMW, staffMW)
	{
		staffOrgsReleases.GET("", handler.StaffList)
		staffOrgsReleases.POST("", handler.StaffCreate)
	}

	// --- Rute Staf Rilis Individu (/api/v1/staff/releases/:id) ---
	staffReleases := rg.Group("/staff/releases", authMW, staffMW)
	{
		staffReleases.GET("/:id", handler.StaffGet)
		staffReleases.PATCH("/:id", handler.StaffUpdate)
		staffReleases.POST("/:id/publish", handler.StaffPublish)
	}
}
