package core

import (
	"encoding/json"
	"errors"
	"net/http"
	"os"
	"strconv"
	"strings"
	"sync/atomic"
	"time"

	"github.com/gin-gonic/gin"
	"gilabs.id/portal/api/internal/platform/httpx"
	"gorm.io/gorm"
)

func resolveAppBaseURL(c *gin.Context) string {
	if envURL := strings.TrimRight(strings.TrimSpace(os.Getenv("APP_BASE_URL")), "/"); envURL != "" {
		return envURL
	}
	if origin := strings.TrimRight(strings.TrimSpace(c.Request.Header.Get("Origin")), "/"); origin != "" {
		return origin
	}
	return "http://localhost:3000"
}

// Handler handles HTTP requests for core authentication, teams, and organizations.
type Handler struct {
	service *Service
}

// NewHandler creates a new Handler.
func NewHandler(service *Service) *Handler {
	return &Handler{service: service}
}

// --- Auth Endpoints ---

type registerRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=10"`
	Whatsapp string `json:"whatsapp" binding:"required"`
	Name     string `json:"name"`
	OrgName  string `json:"org_name"`
}

func (h *Handler) Register(c *gin.Context) {
	var req registerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Email valid, nomor WhatsApp aktif, dan kata sandi minimal 10 karakter wajib diisi.",
			"Valid email, active WhatsApp number, and password (min 10 chars) are required.",
			nil,
		)
		return
	}

	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	user, org, role, token, err := h.service.Register(c.Request.Context(), req.Name, req.OrgName, req.Email, req.Password, req.Whatsapp, ip, ua)
	if err != nil {
		if errors.Is(err, ErrRateLimited) {
			httpx.Error(c, http.StatusTooManyRequests, httpx.ErrCodeRateLimited,
				"Terlalu banyak percobaan pendaftaran. Silakan coba lagi nanti.",
				"Too many registration attempts. Please try again later.",
				nil,
			)
			return
		}
		if errors.Is(err, ErrInvalidWhatsApp) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Nomor WhatsApp tidak valid (contoh: 081234567890).",
				"Invalid WhatsApp phone number.",
				map[string]string{"whatsapp": "format nomor WhatsApp tidak valid"},
			)
			return
		}
		if errors.Is(err, ErrUserAlreadyExists) {
			httpx.Error(c, http.StatusConflict, httpx.ErrCodeConflict,
				"Email sudah terdaftar. Silakan masuk ke akun Anda.",
				"Email is already registered.",
				map[string]string{"email": "sudah terdaftar"},
			)
			return
		}
		if errors.Is(err, ErrServerBusy) {
			httpx.Error(c, http.StatusServiceUnavailable, httpx.ErrCodeServiceUnavailable,
				"Server sedang sibuk. Silakan coba lagi beberapa saat.",
				"Server is busy. Please retry shortly.",
				nil,
			)
			return
		}
		if errors.Is(err, ErrPasswordTooShort) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Kata sandi minimal 10 karakter.",
				"Password must be at least 10 characters.",
				map[string]string{"password": "minimal 10 karakter"},
			)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal memproses pendaftaran.",
			"Failed to register account.",
			nil,
		)
		return
	}

	c.SetCookie(SessionCookieName, token, 30*24*3600, "/", "", false, true)

	httpx.Created(c, gin.H{
		"user":        user,
		"org":         org,
		"role":        role,
		"permissions": PermissionsForRole(user.StaffRole, role),
		"token":       token,
	})
}

type loginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
	Whatsapp string `json:"whatsapp"`
}

