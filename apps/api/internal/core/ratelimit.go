package core

import (
	"sync"
	"time"
)

type rateLimitEntry struct {
	attempts    int
	firstFailed time.Time
	lockedUntil time.Time
}

// RateLimiter tracks failed login attempts and temporarily locks keys (IP or Email).
type RateLimiter struct {
	mu            sync.Mutex
	entries       map[string]*rateLimitEntry
	maxAttempts   int
	window        time.Duration
	lockoutWindow time.Duration
}

// NewRateLimiter creates a new RateLimiter.
func NewRateLimiter(maxAttempts int, window, lockoutWindow time.Duration) *RateLimiter {
	rl := &RateLimiter{
		entries:       make(map[string]*rateLimitEntry),
		maxAttempts:   maxAttempts,
		window:        window,
		lockoutWindow: lockoutWindow,
	}

	// Periodically prune stale entries
	go func() {
		ticker := time.NewTicker(5 * time.Minute)
		for range ticker.C {
			rl.cleanup()
		}
	}()

	return rl
}

// IsLocked checks if a key is currently locked out.
func (rl *RateLimiter) IsLocked(key string) (bool, time.Duration) {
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
	rl.mu.Lock()
	defer rl.mu.Unlock()

	now := time.Now()
	entry, exists := rl.entries[key]
	if !exists || now.Sub(entry.firstFailed) > rl.window {
		rl.entries[key] = &rateLimitEntry{
			attempts:    1,
			firstFailed: now,
		}
		return
	}

	entry.attempts++
	if entry.attempts >= rl.maxAttempts {
		entry.lockedUntil = now.Add(rl.lockoutWindow)
	}
}

// RecordSuccess clears any failure records for the given key.
func (rl *RateLimiter) RecordSuccess(key string) {
	rl.mu.Lock()
	defer rl.mu.Unlock()
	delete(rl.entries, key)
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
