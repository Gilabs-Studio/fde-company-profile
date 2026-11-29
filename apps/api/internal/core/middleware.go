package core

import (
	"errors"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"gilabs.id/portal/api/internal/platform/httpx"
)

const (
	ContextKeySessionID   = "session_id"
	ContextKeyUser        = "user"
	ContextKeyUserID      = "user_id"
	ContextKeyStaffRole   = "staff_role"
	ContextKeyOrg         = "org"
	ContextKeyOrgID       = "org_id"
	ContextKeyClientRole  = "role"
	ContextKeyPermissions = "permissions"
	SessionCookieName     = "gilabs_session"
)

// RequireAuth validates session tokens from HttpOnly cookie or Bearer header.
func RequireAuth(service *Service) gin.HandlerFunc {
	return func(c *gin.Context) {
		var token string

		// 1. Try reading from cookie
		if cookie, err := c.Cookie(SessionCookieName); err == nil && cookie != "" {
			token = cookie
		}

		// 2. Fall back to Authorization: Bearer <token>
		if token == "" {
			authHeader := c.GetHeader("Authorization")
			if strings.HasPrefix(authHeader, "Bearer ") {
				token = strings.TrimPrefix(authHeader, "Bearer ")
			}
		}

		if token == "" {
			httpx.Error(c, http.StatusUnauthorized, httpx.ErrCodeUnauthorized,
				"Autentikasi diperlukan. Silakan masuk.",
				"Authentication required. Please sign in.",
				nil,
			)
			c.Abort()
			return
		}

		session, user, org, role, err := service.AuthenticateToken(c.Request.Context(), token)
		if err != nil {
			if errors.Is(err, ErrUserSuspended) {
				httpx.Error(c, http.StatusForbidden, "AUTH_USER_SUSPENDED",
					"Akun Anda sedang dinonaktifkan oleh administrator. Silakan hubungi admin GiLabs.",
					"Your account has been suspended by an administrator. Please contact GiLabs admin.",
					nil,
				)
				c.Abort()
				return
			}
			if errors.Is(err, ErrOrgSuspended) {
				httpx.Error(c, http.StatusForbidden, "AUTH_ORG_SUSPENDED",
					"Organisasi Anda sedang ditangguhkan. Silakan hubungi dukungan GiLabs.",
					"Your organization is suspended. Please contact GiLabs support.",
					nil,
				)
				c.Abort()
				return
			}

			httpx.Error(c, http.StatusUnauthorized, httpx.ErrCodeUnauthorized,
				"Sesi tidak valid atau telah kedaluwarsa.",
				"Invalid or expired session.",
				nil,
			)
			c.Abort()
			return
		}

		c.Set(ContextKeySessionID, session.ID)
		c.Set(ContextKeyUser, user)
		c.Set(ContextKeyUserID, user.ID)
		c.Set(ContextKeyStaffRole, user.StaffRole)
		if user.StaffRole != "" {
			c.Request = c.Request.WithContext(WithStaffActor(c.Request.Context(), StaffActor{
				ID:    user.ID,
				Name:  user.Name,
				Email: user.Email,
				Role:  user.StaffRole,
			}))
		}

		if org != nil {
			c.Set(ContextKeyOrg, org)
			c.Set(ContextKeyOrgID, org.ID)
			c.Set(ContextKeyClientRole, role)
		}

		perms := PermissionsForRole(user.StaffRole, role)
		c.Set(ContextKeyPermissions, perms)

		c.Next()
	}
}

// RequireStaff ensures that the authenticated user is an internal staff member.
func RequireStaff() gin.HandlerFunc {
	return func(c *gin.Context) {
		staffRole := c.GetString(ContextKeyStaffRole)
		if staffRole == "" {
			httpx.Error(c, http.StatusForbidden, httpx.ErrCodeForbidden,
				"Akses khusus staf internal GiLabs.",
				"Access restricted to internal GiLabs staff.",
				nil,
			)
			c.Abort()
			return
		}
		c.Next()
	}
}

// RequirePermission checks whether the authenticated user has a specific permission.
func RequirePermission(perm string) gin.HandlerFunc {
	return func(c *gin.Context) {
		permsVal, exists := c.Get(ContextKeyPermissions)
		if !exists {
			httpx.Error(c, http.StatusForbidden, httpx.ErrCodeForbidden,
				"Anda tidak memiliki izin untuk melakukan tindakan ini.",
				"You do not have permission to perform this action.",
				nil,
			)
			c.Abort()
			return
		}

		perms, ok := permsVal.([]string)
		if !ok {
			httpx.Error(c, http.StatusForbidden, httpx.ErrCodeForbidden,
				"Izin tidak valid.",
				"Invalid permissions.",
				nil,
			)
			c.Abort()
			return
		}

		hasPerm := false
		for _, p := range perms {
			if p == perm {
				hasPerm = true
				break
			}
		}

		if !hasPerm {
			httpx.Error(c, http.StatusForbidden, httpx.ErrCodeForbidden,
				"Anda tidak memiliki izin untuk melakukan tindakan ini.",
				"You do not have permission to perform this action.",
				nil,
			)
			c.Abort()
			return
		}

		c.Next()
	}
}

// RequireOrg ensures that the current request has an associated active organization.
func RequireOrg() gin.HandlerFunc {
	return func(c *gin.Context) {
		orgID := c.GetString(ContextKeyOrgID)
		if orgID == "" {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeBadRequest,
				"Permintaan ini membutuhkan konteks organisasi aktif.",
				"This request requires an active organization context.",
				nil,
			)
			c.Abort()
			return
		}
		c.Next()
	}
}