func (h *Handler) Login(c *gin.Context) {
	var req loginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Email dan kata sandi wajib diisi dengan benar.",
			"Valid email and password are required.",
			nil,
		)
		return
	}

	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	user, org, role, token, err := h.service.LoginWithContact(c.Request.Context(), req.Email, req.Password, req.Whatsapp, ip, ua)
	if err != nil {
		if errors.Is(err, ErrInvalidWhatsApp) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Nomor WhatsApp tidak valid (contoh: 081234567890).",
				"Invalid WhatsApp phone number.",
				map[string]string{"whatsapp": "format nomor WhatsApp tidak valid"},
			)
			return
		}
		if errors.Is(err, ErrRateLimited) {
			httpx.Error(c, http.StatusTooManyRequests, httpx.ErrCodeRateLimited,
				"Terlalu banyak percobaan masuk yang gagal. Silakan coba lagi dalam 15 menit.",
				"Too many failed login attempts. Please try again in 15 minutes.",
				nil,
			)
			return
		}
		if errors.Is(err, ErrUserSuspended) {
			httpx.Error(c, http.StatusForbidden, "AUTH_USER_SUSPENDED",
				"Akun Anda sedang dinonaktifkan oleh administrator. Silakan hubungi admin GiLabs.",
				"Your account has been suspended by an administrator. Please contact GiLabs admin.",
				nil,
			)
			return
		}
		if errors.Is(err, ErrOrgSuspended) {
			httpx.Error(c, http.StatusForbidden, "AUTH_ORG_SUSPENDED",
				"Organisasi Anda sedang ditangguhkan. Silakan hubungi dukungan GiLabs.",
				"Your organization is suspended. Please contact GiLabs support.",
				nil,
			)
			return
		}
		if errors.Is(err, ErrServerBusy) {
			httpx.Error(c, http.StatusServiceUnavailable, httpx.ErrCodeServiceUnavailable,
				"Server sedang sibuk. Silakan coba lagi beberapa saat.",
				"Server is busy. Please retry shortly.",
				nil,
			)
			return
		}
		if errors.Is(err, ErrInvalidCredentials) {
			httpx.Error(c, http.StatusUnauthorized, "AUTH_INVALID_CREDENTIALS",
				"Email atau kata sandi tidak valid.",
				"Invalid email or password.",
				nil,
			)
			return
		}

		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal melakukan proses masuk.",
			"Failed to process login.",
			nil,
		)
		return
	}

	// Set HttpOnly session cookie
	c.SetCookie(SessionCookieName, token, 30*24*3600, "/", "", false, true)

	httpx.Ok(c, gin.H{
		"user":        user,
		"org":         org,
		"role":        role,
		"permissions": PermissionsForRole(user.StaffRole, role),
		"token":       token, // For Bruno / Bearer header clients
	}, nil)
}

func (h *Handler) Logout(c *gin.Context) {
	sessionID := c.GetString(ContextKeySessionID)
	userID := c.GetString(ContextKeyUserID)
	var orgID *string
	if o := c.GetString(ContextKeyOrgID); o != "" {
		orgID = &o
	}

	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	_ = h.service.Logout(c.Request.Context(), sessionID, userID, orgID, ip, ua)

	// Clear session cookie
	c.SetCookie(SessionCookieName, "", -1, "/", "", false, true)

	httpx.Ok(c, gin.H{
		"message": "Berhasil keluar dari sesi.",
	}, nil)
}

func (h *Handler) Me(c *gin.Context) {
	user, _ := c.Get(ContextKeyUser)
	org, _ := c.Get(ContextKeyOrg)
	role := c.GetString(ContextKeyClientRole)
	perms, _ := c.Get(ContextKeyPermissions)

	httpx.Ok(c, gin.H{
		"user":        user,
		"org":         org,
		"role":        role,
		"permissions": perms,
	}, nil)
}

type forgotPasswordRequest struct {
	Email string `json:"email" binding:"required,email"`
}

func (h *Handler) ForgotPassword(c *gin.Context) {
	var req forgotPasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Email tidak valid.",
			"Invalid email address.",
			nil,
		)
		return
	}

	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	resetBaseURL := resolveAppBaseURL(c) + "/auth/reset-password"

	if err := h.service.ForgotPassword(c.Request.Context(), req.Email, resetBaseURL, ip, ua); err != nil {
		if errors.Is(err, ErrRateLimited) {
			httpx.Error(c, http.StatusTooManyRequests, httpx.ErrCodeRateLimited,
				"Terlalu banyak permintaan reset kata sandi. Silakan coba lagi nanti.",
				"Too many password reset requests. Please try again later.",
				nil,
			)
			return
		}
	}

	// Always return generic success message to prevent user enumeration
	httpx.Ok(c, gin.H{
		"message": "Jika email terdaftar, instruksi reset kata sandi telah dikirimkan.",
	}, nil)
}

