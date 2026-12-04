package core

import (
	"sync"
	"time"
)

type rateLimitEntry struct {
	attempts    int
	firstFailed time.Time
	lockedUntil time.Time
	lastSeen    time.Time
}

// RateLimiter tracks failed login attempts and temporarily locks keys (IP or Email) with bounded capacity.
type RateLimiter struct {
	mu            sync.Mutex
	entries       map[string]*rateLimitEntry
	maxAttempts   int
	maxEntries    int
	window        time.Duration
	lockoutWindow time.Duration
	stopCh        chan struct{}
	stopOnce      sync.Once
}

// NewRateLimiter creates a new RateLimiter with default bounded capacity.
func NewRateLimiter(maxAttempts int, window, lockoutWindow time.Duration) *RateLimiter {
	return NewBoundedRateLimiter(maxAttempts, window, lockoutWindow, 10000)
}

// NewBoundedRateLimiter creates a new RateLimiter capped at maxEntries.
func NewBoundedRateLimiter(maxAttempts int, window, lockoutWindow time.Duration, maxEntries int) *RateLimiter {
	if maxEntries < 64 {
		maxEntries = 10000
	}
	rl := &RateLimiter{
		entries:       make(map[string]*rateLimitEntry),
		maxAttempts:   maxAttempts,
		maxEntries:    maxEntries,
		window:        window,
		lockoutWindow: lockoutWindow,
		stopCh:        make(chan struct{}),
	}

	go rl.cleanupLoop()
	return rl
}

func (rl *RateLimiter) cleanupLoop() {
	ticker := time.NewTicker(5 * time.Minute)
	defer ticker.Stop()

	for {
		select {
		case <-rl.stopCh:
			return
		case <-ticker.C:
			rl.cleanup()
		}
	}
}

// Stop terminates the background cleanup goroutine.
func (rl *RateLimiter) Stop() {
	if rl == nil {
		return
	}
	rl.stopOnce.Do(func() {
		close(rl.stopCh)
	})
}

// IsLocked checks if a key is currently locked out.
func (rl *RateLimiter) IsLocked(key string) (bool, time.Duration) {
	if rl == nil {
		return false, 0
	}
	rl.mu.Lock()
	defer rl.mu.Unlock()

	entry, exists := rl.entries[key]
	if !exists {
		return false, 0
	}

	now := time.Now()
	if now.Before(entry.lockedUntil) {
		return true, entry.lockedUntil.Sub(now)
	}

	// If lockout expired, reset
	if entry.attempts >= rl.maxAttempts && now.After(entry.lockedUntil) {
		delete(rl.entries, key)
		return false, 0
	}

	// If window expired without lockout
	if now.Sub(entry.firstFailed) > rl.window {
		delete(rl.entries, key)
		return false, 0
	}

	return false, 0
}

// RecordFailure records a failed login attempt. If maxAttempts is exceeded, locks the key.
func (rl *RateLimiter) RecordFailure(key string) {
	if rl == nil {
		return
	}
	rl.mu.Lock()
	defer rl.mu.Unlock()

	now := time.Now()
	entry, exists := rl.entries[key]
	if !exists || now.Sub(entry.firstFailed) > rl.window {
		if !exists && len(rl.entries) >= rl.maxEntries {
			rl.evictLocked(now)
		}
		rl.entries[key] = &rateLimitEntry{
			attempts:    1,
			firstFailed: now,
			lastSeen:    now,
		}
		return
	}

	entry.attempts++
	entry.lastSeen = now
	if entry.attempts >= rl.maxAttempts {
		entry.lockedUntil = now.Add(rl.lockoutWindow)
	}
}

// RecordSuccess clears any failure records for the given key.
func (rl *RateLimiter) RecordSuccess(key string) {
	if rl == nil {
		return
	}
	rl.mu.Lock()
	defer rl.mu.Unlock()
	delete(rl.entries, key)
}

func (rl *RateLimiter) evictLocked(now time.Time) {
	for k, v := range rl.entries {
		if now.After(v.lockedUntil) && now.Sub(v.firstFailed) > rl.window {
			delete(rl.entries, k)
		}
	}
	for len(rl.entries) >= rl.maxEntries {
		var oldestKey string
		var oldestSeen time.Time
		first := true
		for k, v := range rl.entries {
			if first || v.lastSeen.Before(oldestSeen) {
				oldestKey = k
				oldestSeen = v.lastSeen
				first = false
			}
		}
		if first {
			break
		}
		delete(rl.entries, oldestKey)
	}
}

func (rl *RateLimiter) cleanup() {
	rl.mu.Lock()
	defer rl.mu.Unlock()

	now := time.Now()
	for k, v := range rl.entries {
		if now.After(v.lockedUntil) && now.Sub(v.firstFailed) > rl.window {
			delete(rl.entries, k)
		}
	}
}
