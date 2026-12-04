package httpx

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

const (
	HeaderIdempotencyKey      = "Idempotency-Key"
	HeaderIdempotencyReplayed = "X-Idempotency-Replayed"
	maxCachedResponseBytes    = 256 * 1024
)

type idempotencyRecord struct {
	inFlight    bool
	status      int
	contentType string
	body        []byte
	expiresAt   time.Time
	createdAt   time.Time
}

// IdempotencyStore stores short-lived mutation responses keyed by Idempotency-Key.
type IdempotencyStore struct {
	mu         sync.Mutex
	records    map[string]*idempotencyRecord
	ttl        time.Duration
	maxEntries int
	stopCh     chan struct{}
	stopOnce   sync.Once
}

// NewIdempotencyStore constructs a bounded IdempotencyStore.
func NewIdempotencyStore(ttl time.Duration, maxEntries int) *IdempotencyStore {
	if ttl <= 0 {
		ttl = 5 * time.Minute
	}
	if maxEntries < 64 {
		maxEntries = 4096
	}
	s := &IdempotencyStore{
		records:    make(map[string]*idempotencyRecord),
		ttl:        ttl,
		maxEntries: maxEntries,
		stopCh:     make(chan struct{}),
	}
	go s.cleanupLoop()
	return s
}

func (s *IdempotencyStore) cleanupLoop() {
	ticker := time.NewTicker(2 * time.Minute)
	defer ticker.Stop()

	for {
		select {
		case <-s.stopCh:
			return
		case <-ticker.C:
			now := time.Now()
			s.mu.Lock()
			for k, rec := range s.records {
				if !rec.inFlight && now.After(rec.expiresAt) {
					delete(s.records, k)
				}
			}
			s.mu.Unlock()
		}
	}
}

// Stop stops the background cleanup goroutine.
func (s *IdempotencyStore) Stop() {
	if s == nil {
		return
	}
	s.stopOnce.Do(func() {
		close(s.stopCh)
	})
}

type bodyCaptureWriter struct {
	gin.ResponseWriter
	buf      bytes.Buffer
	overflow bool
}

func (w *bodyCaptureWriter) Write(b []byte) (int, error) {
	if !w.overflow {
		if w.buf.Len()+len(b) <= maxCachedResponseBytes {
			w.buf.Write(b)
		} else {
			w.overflow = true
			w.buf.Reset()
		}
	}
	return w.ResponseWriter.Write(b)
}

func (w *bodyCaptureWriter) WriteString(s string) (int, error) {
	if !w.overflow {
		if w.buf.Len()+len(s) <= maxCachedResponseBytes {
			w.buf.WriteString(s)
		} else {
			w.overflow = true
			w.buf.Reset()
		}
	}
	return w.ResponseWriter.WriteString(s)
}

func actorScopeHash(c *gin.Context) string {
	raw := ""
	if tok, err := c.Cookie("gilabs_session"); err == nil && tok != "" {
		raw = "cookie:" + tok
	} else if auth := c.GetHeader("Authorization"); auth != "" {
		raw = "auth:" + auth
	} else {
		raw = "ip:" + c.ClientIP()
	}
	sum := sha256.Sum256([]byte(raw))
	return hex.EncodeToString(sum[:12])
}

// Middleware deduplicates concurrent or retried state-changing requests carrying Idempotency-Key.
func (s *IdempotencyStore) Middleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		if s == nil {
			c.Next()
			return
		}
		m := c.Request.Method
		if m != http.MethodPost && m != http.MethodPut && m != http.MethodPatch {
			c.Next()
			return
		}

		key := strings.TrimSpace(c.GetHeader(HeaderIdempotencyKey))
		if key == "" {
			c.Next()
			return
		}
		if len(key) > 128 {
			BadRequest(c, ErrCodeValidationFailed,
				"Header Idempotency-Key maksimal 128 karakter.",
				"Idempotency-Key header must be at most 128 characters.",
				nil,
			)
			c.Abort()
			return
		}

		compositeKey := actorScopeHash(c) + "|" + m + "|" + c.Request.URL.Path + "|" + key
		now := time.Now()

		s.mu.Lock()
		if existing, ok := s.records[compositeKey]; ok {
			if existing.inFlight {
				s.mu.Unlock()
				Error(c, http.StatusConflict, ErrCodeIdempotencyConflict,
					"Permintaan sedang diproses, mohon tunggu sebentar.",
					"Request is already in progress, please wait a moment.",
					nil,
				)
				c.Abort()
				return
			}
			if now.Before(existing.expiresAt) {
				status := existing.status
				ct := existing.contentType
				body := make([]byte, len(existing.body))
				copy(body, existing.body)
				s.mu.Unlock()

				c.Header(HeaderIdempotencyReplayed, "true")
				if ct == "" {
					ct = "application/json; charset=utf-8"
				}
				c.Data(status, ct, body)
				c.Abort()
				return
			}
			delete(s.records, compositeKey)
		}

		if len(s.records) >= s.maxEntries {
			for k, rec := range s.records {
				if !rec.inFlight && now.After(rec.expiresAt) {
					delete(s.records, k)
				}
			}
			for len(s.records) >= s.maxEntries {
				var oldestKey string
				var oldestTime time.Time
				first := true
				for k, rec := range s.records {
					if rec.inFlight {
						continue
					}
					if first || rec.createdAt.Before(oldestTime) {
						oldestKey = k
						oldestTime = rec.createdAt
						first = false
					}
				}
				if first {
					break
				}
				delete(s.records, oldestKey)
			}
		}

		s.records[compositeKey] = &idempotencyRecord{
			inFlight:  true,
			createdAt: now,
			expiresAt: now.Add(s.ttl),
		}
		s.mu.Unlock()

		origWriter := c.Writer
		recorder := &bodyCaptureWriter{ResponseWriter: origWriter}
		c.Writer = recorder

		completed := false
		defer func() {
			if !completed {
				s.mu.Lock()
				delete(s.records, compositeKey)
				s.mu.Unlock()
			}
		}()

		c.Next()

		status := recorder.Status()
		if status >= 200 && status < 300 && !recorder.overflow && !c.IsAborted() {
			bodyCopy := make([]byte, recorder.buf.Len())
			copy(bodyCopy, recorder.buf.Bytes())
			ct := recorder.Header().Get("Content-Type")

			s.mu.Lock()
			s.records[compositeKey] = &idempotencyRecord{
				inFlight:    false,
				status:      status,
				contentType: ct,
				body:        bodyCopy,
				createdAt:   now,
				expiresAt:   time.Now().Add(s.ttl),
			}
			s.mu.Unlock()
			completed = true
		}
	}
}
