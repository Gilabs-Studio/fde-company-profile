package core_test

import (
	"archive/zip"
	"bytes"
	"context"
	"errors"
	"image"
	"image/color"
	"image/png"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gilabs.id/portal/api/internal/core"
	"gilabs.id/portal/api/internal/platform/httpx"
	"gilabs.id/portal/api/internal/platform/logger"
	"gilabs.id/portal/api/internal/platform/storage"
)

func TestAssetLifecycleAndAutoCleanup(t *testing.T) {
	gormDB, _ := setupTestDB(t)
	if gormDB == nil {
		return
	}

	store, err := storage.NewLocalStorage(t.TempDir())
	if err != nil {
		t.Fatalf("NewLocalStorage: %v", err)
	}

	assetSvc := core.NewAssetService(gormDB, store, core.AssetRetentionPolicy{
		MediaRetentionDays:  30,
		SourceRetentionDays: 90,
		DBRetentionDays:     180,
	}, logger.New("test"))

	ctx := context.Background()
	orgA := "org-asset-a-" + uuid.NewString()[:8]
	orgB := "org-asset-b-" + uuid.NewString()[:8]

	// Create valid PNG
	img := image.NewRGBA(image.Rect(0, 0, 120, 80))
	for y := 0; y < 80; y++ {
		for x := 0; x < 120; x++ {
			img.SetRGBA(x, y, color.RGBA{R: 20, G: 150, B: 200, A: 255})
		}
	}
	var pngBuf bytes.Buffer
	_ = png.Encode(&pngBuf, img)

	// 1. Client cannot upload source_code directly
	_, err = assetSvc.UploadAsset(ctx, core.UploadAssetInput{
		OrgID:        orgA,
		Category:     core.AssetCategorySourceCode,
		OriginalName: "hack.zip",
		Reader:       bytes.NewReader(pngBuf.Bytes()),
		UploaderID:   "u1",
		UploaderName: "Client",
		UploaderRole: "client",
		IsStaff:      false,
	})
	if !errors.Is(err, core.ErrAssetForbidden) {
		t.Fatalf("expected ErrAssetForbidden for client source_code upload, got: %v", err)
	}

	// 2. Client uploads reference image -> succeeds and compressed
	refAsset, err := assetSvc.UploadAsset(ctx, core.UploadAssetInput{
		OrgID:                orgA,
		RequestRef:           "req-1",
		RequestTitleSnapshot: "Portal Demo",
		Category:             core.AssetCategoryClientReference,
		OriginalName:         "ref.png",
		OriginalSizeBytes:    int64(pngBuf.Len()),
		Reader:               bytes.NewReader(pngBuf.Bytes()),
		UploaderID:           "u1",
		UploaderName:         "Client Owner",
		UploaderRole:         "client",
		IsStaff:              false,
	})
	if err != nil {
		t.Fatalf("UploadAsset reference failed: %v", err)
	}

	// 3. Tenant isolation: Org B gets ErrAssetNotFound
	_, err = assetSvc.GetAsset(ctx, orgB, refAsset.ID, false)
	if !errors.Is(err, core.ErrAssetNotFound) {
		t.Fatalf("expected ErrAssetNotFound across orgs, got: %v", err)
	}

	// 4. Staff uploads source code deliverable ZIP
	var zipBuf bytes.Buffer
	zw := zip.NewWriter(&zipBuf)
	zf, _ := zw.Create("README.md")
	_, _ = zf.Write([]byte("# Delivered"))
	_ = zw.Close()

	srcAsset, err := assetSvc.UploadAsset(ctx, core.UploadAssetInput{
		OrgID:                orgA,
		RequestRef:           "req-1",
		RequestTitleSnapshot: "Portal Demo",
		Category:             core.AssetCategorySourceCode,
		VersionLabel:         "v1.0.0",
		Note:                 "Final build",
		OriginalName:         "portal-v1.0.0.zip",
		OriginalSizeBytes:    int64(zipBuf.Len()),
		Reader:               bytes.NewReader(zipBuf.Bytes()),
		UploaderID:           "staff-1",
		UploaderName:         "Engineer",
		UploaderRole:         "staff",
		IsStaff:              true,
	})
	if err != nil {
		t.Fatalf("UploadAsset source_code failed: %v", err)
	}

	// 5. Stage 1 Sweep (+31 days): refAsset expires & binary deleted; srcAsset (90d) stays active
	expCount, purgedCount, err := assetSvc.RunRetentionSweep(ctx, time.Now().UTC().AddDate(0, 0, 31))
	if err != nil {
		t.Fatalf("RunRetentionSweep +31d: %v", err)
	}
	if expCount < 1 || purgedCount != 0 {
		t.Fatalf("expected refAsset binary expired and 0 DB rows purged, got exp=%d purged=%d", expCount, purgedCount)
	}

	_, _, _, err = assetSvc.OpenAssetContent(ctx, orgA, refAsset.ID, false)
	if !errors.Is(err, core.ErrAssetExpired) {
		t.Fatalf("expected ErrAssetExpired when opening purged media, got: %v", err)
	}

	// srcAsset still readable at +31d
	_, rc, _, err := assetSvc.OpenAssetContent(ctx, orgA, srcAsset.ID, false)
	if err != nil {
		t.Fatalf("expected source code still readable at +31d, got: %v", err)
	}
	rc.Close()

	// 6. Verify staff summary builds OrgFolders even when scoped to one org, and omits CloudStorage on local driver
	staffSummary, err := assetSvc.GetSummary(ctx, orgA, true)
	if err != nil {
		t.Fatalf("GetSummary staff: %v", err)
	}
	if staffSummary.CloudStorage != nil {
		t.Fatalf("expected CloudStorage nil for local storage driver, got %+v", staffSummary.CloudStorage)
	}
	if len(staffSummary.OrgFolders) == 0 {
		t.Fatalf("expected non-empty OrgFolders in staff summary")
	}

	// 7. Stage 2 Sweep (+181 days): both metadata rows permanently deleted from DB
	_, purgedCount2, err := assetSvc.RunRetentionSweep(ctx, time.Now().UTC().AddDate(0, 0, 181))
	if err != nil {
		t.Fatalf("RunRetentionSweep +181d: %v", err)
	}
	if purgedCount2 < 2 {
		t.Fatalf("expected at least 2 DB rows permanently purged at +181d, got %d", purgedCount2)
	}
}