type resetPasswordRequest struct {
	Token       string `json:"token" binding:"required"`
	NewPassword string `json:"new_password" binding:"required,min=10"`
}

func (h *Handler) ResetPassword(c *gin.Context) {
	var req resetPasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Kata sandi baru minimal 10 karakter.",
			"New password must be at least 10 characters.",
			nil,
		)
		return
	}

	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	if err := h.service.ResetPassword(c.Request.Context(), req.Token, req.NewPassword, ip, ua); err != nil {
		if errors.Is(err, ErrInvalidResetToken) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeBadRequest,
				"Tautan reset kata sandi tidak valid atau telah kedaluwarsa.",
				"Password reset token is invalid or has expired.",
				nil,
			)
			return
		}
		if errors.Is(err, ErrServerBusy) {
			httpx.Error(c, http.StatusServiceUnavailable, httpx.ErrCodeServiceUnavailable,
				"Server sedang sibuk. Silakan coba lagi beberapa saat.",
				"Server is busy. Please retry shortly.",
				nil,
			)
			return
		}
		if errors.Is(err, ErrPasswordTooShort) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Kata sandi baru minimal 10 karakter.",
				"New password must be at least 10 characters.",
				nil,
			)
			return
		}

		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal mengatur ulang kata sandi.",
			"Failed to reset password.",
			nil,
		)
		return
	}

	httpx.Ok(c, gin.H{
		"message": "Kata sandi berhasil diatur ulang. Silakan masuk dengan kata sandi baru Anda.",
	}, nil)
}

type changePasswordRequest struct {
	CurrentPassword string `json:"current_password" binding:"required"`
	NewPassword     string `json:"new_password" binding:"required,min=10"`
}

func (h *Handler) ChangePassword(c *gin.Context) {
	var req changePasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Kata sandi baru minimal 10 karakter.",
			"New password must be at least 10 characters.",
			nil,
		)
		return
	}

	userID := c.GetString(ContextKeyUserID)
	sessionID := c.GetString(ContextKeySessionID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	if err := h.service.ChangePassword(c.Request.Context(), userID, sessionID, req.CurrentPassword, req.NewPassword, ip, ua); err != nil {
		if errors.Is(err, ErrServerBusy) {
			httpx.Error(c, http.StatusServiceUnavailable, httpx.ErrCodeServiceUnavailable,
				"Server sedang sibuk. Silakan coba lagi beberapa saat.",
				"Server is busy. Please retry shortly.",
				nil,
			)
			return
		}
		if errors.Is(err, ErrInvalidCredentials) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeBadRequest,
				"Kata sandi lama tidak sesuai.",
				"Current password does not match.",
				nil,
			)
			return
		}
		if errors.Is(err, ErrServerBusy) {
			httpx.Error(c, http.StatusServiceUnavailable, httpx.ErrCodeServiceUnavailable,
				"Server sedang sibuk. Silakan coba lagi beberapa saat.",
				"Server is busy. Please retry shortly.",
				nil,
			)
			return
		}
		if errors.Is(err, ErrPasswordTooShort) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Kata sandi baru minimal 10 karakter.",
				"New password must be at least 10 characters.",
				nil,
			)
			return
		}

		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal mengubah kata sandi.",
			"Failed to change password.",
			nil,
		)
		return
	}

	httpx.Ok(c, gin.H{
		"message": "Kata sandi berhasil diperbarui.",
	}, nil)
}

type updateProfileRequest struct {
	Name     string `json:"name" binding:"required"`
	Whatsapp string `json:"whatsapp"`
}

