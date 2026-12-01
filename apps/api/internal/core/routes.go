package core

import (
	"github.com/gin-gonic/gin"
)

// RegisterRoutes registers all core API routes on the given router group (e.g., /api/v1).
func RegisterRoutes(rg *gin.RouterGroup, svc *Service) {
	h := NewHandler(svc)
	authMW := RequireAuth(svc)
	staffMW := RequireStaff()

	// --- Public Auth Routes ---
	authGroup := rg.Group("/auth")
	{
		authGroup.POST("/register", h.Register)
		authGroup.POST("/login", h.Login)
		authGroup.POST("/password/forgot", h.ForgotPassword)
		authGroup.POST("/password/reset", h.ResetPassword)
		authGroup.GET("/invites/:token", h.PreviewInvite)
		authGroup.POST("/invites/:token/accept", h.AcceptInvite)

		// Authenticated auth routes
		authGroup.POST("/logout", authMW, h.Logout)
		authGroup.GET("/me", authMW, h.Me)
		authGroup.PATCH("/profile", authMW, h.UpdateProfile)
		authGroup.POST("/password/change", authMW, h.ChangePassword)
	}

	// --- Client Organization Routes ---
	orgsGroup := rg.Group("/orgs", authMW, RequireOrg())
	{
		orgsGroup.GET("/current", h.GetCurrentOrg)
		orgsGroup.PATCH("/current", RequirePermission(PermOrgUpdate), h.UpdateCurrentOrg)
	}

	// --- Team Management Routes ---
	teamGroup := rg.Group("/team", authMW, RequireOrg())
	{
		teamGroup.GET("/members", RequirePermission(PermTeamRead), h.ListTeamMembers)
		teamGroup.POST("/invites", RequirePermission(PermTeamInvite), h.InviteTeamMember)
		teamGroup.DELETE("/invites/:id", RequirePermission(PermTeamManage), h.DeleteTeamInvite)
		teamGroup.PATCH("/members/:id", RequirePermission(PermTeamManage), h.UpdateMemberRole)
		teamGroup.DELETE("/members/:id", RequirePermission(PermTeamManage), h.DeleteTeamMember)
	}

	// --- Staff Admin Routes ---
	staffGroup := rg.Group("/staff", authMW, staffMW)
	{
		staffGroup.GET("/orgs", h.StaffListOrgs)
		staffGroup.POST("/orgs", RequirePermission(PermStaffOrgsManage), h.StaffCreateOrg)
		staffGroup.GET("/orgs/:id", h.StaffGetOrg)
		staffGroup.PATCH("/orgs/:id", RequirePermission(PermStaffOrgsManage), h.StaffUpdateOrg)
		staffGroup.POST("/orgs/:id/invites", RequirePermission(PermStaffOrgsManage), h.StaffInviteFirstOwner)
		staffGroup.GET("/orgs/:id/members", h.StaffListTeamMembers)
		staffGroup.GET("/audit-logs", RequirePermission(PermStaffAuditRead), h.StaffListAuditLogs)
		staffGroup.GET("/events/stream", h.StaffEventsStream)
		staffGroup.GET("/feedbacks/summary", RequirePermission(PermStaffFeedbackManage), h.StaffFeedbackSummary)
		staffGroup.GET("/feedbacks", RequirePermission(PermStaffFeedbackManage), h.StaffListFeedbacks)
		staffGroup.PATCH("/feedbacks/:id", RequirePermission(PermStaffFeedbackManage), h.StaffUpdateFeedbackStatus)

		staffTeamPermMW := RequirePermission(PermStaffTeamManage)
		staffGroup.GET("/team", staffTeamPermMW, h.StaffListTeam)
		staffGroup.POST("/team", staffTeamPermMW, h.StaffCreateMember)
		staffGroup.PATCH("/team/:id", staffTeamPermMW, h.StaffUpdateMember)
		staffGroup.POST("/team/:id/reset-password", staffTeamPermMW, h.StaffResetMemberPassword)
		staffGroup.POST("/team/:id/revoke-sessions", staffTeamPermMW, h.StaffRevokeMemberSessions)
		staffGroup.DELETE("/team/:id", staffTeamPermMW, h.StaffDeleteMember)
		staffGroup.GET("/activity-logs", staffTeamPermMW, h.StaffListActivityLogs)
		staffGroup.GET("/activity-logs/export", staffTeamPermMW, h.StaffExportActivityLogsCSV)
	}

	// --- User Feedback Routes ---
	feedbackGroup := rg.Group("/feedback", authMW)
	{
		feedbackGroup.POST("", h.SubmitFeedback)
		feedbackGroup.GET("/mine", h.ListMyFeedbacks)
	}

	// --- Support Contact (Admin WhatsApp configured in admin profile) ---
	supportGroup := rg.Group("/support", authMW)
	{
		supportGroup.GET("/contact", h.GetSupportContact)
	}

	// --- Realtime Org Events ---
	eventsGroup := rg.Group("/events", authMW, RequireOrg())
	{
		eventsGroup.GET("/stream", h.EventsStream)
	}

	// --- User Account & Notification Preferences ---
	accountGroup := rg.Group("/account", authMW)
	{
		accountGroup.GET("/notifications", h.GetNotificationPreferences)
		accountGroup.PUT("/notifications", h.UpdateNotificationPreferences)
	}

	// --- In-App Notifications Inbox ---
	notifGroup := rg.Group("/notifications", authMW)
	{
		notifGroup.GET("", h.ListNotifications)
		notifGroup.GET("/summary", h.GetNotificationSummary)
		notifGroup.POST("/read-all", h.MarkAllNotificationsRead)
		notifGroup.POST("/read-group", h.MarkNotificationGroupRead)
		notifGroup.POST("/:id/read", h.MarkNotificationRead)
	}
}
