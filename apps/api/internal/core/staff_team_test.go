package core_test

import (
	"context"
	"encoding/json"
	"net/http"
	"slices"
	"testing"

	"github.com/google/uuid"
	"gilabs.id/portal/api/internal/core"
)

func TestAdminRolePermissionsExcludeEngineeringTools(t *testing.T) {
	adminPerms := core.PermissionsForRole(core.StaffRoleAdmin, "")
	forbiddenForAdmin := []string{
		core.PermBacklogRead,
		core.PermBacklogApprove,
		core.PermBacklogSchedule,
		core.PermMaintenanceRead,
		core.PermMaintenanceManage,
	}
	for _, p := range forbiddenForAdmin {
		if slices.Contains(adminPerms, p) {
			t.Fatalf("staff_admin must NOT have engineering permission %q", p)
		}
	}

	requiredForAdmin := []string{
		core.PermStaffAccess,
		core.PermStaffOrgsManage,
		core.PermStaffFeedbackManage,
		core.PermStaffTeamManage,
		core.PermBillingManage,
	}
	for _, p := range requiredForAdmin {
		if !slices.Contains(adminPerms, p) {
			t.Fatalf("staff_admin must have permission %q", p)
		}
	}

	engPerms := core.PermissionsForRole(core.StaffRoleEngineer, "")
	if slices.Contains(engPerms, core.PermStaffTeamManage) {
		t.Fatalf("staff_engineer must NOT have %q", core.PermStaffTeamManage)
	}
	if !slices.Contains(engPerms, core.PermBacklogRead) || !slices.Contains(engPerms, core.PermMaintenanceManage) {
		t.Fatalf("staff_engineer must retain backlog & maintenance permissions")
	}
}