func (h *Handler) UpdateProfile(c *gin.Context) {
	var req updateProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil || len(strings.TrimSpace(req.Name)) < 2 {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
			"Nama lengkap minimal 2 karakter wajib diisi.",
			"Full name (min 2 chars) is required.",
			map[string]string{"name": "minimal 2 karakter"},
		)
		return
	}

	userID := c.GetString(ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	updated, err := h.service.UpdateProfile(c.Request.Context(), userID, req.Name, req.Whatsapp, ip, ua)
	if err != nil {
		if errors.Is(err, ErrInvalidWhatsApp) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Nomor WhatsApp tidak valid (contoh: 081234567890).",
				"Invalid WhatsApp phone number.",
				map[string]string{"whatsapp": "format nomor WhatsApp tidak valid"},
			)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal memperbarui profil.",
			"Failed to update profile.",
			nil,
		)
		return
	}

	httpx.Ok(c, gin.H{
		"name":     updated.Name,
		"whatsapp": updated.Whatsapp,
		"user":     updated,
	}, nil)
}

// --- Invites ---

func (h *Handler) PreviewInvite(c *gin.Context) {
	token := c.Param("token")
	if token == "" {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeBadRequest, "Token undangan wajib ada.", "Invite token is required.", nil)
		return
	}

	invite, err := h.service.PreviewInvite(c.Request.Context(), token)
	if err != nil {
		httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound,
			"Undangan tidak ditemukan atau telah kedaluwarsa.",
			"Invite not found or has expired.",
			nil,
		)
		return
	}

	orgName := ""
	if invite.Org != nil {
		orgName = invite.Org.Name
	}

	httpx.Ok(c, gin.H{
		"email":      invite.Email,
		"role":       invite.Role,
		"org_name":   orgName,
		"expires_at": invite.ExpiresAt,
	}, nil)
}

type acceptInviteRequest struct {
	Name     string `json:"name" binding:"required"`
	Password string `json:"password"`
	Whatsapp string `json:"whatsapp"`
}

func (h *Handler) AcceptInvite(c *gin.Context) {
	token := c.Param("token")
	var req acceptInviteRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed, "Nama wajib diisi.", "Name is required.", nil)
		return
	}

	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	user, org, role, sessionToken, err := h.service.AcceptInviteWithContact(c.Request.Context(), token, req.Name, req.Password, req.Whatsapp, ip, ua)
	if err != nil {
		if errors.Is(err, ErrInvalidWhatsApp) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Nomor WhatsApp tidak valid (contoh: 081234567890).",
				"Invalid WhatsApp phone number.",
				map[string]string{"whatsapp": "format nomor WhatsApp tidak valid"},
			)
			return
		}
		if errors.Is(err, ErrInviteNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound,
				"Undangan tidak ditemukan atau telah kedaluwarsa.",
				"Invite not found or has expired.",
				nil,
			)
			return
		}
		if errors.Is(err, ErrServerBusy) {
			httpx.Error(c, http.StatusServiceUnavailable, httpx.ErrCodeServiceUnavailable,
				"Server sedang sibuk. Silakan coba lagi beberapa saat.",
				"Server is busy. Please retry shortly.",
				nil,
			)
			return
		}
		if errors.Is(err, ErrPasswordTooShort) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed,
				"Kata sandi akun baru minimal 10 karakter.",
				"New user password must be at least 10 characters.",
				nil,
			)
			return
		}

		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal menerima undangan.",
			"Failed to accept invite.",
			nil,
		)
		return
	}

	c.SetCookie(SessionCookieName, sessionToken, 30*24*3600, "/", "", false, true)

	httpx.Ok(c, gin.H{
		"user":        user,
		"org":         org,
		"role":        role,
		"permissions": PermissionsForRole(user.StaffRole, role),
		"token":       sessionToken,
	}, nil)
}

// --- Organization Endpoints ---

func (h *Handler) GetCurrentOrg(c *gin.Context) {
	orgVal, exists := c.Get(ContextKeyOrg)
	if !exists {
		httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound, "Organisasi tidak ditemukan.", "Organization not found.", nil)
		return
	}
	httpx.Ok(c, orgVal, nil)
}

type updateOrgRequest struct {
	Name string `json:"name" binding:"required"`
}

func (h *Handler) UpdateCurrentOrg(c *gin.Context) {
	var req updateOrgRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed, "Nama usaha wajib diisi.", "Business name is required.", nil)
		return
	}

	orgID := c.GetString(ContextKeyOrgID)
	userID := c.GetString(ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	org, err := h.service.UpdateCurrentOrg(c.Request.Context(), orgID, userID, req.Name, ip, ua)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound, "Organisasi tidak ditemukan.", "Organization not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal, "Gagal memperbarui organisasi.", "Failed to update organization.", nil)
		return
	}

	httpx.Ok(c, org, nil)
}

