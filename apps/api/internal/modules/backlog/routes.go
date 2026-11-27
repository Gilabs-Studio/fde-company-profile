package backlog

import (
	"log/slog"

	"github.com/gin-gonic/gin"
	"gilabs.id/portal/api/internal/core"
	"gorm.io/gorm"
)

// RegisterRoutes registers HTTP routes for the backlog module.
func (m *Module) RegisterRoutes(rg *gin.RouterGroup, db *gorm.DB) {
	repo := NewRepository(db)
	coreRepo := core.NewRepository(db)
	coreAudit := core.NewAuditRecorder(db, nil)
	coreNumbering := core.NewNumberingService(db)
	coreOrgs := core.NewOrgsService(db)
	mailer := core.NewMailerFromEnv(slog.Default())
	notifier := core.NewNotifier(mailer, slog.Default())
	coreSvc := core.NewService(coreRepo, coreAudit, coreNumbering, coreOrgs, notifier, nil)

	svc := NewService(repo, coreNumbering, coreOrgs, notifier)
	h := NewHandler(svc)

	authMW := core.RequireAuth(coreSvc)
	staffMW := core.RequireStaff()
	orgMW := core.RequireOrg()

	// --- Client Request Routes ---
	requestsGroup := rg.Group("/requests", authMW, orgMW)
	{
		requestsGroup.GET("", core.RequirePermission(core.PermBacklogRead), h.ListRequests)
		requestsGroup.POST("", core.RequirePermission(core.PermBacklogCreate), h.CreateRequest)
		requestsGroup.PATCH("/reorder", core.RequirePermission(core.PermBacklogPrioritize), h.ReorderRequests)
		requestsGroup.GET("/capacity", core.RequirePermission(core.PermBacklogRead), h.GetCapacity)
		requestsGroup.GET("/:id", core.RequirePermission(core.PermBacklogRead), h.GetRequest)
		requestsGroup.PATCH("/:id", core.RequirePermission(core.PermBacklogCreate), h.UpdateRequest)
		requestsGroup.PATCH("/:id/roadmap", core.RequirePermission(core.PermBacklogPrioritize), h.UpdateRoadmap)
		requestsGroup.POST("/:id/roadmap", core.RequirePermission(core.PermBacklogCreate), h.AddRoadmapItem)
		requestsGroup.POST("/:id/roadmap/read", core.RequirePermission(core.PermBacklogRead), h.MarkRoadmapRead)
		requestsGroup.POST("/:id/transition", core.RequirePermission(core.PermBacklogReview), h.TransitionRequest)
		requestsGroup.GET("/:id/comments", core.RequirePermission(core.PermBacklogRead), h.ListComments)
		requestsGroup.POST("/:id/comments", core.RequirePermission(core.PermBacklogRead), h.CreateComment)
		requestsGroup.GET("/:id/history", core.RequirePermission(core.PermBacklogRead), h.ListStatusHistory)
	}

	// --- Staff Backlog Routes ---
	staffGroup := rg.Group("/staff", authMW, staffMW)
	{
		staffGroup.GET("/requests", core.RequirePermission(core.PermBacklogRead), h.StaffListRequests)
		staffGroup.GET("/orgs/:id/requests", core.RequirePermission(core.PermBacklogRead), h.StaffListOrgRequests)
		staffGroup.POST("/orgs/:id/requests", core.RequirePermission(core.PermBacklogCreate), h.StaffCreateRequest)
		staffGroup.PATCH("/orgs/:id/requests/reorder", core.RequirePermission(core.PermBacklogPrioritize), h.StaffReorderRequests)
		staffGroup.PATCH("/requests/:id", core.RequirePermission(core.PermBacklogSchedule), h.StaffUpdateRequest)
		staffGroup.POST("/requests/:id/confirm-estimate", core.RequirePermission(core.PermBacklogApprove), h.StaffConfirmEstimate)
		staffGroup.PATCH("/requests/:id/roadmap", core.RequirePermission(core.PermBacklogSchedule), h.StaffUpdateRoadmap)
		staffGroup.POST("/requests/:id/roadmap", core.RequirePermission(core.PermBacklogSchedule), h.StaffAddRoadmapItem)
		staffGroup.POST("/requests/:id/transition", core.RequirePermission(core.PermBacklogApprove), h.StaffTransitionRequest)
		staffGroup.GET("/requests/:id/comments", core.RequirePermission(core.PermBacklogRead), h.StaffListComments)
		staffGroup.POST("/requests/:id/comments", core.RequirePermission(core.PermBacklogRead), h.StaffCreateComment)
	}
}