func TestStaffTeamManagementLifecycleAndRBAC(t *testing.T) {
	gormDB, svc := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	suffix := uuid.NewString()[:8]

	// Ensure a known active admin exists for this test
	adminEmail := "team-admin-" + suffix + "@gilabs.id"
	adminUser, err := svc.CreateStaff(ctx, adminEmail, "Admin Utama", "PasswordKuat123!", core.StaffRoleAdmin)
	if err != nil {
		t.Fatalf("CreateStaff admin failed: %v", err)
	}
	_, _, _, adminToken, err := svc.LoginWithContact(ctx, adminEmail, "PasswordKuat123!", "", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("Login admin failed: %v", err)
	}

	// Create an engineer and a client for RBAC checks
	engEmail := "team-eng-" + suffix + "@gilabs.id"
	_, err = svc.CreateStaff(ctx, engEmail, "Engineer Existing", "PasswordKuat123!", core.StaffRoleEngineer)
	if err != nil {
		t.Fatalf("CreateStaff engineer failed: %v", err)
	}
	_, _, _, engToken, err := svc.LoginWithContact(ctx, engEmail, "PasswordKuat123!", "", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("Login engineer failed: %v", err)
	}

	_, _, _, clientToken, err := svc.Register(ctx, "Client User", "PT Klien "+suffix, "team-client-"+suffix+"@example.com", "PasswordKuat123!", "081234567895", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("Register client failed: %v", err)
	}

	r := setupFeedbackRouter(svc)

	// 1. RBAC: client and engineer MUST receive 403 on /api/v1/staff/team
	for _, tok := range []string{clientToken, engToken} {
		w := doJSONReq(r, http.MethodGet, "/api/v1/staff/team", tok, nil)
		if w.Code != http.StatusForbidden {
			t.Fatalf("expected 403 on /api/v1/staff/team for non-admin, got %d: %s", w.Code, w.Body.String())
		}
	}

	// 2. Admin creates a new developer
	newDevEmail := "new-dev-" + suffix + "@gilabs.id"
	wCreate := doJSONReq(r, http.MethodPost, "/api/v1/staff/team", adminToken, map[string]any{
		"name":               "Raka Developer",
		"email":              newDevEmail,
		"whatsapp":           "081298765432",
		"staff_role":         core.StaffRoleEngineer,
		"password":           "DevPassKuat123!",
		"send_welcome_email": false,
	})
	if wCreate.Code != http.StatusCreated {
		t.Fatalf("expected 201 creating developer, got %d: %s", wCreate.Code, wCreate.Body.String())
	}
	var createResp struct {
		Data core.StaffMemberView `json:"data"`
	}
	_ = json.Unmarshal(wCreate.Body.Bytes(), &createResp)
	devID := createResp.Data.ID
	if devID == "" || createResp.Data.StaffRole != core.StaffRoleEngineer || createResp.Data.Status != core.UserStatusActive {
		t.Fatalf("unexpected created developer payload: %+v", createResp.Data)
	}

	// Duplicate email returns 409
	wDup := doJSONReq(r, http.MethodPost, "/api/v1/staff/team", adminToken, map[string]any{
		"name":       "Duplicate Dev",
		"email":      newDevEmail,
		"staff_role": core.StaffRoleEngineer,
		"password":   "DevPassKuat123!",
	})
	if wDup.Code != http.StatusConflict {
		t.Fatalf("expected 409 for duplicate email, got %d: %s", wDup.Code, wDup.Body.String())
	}

	// Newly created developer can log in
	_, _, _, devToken, err := svc.LoginWithContact(ctx, newDevEmail, "DevPassKuat123!", "", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("expected new developer login to succeed, got: %v", err)
	}

	// 3. List team shows active session count for the developer
	wList := doJSONReq(r, http.MethodGet, "/api/v1/staff/team?q="+newDevEmail, adminToken, nil)
	if wList.Code != http.StatusOK {
		t.Fatalf("expected 200 listing team, got %d: %s", wList.Code, wList.Body.String())
	}
	var listResp struct {
		Data core.StaffTeamListResult `json:"data"`
	}
	_ = json.Unmarshal(wList.Body.Bytes(), &listResp)
	if len(listResp.Data.Items) != 1 || listResp.Data.Items[0].ActiveSessionCount < 1 {
		t.Fatalf("expected 1 developer with active session, got %+v", listResp.Data)
	}

	// 4. Revoke sessions invalidates developer token
	wRevoke := doJSONReq(r, http.MethodPost, "/api/v1/staff/team/"+devID+"/revoke-sessions", adminToken, nil)
	if wRevoke.Code != http.StatusOK {
		t.Fatalf("expected 200 revoking sessions, got %d: %s", wRevoke.Code, wRevoke.Body.String())
	}
	wMeAfterRevoke := doJSONReq(r, http.MethodGet, "/api/v1/auth/me", devToken, nil)
	if wMeAfterRevoke.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 after revoking sessions, got %d", wMeAfterRevoke.Code)
	}

	// 5. Suspend developer blocks login with 403 AUTH_USER_SUSPENDED
	wSuspend := doJSONReq(r, http.MethodPatch, "/api/v1/staff/team/"+devID, adminToken, map[string]any{
		"status": core.UserStatusSuspended,
	})
	if wSuspend.Code != http.StatusOK {
		t.Fatalf("expected 200 suspending developer, got %d: %s", wSuspend.Code, wSuspend.Body.String())
	}
	wLoginSuspended := doJSONReq(r, http.MethodPost, "/api/v1/auth/login", "", map[string]string{
		"email":    newDevEmail,
		"password": "DevPassKuat123!",
	})
	if wLoginSuspended.Code != http.StatusForbidden {
		t.Fatalf("expected 403 login for suspended staff, got %d: %s", wLoginSuspended.Code, wLoginSuspended.Body.String())
	}

	// Re-activate developer & reset password directly
	wActivate := doJSONReq(r, http.MethodPatch, "/api/v1/staff/team/"+devID, adminToken, map[string]any{
		"status": core.UserStatusActive,
		"name":   "Raka Senior Dev",
	})
	if wActivate.Code != http.StatusOK {
		t.Fatalf("expected 200 reactivating developer, got %d: %s", wActivate.Code, wActivate.Body.String())
	}

	wResetPass := doJSONReq(r, http.MethodPost, "/api/v1/staff/team/"+devID+"/reset-password", adminToken, map[string]any{
		"mode":         "set",
		"new_password": "NewDevPassword999!",
	})
	if wResetPass.Code != http.StatusOK {
		t.Fatalf("expected 200 resetting password, got %d: %s", wResetPass.Code, wResetPass.Body.String())
	}
	if _, _, _, _, err := svc.LoginWithContact(ctx, newDevEmail, "DevPassKuat123!", "", "127.0.0.1", "go-test"); err == nil {
		t.Fatal("expected old password to fail after reset")
	}
	if _, _, _, _, err := svc.LoginWithContact(ctx, newDevEmail, "NewDevPassword999!", "", "127.0.0.1", "go-test"); err != nil {
		t.Fatalf("expected new password login to succeed, got: %v", err)
	}

	// 6. Self-protection: admin cannot suspend or delete themselves
	wSelfSuspend := doJSONReq(r, http.MethodPatch, "/api/v1/staff/team/"+adminUser.ID, adminToken, map[string]any{
		"status": core.UserStatusSuspended,
	})
	if wSelfSuspend.Code != http.StatusConflict {
		t.Fatalf("expected 409 self-suspend protection, got %d: %s", wSelfSuspend.Code, wSelfSuspend.Body.String())
	}
	wSelfDelete := doJSONReq(r, http.MethodDelete, "/api/v1/staff/team/"+adminUser.ID, adminToken, nil)
	if wSelfDelete.Code != http.StatusConflict {
		t.Fatalf("expected 409 self-delete protection, got %d: %s", wSelfDelete.Code, wSelfDelete.Body.String())
	}

	// 7. Delete developer succeeds
	wDelete := doJSONReq(r, http.MethodDelete, "/api/v1/staff/team/"+devID, adminToken, nil)
	if wDelete.Code != http.StatusOK {
		t.Fatalf("expected 200 deleting developer, got %d: %s", wDelete.Code, wDelete.Body.String())
	}
}