// --- Team Endpoints ---

func (h *Handler) ListTeamMembers(c *gin.Context) {
	orgID := c.GetString(ContextKeyOrgID)
	members, invites, err := h.service.ListTeam(c.Request.Context(), orgID)
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal, "Gagal memuat tim.", "Failed to load team.", nil)
		return
	}

	httpx.Ok(c, gin.H{
		"members": members,
		"invites": invites,
	}, nil)
}

type inviteTeamRequest struct {
	Email string `json:"email" binding:"required,email"`
	Role  string `json:"role" binding:"required"`
}

func (h *Handler) InviteTeamMember(c *gin.Context) {
	var req inviteTeamRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed, "Email dan peran wajib diisi dengan benar.", "Valid email and role are required.", nil)
		return
	}

	if req.Role != RoleClientOwner && req.Role != RoleClientMember {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed, "Peran harus client_owner atau client_member.", "Role must be client_owner or client_member.", nil)
		return
	}

	orgID := c.GetString(ContextKeyOrgID)
	userID := c.GetString(ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	inviteBaseURL := resolveAppBaseURL(c) + "/auth/invite"

	invite, err := h.service.InviteTeamMember(c.Request.Context(), orgID, userID, req.Email, req.Role, inviteBaseURL, ip, ua)
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal, "Gagal membuat undangan tim.", "Failed to create team invite.", nil)
		return
	}

	httpx.Ok(c, invite, nil)
}

func (h *Handler) DeleteTeamInvite(c *gin.Context) {
	inviteID := c.Param("id")
	orgID := c.GetString(ContextKeyOrgID)
	userID := c.GetString(ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	if err := h.service.DeleteInvite(c.Request.Context(), orgID, userID, inviteID, ip, ua); err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound, "Undangan tidak ditemukan.", "Invite not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal, "Gagal membatalkan undangan.", "Failed to cancel invite.", nil)
		return
	}

	httpx.Ok(c, gin.H{"message": "Undangan berhasil dibatalkan."}, nil)
}

type updateMemberRoleRequest struct {
	Role string `json:"role" binding:"required"`
}

