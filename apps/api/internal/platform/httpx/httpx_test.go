package httpx_test

import (
	"bytes"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"sync"
	"sync/atomic"
	"testing"
	"time"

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

func TestMaxBodyBytes_LimitsPayload(t *testing.T) {
	r := gin.New()
	r.Use(httpx.MaxBodyBytes(16))
	r.POST("/api/v1/requests", func(c *gin.Context) {
		if _, err := io.ReadAll(c.Request.Body); err != nil {
			httpx.Error(c, http.StatusRequestEntityTooLarge, httpx.ErrCodePayloadTooLarge, "terlalu besar", "too large", nil)
			return
		}
		httpx.Ok(c, gin.H{"ok": true}, nil)
	})

	w := httptest.NewRecorder()
	req, _ := http.NewRequest(http.MethodPost, "/api/v1/requests", bytes.NewBufferString("0123456789abcdef0123"))
	r.ServeHTTP(w, req)
	if w.Code != http.StatusRequestEntityTooLarge {
		t.Fatalf("expected 413 for oversized body, got %d", w.Code)
	}
}

func TestIPRateLimiter_SeparatesReadAndMutation(t *testing.T) {
	rl := httpx.NewIPRateLimiter(httpx.IPRateLimiterConfig{
		ReadRPS:       100,
		ReadBurst:     5,
		MutationRPS:   1,
		MutationBurst: 2,
		MaxEntries:    100,
	})
	defer rl.Stop()

	r := gin.New()
	r.Use(rl.Middleware())
	r.GET("/api/v1/health", func(c *gin.Context) { httpx.Ok(c, gin.H{"ok": true}, nil) })
	r.POST("/api/v1/requests", func(c *gin.Context) { httpx.Ok(c, gin.H{"ok": true}, nil) })

	for i := 0; i < 2; i++ {
		w := httptest.NewRecorder()
		req, _ := http.NewRequest(http.MethodPost, "/api/v1/requests", nil)
		req.RemoteAddr = "203.0.113.10:1234"
		r.ServeHTTP(w, req)
		if w.Code != http.StatusOK {
			t.Fatalf("expected initial mutation %d to pass, got %d", i, w.Code)
		}
	}

	wLimited := httptest.NewRecorder()
	reqLimited, _ := http.NewRequest(http.MethodPost, "/api/v1/requests", nil)
	reqLimited.RemoteAddr = "203.0.113.10:1234"
	r.ServeHTTP(wLimited, reqLimited)
	if wLimited.Code != http.StatusTooManyRequests {
		t.Fatalf("expected 429 after mutation burst exhausted, got %d", wLimited.Code)
	}

	// Health endpoint must remain exempt even after rate limit
	wHealth := httptest.NewRecorder()
	reqHealth, _ := http.NewRequest(http.MethodGet, "/api/v1/health", nil)
	reqHealth.RemoteAddr = "203.0.113.10:1234"
	r.ServeHTTP(wHealth, reqHealth)
	if wHealth.Code != http.StatusOK {
		t.Fatalf("expected health probe to remain exempt, got %d", wHealth.Code)
	}
}

func TestIdempotencyStore_InFlightAndReplay(t *testing.T) {
	store := httpx.NewIdempotencyStore(30*time.Second, 128)
	defer store.Stop()

	started := make(chan struct{})
	release := make(chan struct{})
	var execCount atomic.Int32

	r := gin.New()
	r.Use(store.Middleware())
	r.POST("/api/v1/checkout", func(c *gin.Context) {
		n := execCount.Add(1)
		if n == 1 {
			close(started)
			<-release
		}
		httpx.Created(c, gin.H{"order_seq": n})
	})

	var wg sync.WaitGroup
	wg.Add(1)
	w1 := httptest.NewRecorder()
	go func() {
		defer wg.Done()
		req1, _ := http.NewRequest(http.MethodPost, "/api/v1/checkout", nil)
		req1.RemoteAddr = "198.51.100.1:5000"
		req1.Header.Set(httpx.HeaderIdempotencyKey, "key-abc-123")
		r.ServeHTTP(w1, req1)
	}()

	<-started
	// Concurrent duplicate while request 1 is in-flight -> 409 Conflict
	wInFlight := httptest.NewRecorder()
	reqInFlight, _ := http.NewRequest(http.MethodPost, "/api/v1/checkout", nil)
	reqInFlight.RemoteAddr = "198.51.100.1:5000"
	reqInFlight.Header.Set(httpx.HeaderIdempotencyKey, "key-abc-123")
	r.ServeHTTP(wInFlight, reqInFlight)
	if wInFlight.Code != http.StatusConflict {
		t.Fatalf("expected 409 while in-flight, got %d", wInFlight.Code)
	}

	close(release)
	wg.Wait()

	if w1.Code != http.StatusCreated {
		t.Fatalf("expected 201 for first request, got %d", w1.Code)
	}

	// Sequential retry with same Idempotency-Key -> replayed 201 without re-executing handler
	wReplay := httptest.NewRecorder()
	reqReplay, _ := http.NewRequest(http.MethodPost, "/api/v1/checkout", nil)
	reqReplay.RemoteAddr = "198.51.100.1:5000"
	reqReplay.Header.Set(httpx.HeaderIdempotencyKey, "key-abc-123")
	r.ServeHTTP(wReplay, reqReplay)
	if wReplay.Code != http.StatusCreated {
		t.Fatalf("expected replayed 201, got %d", wReplay.Code)
	}
	if wReplay.Header().Get(httpx.HeaderIdempotencyReplayed) != "true" {
		t.Fatalf("expected %s=true header", httpx.HeaderIdempotencyReplayed)
	}
	if execCount.Load() != 1 {
		t.Fatalf("expected handler to execute exactly once, got %d", execCount.Load())
	}
}
