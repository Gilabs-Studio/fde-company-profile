package core_test

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/platform/httpx"
)

func setupFeedbackRouter(svc *core.Service) *gin.Engine {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(httpx.RequireRequestedWith())
	v1 := r.Group("/api/v1")
	core.RegisterRoutes(v1, svc)
	return r
}

func doJSONReq(r *gin.Engine, method, path, token string, body any) *httptest.ResponseRecorder {
	var buf bytes.Buffer
	if body != nil {
		_ = json.NewEncoder(&buf).Encode(body)
	}
	req := httptest.NewRequest(method, path, &buf)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Requested-With", "app")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	return w
}

func TestFeedbackLifecycleAndRBAC(t *testing.T) {
	gormDB, svc := setupTestDB(t)
	if gormDB == nil {
		return
	}

	ctx := context.Background()
	suffix := uuid.NewString()[:8]

	// Create client user + org
	clientEmail := "fb-client-" + suffix + "@example.com"
	_, _, _, clientToken, err := svc.Register(ctx, "Klien Uji", "Toko Uji "+suffix, clientEmail, "PasswordKuat123!", "081234567890", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("Register client failed: %v", err)
	}

	// Create engineer + admin staff users
	engEmail := "fb-eng-" + suffix + "@gilabs.id"
	_, err = svc.CreateStaff(ctx, engEmail, "Staff Engineer", "PasswordKuat123!", core.StaffRoleEngineer)
	if err != nil {
		t.Fatalf("CreateStaff engineer failed: %v", err)
	}
	_, _, _, engToken, err := svc.LoginWithContact(ctx, engEmail, "PasswordKuat123!", "", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("Login engineer failed: %v", err)
	}

	adminEmail := "fb-admin-" + suffix + "@gilabs.id"
	_, err = svc.CreateStaff(ctx, adminEmail, "Staff Admin", "PasswordKuat123!", core.StaffRoleAdmin)
	if err != nil {
		t.Fatalf("CreateStaff admin failed: %v", err)
	}
	_, _, _, adminToken, err := svc.LoginWithContact(ctx, adminEmail, "PasswordKuat123!", "", "127.0.0.1", "go-test")
	if err != nil {
		t.Fatalf("Login admin failed: %v", err)
	}

	r := setupFeedbackRouter(svc)

	// 1. Validation failure for short feedback message
	wShort := doJSONReq(r, http.MethodPost, "/api/v1/feedback", clientToken, map[string]string{
		"category": "saran",
		"message":  "ok",
	})
	if wShort.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for short feedback, got %d: %s", wShort.Code, wShort.Body.String())
	}

	// 2. Client submits valid feedback -> 201 Created
	wCreate := doJSONReq(r, http.MethodPost, "/api/v1/feedback", clientToken, map[string]string{
		"category": "saran",
		"message":  "Tolong tambahkan notifikasi status project yang lebih ringkas.",
	})
	if wCreate.Code != http.StatusCreated {
		t.Fatalf("expected 201 for valid feedback, got %d: %s", wCreate.Code, wCreate.Body.String())
	}

	var createEnv struct {
		Success bool          `json:"success"`
		Data    core.Feedback `json:"data"`
	}
	if err := json.Unmarshal(wCreate.Body.Bytes(), &createEnv); err != nil {
		t.Fatalf("unmarshal create feedback: %v", err)
	}
	fbID := createEnv.Data.ID
	if fbID == "" || createEnv.Data.Status != core.FeedbackStatusUnread {
		t.Fatalf("unexpected feedback payload: %+v", createEnv.Data)
	}

	// 3. Client lists own feedback -> 200 OK
	wMine := doJSONReq(r, http.MethodGet, "/api/v1/feedback/mine", clientToken, nil)
	if wMine.Code != http.StatusOK {
		t.Fatalf("expected 200 for /feedback/mine, got %d: %s", wMine.Code, wMine.Body.String())
	}

	// 4. Client and staff_engineer are forbidden from admin feedback inbox
	for _, tc := range []struct {
		name  string
		token string
	}{
		{name: "client", token: clientToken},
		{name: "staff_engineer", token: engToken},
	} {
		wList := doJSONReq(r, http.MethodGet, "/api/v1/staff/feedbacks", tc.token, nil)
		if wList.Code != http.StatusForbidden {
			t.Fatalf("%s expected 403 on GET /staff/feedbacks, got %d", tc.name, wList.Code)
		}
		wPatch := doJSONReq(r, http.MethodPatch, "/api/v1/staff/feedbacks/"+fbID, tc.token, map[string]string{"status": "read"})
		if wPatch.Code != http.StatusForbidden {
			t.Fatalf("%s expected 403 on PATCH /staff/feedbacks/:id, got %d", tc.name, wPatch.Code)
		}
	}

	// 5. staff_admin checks summary, filters list, and toggles read -> unread
	wSummary := doJSONReq(r, http.MethodGet, "/api/v1/staff/feedbacks/summary", adminToken, nil)
	if wSummary.Code != http.StatusOK {
		t.Fatalf("expected 200 on summary, got %d: %s", wSummary.Code, wSummary.Body.String())
	}

	wList := doJSONReq(r, http.MethodGet, "/api/v1/staff/feedbacks?status=unread&category=saran&q=notifikasi", adminToken, nil)
	if wList.Code != http.StatusOK {
		t.Fatalf("expected 200 on admin list, got %d: %s", wList.Code, wList.Body.String())
	}
	var listEnv struct {
		Data []core.Feedback `json:"data"`
	}
	if err := json.Unmarshal(wList.Body.Bytes(), &listEnv); err != nil {
		t.Fatalf("unmarshal list: %v", err)
	}
	found := false
	for _, it := range listEnv.Data {
		if it.ID == fbID {
			found = true
			break
		}
	}
	if !found {
		t.Fatalf("expected created feedback %s in admin list", fbID)
	}

	wRead := doJSONReq(r, http.MethodPatch, "/api/v1/staff/feedbacks/"+fbID, adminToken, map[string]string{"status": "read"})
	if wRead.Code != http.StatusOK {
		t.Fatalf("expected 200 marking feedback read, got %d: %s", wRead.Code, wRead.Body.String())
	}
	var readEnv struct {
		Data core.Feedback `json:"data"`
	}
	_ = json.Unmarshal(wRead.Body.Bytes(), &readEnv)
	if readEnv.Data.Status != core.FeedbackStatusRead || readEnv.Data.ReadAt == nil {
		t.Fatalf("expected status=read and non-nil read_at, got %+v", readEnv.Data)
	}

	wUnread := doJSONReq(r, http.MethodPatch, "/api/v1/staff/feedbacks/"+fbID, adminToken, map[string]string{"status": "unread"})
	if wUnread.Code != http.StatusOK {
		t.Fatalf("expected 200 marking feedback unread, got %d: %s", wUnread.Code, wUnread.Body.String())
	}
}