func (h *Handler) UpdateMemberRole(c *gin.Context) {
	memberID := c.Param("id")
	var req updateMemberRoleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed, "Peran baru wajib diisi.", "New role is required.", nil)
		return
	}

	orgID := c.GetString(ContextKeyOrgID)
	userID := c.GetString(ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	if err := h.service.UpdateMemberRole(c.Request.Context(), orgID, userID, memberID, req.Role, ip, ua); err != nil {
		if errors.Is(err, ErrLastOwnerCannotBeDemoted) {
			httpx.Error(c, http.StatusConflict, httpx.ErrCodeConflict,
				"Organisasi wajib memiliki minimal satu pemilik.",
				"Organization must have at least one owner.",
				nil,
			)
			return
		}
		if errors.Is(err, gorm.ErrRecordNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound, "Anggota tidak ditemukan.", "Member not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal, "Gagal memperbarui peran anggota.", "Failed to update member role.", nil)
		return
	}

	httpx.Ok(c, gin.H{"message": "Peran anggota berhasil diperbarui."}, nil)
}

func (h *Handler) DeleteTeamMember(c *gin.Context) {
	memberID := c.Param("id")
	orgID := c.GetString(ContextKeyOrgID)
	userID := c.GetString(ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	if err := h.service.DeleteMember(c.Request.Context(), orgID, userID, memberID, ip, ua); err != nil {
		if errors.Is(err, ErrLastOwnerCannotBeRemoved) {
			httpx.Error(c, http.StatusConflict, httpx.ErrCodeConflict,
				"Pemilik terakhir tidak dapat dihapus dari organisasi.",
				"Last owner cannot be removed from organization.",
				nil,
			)
			return
		}
		if errors.Is(err, gorm.ErrRecordNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound, "Anggota tidak ditemukan.", "Member not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal, "Gagal menghapus anggota.", "Failed to remove member.", nil)
		return
	}

	httpx.Ok(c, gin.H{"message": "Anggota berhasil dihapus dari organisasi."}, nil)
}

// --- Staff Endpoints ---

func (h *Handler) StaffListOrgs(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ := strconv.Atoi(c.DefaultQuery("per_page", "20"))
	q := c.Query("q")
	status := c.Query("status")
	realOrgsOnly := c.Query("real_orgs") == "true"

	if page < 1 {
		page = 1
	}
	if perPage < 1 || perPage > 100 {
		perPage = 20
	}

	orgs, total, err := h.service.ListOrgs(c.Request.Context(), page, perPage, q, status, realOrgsOnly)
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal, "Gagal memuat daftar organisasi.", "Failed to load organizations.", nil)
		return
	}

	httpx.Ok(c, orgs, &httpx.Meta{
		Page:    page,
		PerPage: perPage,
		Total:   total,
	})
}

type staffCreateOrgRequest struct {
	Name            string `json:"name" binding:"required"`
	Slug            string `json:"slug" binding:"required"`
	ActiveSlotLimit int    `json:"active_slot_limit"`
}

func (h *Handler) StaffCreateOrg(c *gin.Context) {
	var req staffCreateOrgRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed, "Nama dan slug organisasi wajib diisi.", "Name and slug are required.", nil)
		return
	}

	staffUserID := c.GetString(ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	org, err := h.service.CreateOrg(c.Request.Context(), staffUserID, req.Name, req.Slug, req.ActiveSlotLimit, ip, ua)
	if err != nil {
		if strings.Contains(err.Error(), "duplicate") || strings.Contains(err.Error(), "unique") {
			httpx.Error(c, http.StatusConflict, httpx.ErrCodeConflict, "Slug organisasi sudah digunakan.", "Organization slug is already in use.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal, "Gagal membuat organisasi.", "Failed to create organization.", nil)
		return
	}

	httpx.Ok(c, org, nil)
}

func (h *Handler) StaffGetOrg(c *gin.Context) {
	id := c.Param("id")
	org, err := h.service.GetOrg(c.Request.Context(), id)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound, "Organisasi tidak ditemukan.", "Organization not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal, "Gagal memuat organisasi.", "Failed to get organization.", nil)
		return
	}
	httpx.Ok(c, org, nil)
}

type staffUpdateOrgRequest struct {
	Name            *string `json:"name"`
	Status          *string `json:"status"`
	ActiveSlotLimit *int    `json:"active_slot_limit"`
}

func (h *Handler) StaffUpdateOrg(c *gin.Context) {
	id := c.Param("id")
	var req staffUpdateOrgRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed, "Format data tidak valid.", "Invalid request format.", nil)
		return
	}

	staffUserID := c.GetString(ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	org, err := h.service.UpdateOrg(c.Request.Context(), staffUserID, id, req.Name, req.Status, req.ActiveSlotLimit, ip, ua)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound, "Organisasi tidak ditemukan.", "Organization not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal, "Gagal memperbarui organisasi.", "Failed to update organization.", nil)
		return
	}

	httpx.Ok(c, org, nil)
}

type staffInviteFirstOwnerRequest struct {
	Email string `json:"email" binding:"required,email"`
}

func (h *Handler) StaffInviteFirstOwner(c *gin.Context) {
	orgID := c.Param("id")
	var req staffInviteFirstOwnerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed, "Email pemilik pertama wajib diisi dengan benar.", "Valid email is required.", nil)
		return
	}

	staffUserID := c.GetString(ContextKeyUserID)
	ip := c.ClientIP()
	ua := c.Request.UserAgent()

	inviteBaseURL := resolveAppBaseURL(c) + "/auth/invite"

	invite, err := h.service.InviteFirstOwner(c.Request.Context(), staffUserID, orgID, req.Email, inviteBaseURL, ip, ua)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			httpx.Error(c, http.StatusNotFound, httpx.ErrCodeNotFound, "Organisasi tidak ditemukan.", "Organization not found.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal, "Gagal membuat undangan pemilik.", "Failed to create owner invite.", nil)
		return
	}

	httpx.Ok(c, invite, nil)
}

