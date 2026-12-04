package cache

import (
	"context"
	"math/rand/v2"
	"strings"
	"sync"
	"time"

	"golang.org/x/sync/singleflight"
)

type cacheEntry[V any] struct {
	value     V
	expiresAt time.Time
	createdAt time.Time
}

// Options configures a bounded TTLCache with singleflight stampede protection.
type Options[V any] struct {
	TTL         time.Duration
	MaxEntries  int
	LoadTimeout time.Duration
	Clone       func(V) V
}

// TTLCache provides a thread-safe, capacity-bounded, jittered TTL cache with singleflight loading.
type TTLCache[V any] struct {
	mu          sync.RWMutex
	entries     map[string]cacheEntry[V]
	ttl         time.Duration
	maxEntries  int
	loadTimeout time.Duration
	cloneFn     func(V) V
	group       singleflight.Group
}

// NewTTLCache constructs a new TTLCache.
func NewTTLCache[V any](opts Options[V]) *TTLCache[V] {
	maxEntries := opts.MaxEntries
	if maxEntries <= 0 {
		maxEntries = 1024
	}
	loadTimeout := opts.LoadTimeout
	if loadTimeout <= 0 {
		loadTimeout = 15 * time.Second
	}
	cloneFn := opts.Clone
	if cloneFn == nil {
		cloneFn = func(v V) V { return v }
	}
	return &TTLCache[V]{
		entries:     make(map[string]cacheEntry[V]),
		ttl:         opts.TTL,
		maxEntries:  maxEntries,
		loadTimeout: loadTimeout,
		cloneFn:     cloneFn,
	}
}

func (c *TTLCache[V]) jitteredExpiry(now time.Time) time.Time {
	ttl := c.ttl
	if ttl >= 10*time.Millisecond {
		// Apply +-10% jitter to avoid synchronized cache expiration stampedes
		jitterRange := int64(ttl) / 5
		if jitterRange > 0 {
			offset := rand.Int64N(jitterRange) - jitterRange/2
			ttl += time.Duration(offset)
		}
	}
	return now.Add(ttl)
}

// Get returns a cloned cached value if present and unexpired.
func (c *TTLCache[V]) Get(key string) (V, bool) {
	var zero V
	if c == nil || c.ttl <= 0 {
		return zero, false
	}

	now := time.Now()
	c.mu.RLock()
	entry, ok := c.entries[key]
	if !ok || !now.Before(entry.expiresAt) {
		c.mu.RUnlock()
		return zero, false
	}
	val := c.cloneFn(entry.value)
	c.mu.RUnlock()
	return val, true
}

// Set stores a cloned value in the cache, evicting expired or oldest entries when at capacity.
func (c *TTLCache[V]) Set(key string, val V) {
	if c == nil || c.ttl <= 0 {
		return
	}

	now := time.Now()
	stored := c.cloneFn(val)
	entry := cacheEntry[V]{
		value:     stored,
		expiresAt: c.jitteredExpiry(now),
		createdAt: now,
	}

	c.mu.Lock()
	defer c.mu.Unlock()

	if _, exists := c.entries[key]; !exists && len(c.entries) >= c.maxEntries {
		// First sweep expired entries
		for k, e := range c.entries {
			if !now.Before(e.expiresAt) {
				delete(c.entries, k)
			}
		}
		// If still full, evict the oldest entry
		for len(c.entries) >= c.maxEntries {
			var oldestKey string
			var oldestTime time.Time
			first := true
			for k, e := range c.entries {
				if first || e.createdAt.Before(oldestTime) {
					oldestKey = k
					oldestTime = e.createdAt
					first = false
				}
			}
			if first {
				break
			}
			delete(c.entries, oldestKey)
		}
	}

	c.entries[key] = entry
}

// GetOrLoad returns a cached value or coalesces concurrent misses for the same key into one loader call.
// Caller context cancellation aborts only that caller's wait without canceling the shared loader.
func (c *TTLCache[V]) GetOrLoad(ctx context.Context, key string, loader func(context.Context) (V, error)) (V, error) {
	var zero V
	if ctx == nil {
		ctx = context.Background()
	}
	if err := ctx.Err(); err != nil {
		return zero, err
	}

	if c == nil || c.ttl <= 0 {
		return loader(ctx)
	}

	if cached, ok := c.Get(key); ok {
		return cached, nil
	}

	ch := c.group.DoChan(key, func() (any, error) {
		if cached, ok := c.Get(key); ok {
			return cached, nil
		}
		loadCtx, cancel := context.WithTimeout(context.WithoutCancel(ctx), c.loadTimeout)
		defer cancel()

		loaded, err := loader(loadCtx)
		if err != nil {
			return zero, err
		}
		c.Set(key, loaded)
		return c.cloneFn(loaded), nil
	})

	select {
	case <-ctx.Done():
		return zero, ctx.Err()
	case res := <-ch:
		if res.Err != nil {
			return zero, res.Err
		}
		return c.cloneFn(res.Val.(V)), nil
	}
}

// Delete removes a single key from the cache.
func (c *TTLCache[V]) Delete(key string) {
	if c == nil {
		return
	}
	c.mu.Lock()
	delete(c.entries, key)
	c.mu.Unlock()
	c.group.Forget(key)
}

// DeletePrefix removes all keys starting with the given prefix.
func (c *TTLCache[V]) DeletePrefix(prefix string) {
	if c == nil {
		return
	}
	c.mu.Lock()
	for k := range c.entries {
		if strings.HasPrefix(k, prefix) {
			delete(c.entries, k)
			c.group.Forget(k)
		}
	}
	c.mu.Unlock()
}

// DeleteIf removes all entries matching pred.
func (c *TTLCache[V]) DeleteIf(pred func(V) bool) {
	if c == nil || pred == nil {
		return
	}
	c.mu.Lock()
	for k, e := range c.entries {
		if pred(e.value) {
			delete(c.entries, k)
			c.group.Forget(k)
		}
	}
	c.mu.Unlock()
}

// Clear removes all cached entries.
func (c *TTLCache[V]) Clear() {
	if c == nil {
		return
	}
	c.mu.Lock()
	clear(c.entries)
	c.mu.Unlock()
}

// Len returns the current number of entries in the cache.
func (c *TTLCache[V]) Len() int {
	if c == nil {
		return 0
	}
	c.mu.RLock()
	n := len(c.entries)
	c.mu.RUnlock()
	return n
}
