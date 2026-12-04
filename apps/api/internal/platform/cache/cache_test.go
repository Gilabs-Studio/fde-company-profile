package cache_test

import (
	"context"
	"fmt"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"gilabs.id/portal/api/internal/platform/cache"
)

func TestTTLCache_SingleflightCoalescesConcurrentMisses(t *testing.T) {
	c := cache.NewTTLCache(cache.Options[[]string]{
		TTL:        2 * time.Second,
		MaxEntries: 64,
		Clone: func(src []string) []string {
			out := make([]string, len(src))
			copy(out, src)
			return out
		},
	})

	var calls atomic.Int32
	loader := func(ctx context.Context) ([]string, error) {
		calls.Add(1)
		time.Sleep(40 * time.Millisecond)
		return []string{"starter", "growth"}, nil
	}

	const workers = 100
	var wg sync.WaitGroup
	errs := make(chan error, workers)
	results := make(chan []string, workers)

	for i := 0; i < workers; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			val, err := c.GetOrLoad(context.Background(), "plans:active", loader)
			if err != nil {
				errs <- err
				return
			}
			// Mutate returned slice to verify clone isolates callers
			val[0] = fmt.Sprintf("mutated-%d", idx)
			results <- val
		}(i)
	}
	wg.Wait()
	close(errs)
	close(results)

	for err := range errs {
		t.Fatalf("unexpected error: %v", err)
	}
	if calls.Load() != 1 {
		t.Fatalf("expected exactly 1 loader execution via singleflight, got %d", calls.Load())
	}

	// Verify cached value was not mutated by caller slice mutation
	after, ok := c.Get("plans:active")
	if !ok || len(after) != 2 || after[0] != "starter" {
		t.Fatalf("expected isolated cached slice ['starter','growth'], got %+v (ok=%v)", after, ok)
	}
}

func TestTTLCache_CallerCancelDoesNotAbortSharedLoad(t *testing.T) {
	c := cache.NewTTLCache(cache.Options[string]{
		TTL:         time.Second,
		MaxEntries:  16,
		LoadTimeout: 2 * time.Second,
	})

	started := make(chan struct{})
	release := make(chan struct{})
	var loaderCtxErr atomic.Value

	loader := func(ctx context.Context) (string, error) {
		close(started)
		<-release
		if ctx.Err() != nil {
			loaderCtxErr.Store(ctx.Err().Error())
			return "", ctx.Err()
		}
		return "ok", nil
	}

	ctxCancel, cancel := context.WithCancel(context.Background())
	var wg sync.WaitGroup
	wg.Add(2)

	var err1, err2 error
	var val2 string

	go func() {
		defer wg.Done()
		_, err1 = c.GetOrLoad(ctxCancel, "shared-key", loader)
	}()

	<-started
	go func() {
		defer wg.Done()
		val2, err2 = c.GetOrLoad(context.Background(), "shared-key", loader)
	}()

	time.Sleep(15 * time.Millisecond)
	cancel() // Cancel caller 1
	time.Sleep(15 * time.Millisecond)
	close(release)
	wg.Wait()

	if err1 == nil {
		t.Fatalf("expected caller 1 to fail with context canceled")
	}
	if err2 != nil || val2 != "ok" {
		t.Fatalf("expected caller 2 to succeed with 'ok', got val=%q err=%v", val2, err2)
	}
	if v := loaderCtxErr.Load(); v != nil {
		t.Fatalf("shared loader context should not be canceled when one caller cancels: %v", v)
	}
}

func TestTTLCache_BoundedEvictionAndInvalidation(t *testing.T) {
	c := cache.NewTTLCache(cache.Options[int]{
		TTL:        5 * time.Second,
		MaxEntries: 3,
	})

	c.Set("org:1", 1)
	time.Sleep(2 * time.Millisecond)
	c.Set("org:2", 2)
	time.Sleep(2 * time.Millisecond)
	c.Set("org:3", 3)
	time.Sleep(2 * time.Millisecond)
	c.Set("user:4", 4)

	if c.Len() != 3 {
		t.Fatalf("expected cache size capped at 3, got %d", c.Len())
	}
	if _, ok := c.Get("org:1"); ok {
		t.Fatalf("expected oldest entry org:1 to be evicted")
	}

	c.DeletePrefix("org:")
	if c.Len() != 1 {
		t.Fatalf("expected only user:4 left after DeletePrefix('org:'), got %d", c.Len())
	}
}