func (h *Handler) StaffListAuditLogs(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	perPage, _ := strconv.Atoi(c.DefaultQuery("per_page", "20"))
	var orgID *string
	if o := c.Query("org_id"); o != "" {
		orgID = &o
	}
	action := c.Query("action")
	from := c.Query("from")
	to := c.Query("to")

	if page < 1 {
		page = 1
	}
	if perPage < 1 || perPage > 100 {
		perPage = 20
	}

	logs, total, err := h.service.ListAuditLogs(c.Request.Context(), orgID, action, from, to, page, perPage)
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal, "Gagal memuat log audit.", "Failed to load audit logs.", nil)
		return
	}

	httpx.Ok(c, logs, &httpx.Meta{
		Page:    page,
		PerPage: perPage,
		Total:   total,
	})
}

// --- Notification Preferences Handlers ---

func (h *Handler) GetNotificationPreferences(c *gin.Context) {
	userID := c.GetString(ContextKeyUserID)
	if userID == "" {
		httpx.Error(c, http.StatusUnauthorized, httpx.ErrCodeUnauthorized, "Autentikasi diperlukan.", "Authentication required.", nil)
		return
	}

	prefs, err := h.service.GetNotificationPreferences(c.Request.Context(), userID)
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal, "Gagal memuat preferensi notifikasi.", "Failed to load notification preferences.", nil)
		return
	}

	httpx.Ok(c, gin.H{"preferences": prefs}, nil)
}

type updateNotificationPrefRequest struct {
	Key     string `json:"key" binding:"required"`
	Enabled bool   `json:"enabled"`
}

func (h *Handler) UpdateNotificationPreferences(c *gin.Context) {
	userID := c.GetString(ContextKeyUserID)
	if userID == "" {
		httpx.Error(c, http.StatusUnauthorized, httpx.ErrCodeUnauthorized, "Autentikasi diperlukan.", "Authentication required.", nil)
		return
	}

	var req updateNotificationPrefRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed, "Kunci preferensi tidak valid.", "Invalid preference key.", nil)
		return
	}

	err := h.service.UpdateNotificationPreference(c.Request.Context(), userID, req.Key, req.Enabled)
	if err != nil {
		if errors.Is(err, ErrSecurityNotificationCannotBeDisabled) {
			httpx.Error(c, http.StatusBadRequest, "NOTIFICATION_SECURITY_LOCKED", "Email keamanan dan keselamatan tidak dapat dinonaktifkan.", "Security notifications cannot be disabled.", nil)
			return
		}
		if errors.Is(err, ErrInvalidNotificationKey) {
			httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed, "Kategori notifikasi tidak valid.", "Invalid notification category.", nil)
			return
		}
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal, "Gagal memperbarui preferensi notifikasi.", "Failed to update notification preferences.", nil)
		return
	}

	prefs, err := h.service.GetNotificationPreferences(c.Request.Context(), userID)
	if err != nil {
		httpx.Ok(c, gin.H{"message": "Preferensi berhasil disimpan."}, nil)
		return
	}

	httpx.Ok(c, gin.H{
		"message":     "Preferensi notifikasi berhasil diperbarui.",
		"preferences": prefs,
	}, nil)
}

// StaffListTeamMembers lists members and pending invites for a specific organization in staff console.
func (h *Handler) StaffListTeamMembers(c *gin.Context) {
	orgID := c.Param("id")
	if orgID == "" {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeBadRequest, "ID organisasi diperlukan.", "Organization ID is required.", nil)
		return
	}

	members, invites, err := h.service.ListTeam(c.Request.Context(), orgID)
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal, "Gagal memuat tim klien.", "Failed to load client team.", nil)
		return
	}

	httpx.Ok(c, gin.H{
		"members": members,
		"invites": invites,
	}, nil)
}

// GetSupportContact returns the configured GiLabs admin WhatsApp contact (wa.me link) for authenticated users.
func (h *Handler) GetSupportContact(c *gin.Context) {
	contact, err := h.service.GetAdminSupportContact(c.Request.Context())
	if err != nil {
		httpx.Error(c, http.StatusInternalServerError, httpx.ErrCodeInternal,
			"Gagal memuat kontak admin.",
			"Failed to load support contact.",
			nil,
		)
		return
	}
	httpx.Ok(c, contact, nil)
}

