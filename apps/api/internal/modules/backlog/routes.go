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
		requestsGroup.GET("", h.ListRequests)
		requestsGroup.POST("", h.CreateRequest)
		requestsGroup.PATCH("/reorder", h.ReorderRequests)
		requestsGroup.GET("/capacity", h.GetCapacity)
		requestsGroup.GET("/:id", h.GetRequest)
		requestsGroup.PATCH("/:id", h.UpdateRequest)
		requestsGroup.PATCH("/:id/roadmap", h.UpdateRoadmap)
		requestsGroup.POST("/:id/roadmap", h.AddRoadmapItem)
		requestsGroup.POST("/:id/transition", h.TransitionRequest)
		requestsGroup.GET("/:id/comments", h.ListComments)
		requestsGroup.POST("/:id/comments", h.CreateComment)
		requestsGroup.GET("/:id/history", h.ListStatusHistory)
	}

	// --- Staff Backlog Routes ---
	staffGroup := rg.Group("/staff", authMW, staffMW)
	{
		staffGroup.GET("/requests", h.StaffListRequests)
		staffGroup.GET("/orgs/:id/requests", h.StaffListOrgRequests)
		staffGroup.POST("/orgs/:id/requests", h.StaffCreateRequest)
		staffGroup.PATCH("/orgs/:id/requests/reorder", h.StaffReorderRequests)
		staffGroup.PATCH("/requests/:id", h.StaffUpdateRequest)
		staffGroup.POST("/requests/:id/confirm-estimate", h.StaffConfirmEstimate)
		staffGroup.PATCH("/requests/:id/roadmap", h.StaffUpdateRoadmap)
		staffGroup.POST("/requests/:id/roadmap", h.StaffAddRoadmapItem)
		staffGroup.POST("/requests/:id/transition", h.StaffTransitionRequest)
		staffGroup.GET("/requests/:id/comments", h.StaffListComments)
		staffGroup.POST("/requests/:id/comments", h.StaffCreateComment)
	}
}
