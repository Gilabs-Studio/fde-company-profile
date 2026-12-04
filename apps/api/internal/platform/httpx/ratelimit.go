package httpx

import (
	"math"
	"net/http"
	"strconv"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

// IPRateLimiterConfig configures token-bucket IP rate limiting.
type IPRateLimiterConfig struct {
	ReadRPS       float64
	ReadBurst     int
	MutationRPS   float64
	MutationBurst int
	MaxEntries    int
}

type tokenBucket struct {
	tokens   float64
	lastTick time.Time
	lastSeen time.Time
}

// IPRateLimiter enforces separate read and mutation token buckets per client IP with bounded memory.
type IPRateLimiter struct {
	mu         sync.Mutex
	buckets    map[string]*tokenBucket
	cfg        IPRateLimiterConfig
	stopCh     chan struct{}
	stopOnce   sync.Once
	staleAfter time.Duration
}

// NewIPRateLimiter constructs an IPRateLimiter and starts a background pruning loop.
func NewIPRateLimiter(cfg IPRateLimiterConfig) *IPRateLimiter {
	if cfg.ReadRPS <= 0 {
		cfg.ReadRPS = 600
	}
	if cfg.ReadBurst < 1 {
		cfg.ReadBurst = 1200
	}
	if cfg.MutationRPS <= 0 {
		cfg.MutationRPS = 25
	}
	if cfg.MutationBurst < 1 {
		cfg.MutationBurst = 50
	}
	if cfg.MaxEntries < 100 {
		cfg.MaxEntries = 20000
	}

	rl := &IPRateLimiter{
		buckets:    make(map[string]*tokenBucket),
		cfg:        cfg,
		stopCh:     make(chan struct{}),
		staleAfter: 5 * time.Minute,
	}

	go rl.cleanupLoop()
	return rl
}

func (rl *IPRateLimiter) cleanupLoop() {
	ticker := time.NewTicker(2 * time.Minute)
	defer ticker.Stop()

	for {
		select {
		case <-rl.stopCh:
			return
		case <-ticker.C:
			rl.prune(time.Now())
		}
	}
}

func (rl *IPRateLimiter) prune(now time.Time) {
	rl.mu.Lock()
	defer rl.mu.Unlock()

	for k, b := range rl.buckets {
		if now.Sub(b.lastSeen) > rl.staleAfter {
			delete(rl.buckets, k)
		}
	}
}

// Stop terminates the background cleanup goroutine.
func (rl *IPRateLimiter) Stop() {
	if rl == nil {
		return
	}
	rl.stopOnce.Do(func() {
		close(rl.stopCh)
	})
}

// Allow checks and consumes 1 token for the given IP and HTTP method.
func (rl *IPRateLimiter) Allow(ip, method string) (bool, int) {
	isRead := method == http.MethodGet || method == http.MethodHead || method == http.MethodOptions
	rps := rl.cfg.MutationRPS
	burst := float64(rl.cfg.MutationBurst)
	bucketKey := "m:" + ip
	if isRead {
		rps = rl.cfg.ReadRPS
		burst = float64(rl.cfg.ReadBurst)
		bucketKey = "r:" + ip
	}

	now := time.Now()
	rl.mu.Lock()
	defer rl.mu.Unlock()

	b, exists := rl.buckets[bucketKey]
	if !exists {
		if len(rl.buckets) >= rl.cfg.MaxEntries {
			// Sweep stale buckets first
			for k, existing := range rl.buckets {
				if now.Sub(existing.lastSeen) > rl.staleAfter {
					delete(rl.buckets, k)
				}
			}
			// Evict oldest bucket if still at capacity
			for len(rl.buckets) >= rl.cfg.MaxEntries {
				var oldestKey string
				var oldestSeen time.Time
				first := true
				for k, existing := range rl.buckets {
					if first || existing.lastSeen.Before(oldestSeen) {
						oldestKey = k
						oldestSeen = existing.lastSeen
						first = false
					}
				}
				if first {
					break
				}
				delete(rl.buckets, oldestKey)
			}
		}

		b = &tokenBucket{
			tokens:   burst,
			lastTick: now,
			lastSeen: now,
		}
		rl.buckets[bucketKey] = b
	}

	elapsed := now.Sub(b.lastTick).Seconds()
	if elapsed > 0 {
		b.tokens = math.Min(burst, b.tokens+elapsed*rps)
		b.lastTick = now
	}
	b.lastSeen = now

	if b.tokens >= 1.0 {
		b.tokens -= 1.0
		return true, 0
	}

	waitSec := int(math.Ceil((1.0 - b.tokens) / rps))
	if waitSec < 1 {
		waitSec = 1
	}
	return false, waitSec
}

// Middleware enforces IP-based rate limiting while exempting liveness/readiness probes.
func (rl *IPRateLimiter) Middleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		if rl == nil {
			c.Next()
			return
		}
		p := c.Request.URL.Path
		if p == "/api/v1/health" || p == "/api/v1/ready" {
			c.Next()
			return
		}

		allowed, retryAfter := rl.Allow(c.ClientIP(), c.Request.Method)
		if !allowed {
			c.Header("Retry-After", strconv.Itoa(retryAfter))
			Error(c, http.StatusTooManyRequests, ErrCodeRateLimited,
				"Terlalu banyak permintaan. Silakan tunggu sebentar dan coba lagi.",
				"Too many requests. Please wait a moment and try again.",
				nil,
			)
			c.Abort()
			return
		}
		c.Next()
	}
}