var sseWriteTimeoutNs atomic.Int64

func init() {
	sseWriteTimeoutNs.Store(int64(10 * time.Second))
}

// SetSSEWriteTimeout configures the per-flush write deadline for SSE connections.
func SetSSEWriteTimeout(d time.Duration) {
	if d > 0 {
		sseWriteTimeoutNs.Store(int64(d))
	}
}

// CurrentSSEWriteTimeout returns the configured per-flush write deadline for SSE streams.
func CurrentSSEWriteTimeout() time.Duration {
	return time.Duration(sseWriteTimeoutNs.Load())
}

func currentSSEWriteTimeout() time.Duration {
	return CurrentSSEWriteTimeout()
}

// EventsStream streams realtime organization-scoped events over SSE.
func (h *Handler) EventsStream(c *gin.Context) {
	orgID := c.GetString(ContextKeyOrgID)
	ch, err := DefaultEventHub().TrySubscribeOrg(orgID)
	if err != nil {
		if errors.Is(err, ErrSSECapacityReached) {
			httpx.Error(c, http.StatusTooManyRequests, httpx.ErrCodeRateLimited,
				"Koneksi realtime mencapai batas kapasitas. Silakan coba lagi sebentar.",
				"Realtime connection limit reached. Please retry shortly.",
				nil,
			)
			return
		}
		httpx.Error(c, http.StatusServiceUnavailable, httpx.ErrCodeServiceUnavailable,
			"Layanan realtime sedang berhenti.",
			"Realtime service unavailable.",
			nil,
		)
		return
	}
	defer DefaultEventHub().UnsubscribeOrg(orgID, ch)
	serveEventSSE(c, ch)
}

// StaffEventsStream streams realtime role-scoped events for staff over SSE.
func (h *Handler) StaffEventsStream(c *gin.Context) {
	staffRole := c.GetString(ContextKeyStaffRole)
	ch, err := DefaultEventHub().TrySubscribeStaffRole(staffRole)
	if err != nil {
		if errors.Is(err, ErrSSECapacityReached) {
			httpx.Error(c, http.StatusTooManyRequests, httpx.ErrCodeRateLimited,
				"Koneksi realtime staf mencapai batas kapasitas.",
				"Staff realtime connection limit reached.",
				nil,
			)
			return
		}
		httpx.Error(c, http.StatusServiceUnavailable, httpx.ErrCodeServiceUnavailable,
			"Layanan realtime sedang berhenti.",
			"Realtime service unavailable.",
			nil,
		)
		return
	}
	defer DefaultEventHub().UnsubscribeStaffRole(staffRole, ch)
	serveEventSSE(c, ch)
}

func writeSSEFrame(c *gin.Context, rc *http.ResponseController, frame string) bool {
	_ = rc.SetWriteDeadline(time.Now().Add(currentSSEWriteTimeout()))
	if _, err := c.Writer.WriteString(frame); err != nil {
		return false
	}
	c.Writer.Flush()
	return true
}

func serveEventSSE(c *gin.Context, ch <-chan RealtimeEvent) {
	rc := http.NewResponseController(c.Writer)

	c.Header("Content-Type", "text/event-stream")
	c.Header("Cache-Control", "no-cache, no-transform")
	c.Header("Connection", "keep-alive")
	c.Header("X-Accel-Buffering", "no")

	if !writeSSEFrame(c, rc, "event: ready\ndata: {\"status\":\"connected\"}\n\n") {
		return
	}

	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

	ctx := c.Request.Context()
	for {
		select {
		case <-ctx.Done():
			return
		case evt, ok := <-ch:
			if !ok {
				return
			}
			payload, err := json.Marshal(evt)
			if err != nil {
				continue
			}
			if !writeSSEFrame(c, rc, "id: "+evt.ID+"\nevent: event\ndata: "+string(payload)+"\n\n") {
				return
			}
		case <-ticker.C:
			if !writeSSEFrame(c, rc, ": ping\n\n") {
				return
			}
		}
	}
}
