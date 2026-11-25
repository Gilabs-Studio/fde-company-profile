package httpx_test

import (
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
	"gilabs.id/portal/api/internal/platform/httpx"
)

func init() {
	gin.SetMode(gin.TestMode)
}

func TestHttpxEnvelope(t *testing.T) {
	r := gin.New()
	r.Use(httpx.RequestID())

	r.GET("/test-ok", func(c *gin.Context) {
		httpx.Ok(c, gin.H{"status": "ok"}, &httpx.Meta{Page: 1, PerPage: 20, Total: 1})
	})

	r.GET("/test-error", func(c *gin.Context) {
		httpx.Error(c, http.StatusBadRequest, httpx.ErrCodeValidationFailed, "Validasi gagal", "Validation failed", map[string]string{"name": "wajib diisi"})
	})

	t.Run("success envelope", func(t *testing.T) {
		w := httptest.NewRecorder()
		req, _ := http.NewRequest(http.MethodGet, "/test-ok", nil)
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected 200, got %d", w.Code)
		}

		var res httpx.Envelope[map[string]any]
		if err := json.Unmarshal(w.Body.Bytes(), &res); err != nil {
			t.Fatalf("unmarshal error: %v", err)
		}
		if !res.Success {
			t.Errorf("expected success to be true")
		}
		if res.Data["status"] != "ok" {
			t.Errorf("expected data.status to be ok")
		}
		if res.Meta == nil || res.Meta.Total != 1 {
			t.Errorf("expected meta.total = 1")
		}
	})

	t.Run("error envelope", func(t *testing.T) {
		w := httptest.NewRecorder()
		req, _ := http.NewRequest(http.MethodGet, "/test-error", nil)
		r.ServeHTTP(w, req)

		if w.Code != http.StatusBadRequest {
			t.Fatalf("expected 400, got %d", w.Code)
		}

		var res httpx.Envelope[any]
		if err := json.Unmarshal(w.Body.Bytes(), &res); err != nil {
			t.Fatalf("unmarshal error: %v", err)
		}
		if res.Success {
			t.Errorf("expected success to be false")
		}
		if res.Error == nil || res.Error.Code != httpx.ErrCodeValidationFailed {
			t.Errorf("expected error code %s", httpx.ErrCodeValidationFailed)
		}
		if res.Error.Fields["name"] != "wajib diisi" {
			t.Errorf("expected field validation error")
		}
	})
}

func TestRecovererMiddleware(t *testing.T) {
	r := gin.New()
	discardLogger := slog.New(slog.NewTextHandler(io.Discard, nil))
	r.Use(httpx.Recoverer(discardLogger))

	r.GET("/panic", func(c *gin.Context) {
		panic("something went completely wrong")
	})

	w := httptest.NewRecorder()
	req, _ := http.NewRequest(http.MethodGet, "/panic", nil)
	r.ServeHTTP(w, req)

	if w.Code != http.StatusInternalServerError {
		t.Fatalf("expected 500, got %d", w.Code)
	}

	var res httpx.Envelope[any]
	if err := json.Unmarshal(w.Body.Bytes(), &res); err != nil {
		t.Fatalf("unmarshal error: %v", err)
	}
	if res.Success {
		t.Errorf("expected success to be false")
	}
	if res.Error.Code != httpx.ErrCodeInternal {
		t.Errorf("expected code %s, got %s", httpx.ErrCodeInternal, res.Error.Code)
	}
}

func TestPaginationHelper(t *testing.T) {
	r := gin.New()
	r.GET("/items", func(c *gin.Context) {
		p := httpx.ParsePagination(c)
		httpx.Ok(c, gin.H{
			"page":     p.Page,
			"per_page": p.PerPage,
			"offset":   p.Offset(),
			"q":        p.Query,
		}, nil)
	})

	w := httptest.NewRecorder()
	req, _ := http.NewRequest(http.MethodGet, "/items?page=3&per_page=150&q=test", nil)
	r.ServeHTTP(w, req)

	var res httpx.Envelope[map[string]any]
	_ = json.Unmarshal(w.Body.Bytes(), &res)

	// Per page should be capped to 100
	if int(res.Data["per_page"].(float64)) != 100 {
		t.Errorf("expected per_page capped at 100, got %v", res.Data["per_page"])
	}
	if int(res.Data["page"].(float64)) != 3 {
		t.Errorf("expected page 3, got %v", res.Data["page"])
	}
	if int(res.Data["offset"].(float64)) != 200 { // (3 - 1) * 100 = 200
		t.Errorf("expected offset 200, got %v", res.Data["offset"])
	}
}

func TestRequireRequestedWith_WebhookExemption(t *testing.T) {
	r := gin.New()
	r.Use(httpx.RequireRequestedWith())
	r.POST("/api/v1/billing/webhooks/xendit", func(c *gin.Context) {
		httpx.Ok(c, gin.H{"ok": true}, nil)
	})
	r.POST("/api/v1/other", func(c *gin.Context) {
		httpx.Ok(c, gin.H{"ok": true}, nil)
	})

	wWebhook := httptest.NewRecorder()
	reqWebhook, _ := http.NewRequest(http.MethodPost, "/api/v1/billing/webhooks/xendit", nil)
	r.ServeHTTP(wWebhook, reqWebhook)
	if wWebhook.Code != http.StatusOK {
		t.Errorf("expected 200 for webhook without X-Requested-With, got %d", wWebhook.Code)
	}

	wOther := httptest.NewRecorder()
	reqOther, _ := http.NewRequest(http.MethodPost, "/api/v1/other", nil)
	r.ServeHTTP(wOther, reqOther)
	if wOther.Code != http.StatusBadRequest {
		t.Errorf("expected 400 for non-webhook mutation without X-Requested-With, got %d", wOther.Code)
	}
}