func TestAssetErrorHTMLAllowsInlineStyleCSP(t *testing.T) {
	gormDB, _ := setupTestDB(t)
	if gormDB == nil {
		return
	}

	store, err := storage.NewLocalStorage(t.TempDir())
	if err != nil {
		t.Fatalf("NewLocalStorage: %v", err)
	}

	assetSvc := core.NewAssetService(gormDB, store, core.AssetRetentionPolicy{}, logger.New("test"))
	handler := core.NewAssetHandler(assetSvc)

	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(httpx.SecurityHeaders())
	r.GET("/api/v1/assets/:id/content", func(c *gin.Context) {
		c.Set(core.ContextKeyOrgID, uuid.Must(uuid.NewV7()).String())
		handler.ClientContent(c)
	})

	req := httptest.NewRequest(http.MethodGet, "/api/v1/assets/nonexistent-id/content", nil)
	req.Header.Set("Accept", "text/html,application/xhtml+xml")
	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, req)

	if rec.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d", rec.Code)
	}
	csp := rec.Header().Get("Content-Security-Policy")
	if !strings.Contains(csp, "style-src 'unsafe-inline'") {
		t.Fatalf("expected CSP to allow inline style on asset error HTML page, got: %q", csp)
	}
	if !strings.Contains(rec.Body.String(), "<style>") {
		t.Fatalf("expected inline style block in HTML error body")
	}
}
