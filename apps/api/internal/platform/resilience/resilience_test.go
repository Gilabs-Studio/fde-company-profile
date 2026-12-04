package resilience_test

import (
	"errors"
	"math"
	"testing"
	"time"

	"gilabs.id/portal/api/internal/platform/resilience"
)

func TestCheckedMath(t *testing.T) {
	if sum, ok := resilience.CheckedAddInt64(100, 250); !ok || sum != 350 {
		t.Fatalf("unexpected CheckedAddInt64: sum=%d ok=%v", sum, ok)
	}
	if _, ok := resilience.CheckedAddInt64(math.MaxInt64, 1); ok {
		t.Fatalf("expected overflow on MaxInt64 + 1")
	}
	if _, ok := resilience.CheckedAddInt64(math.MinInt64, -1); ok {
		t.Fatalf("expected underflow on MinInt64 - 1")
	}

	if prod, ok := resilience.CheckedMulInt64(5000000, 12); !ok || prod != 60000000 {
		t.Fatalf("unexpected CheckedMulInt64: prod=%d ok=%v", prod, ok)
	}
	if _, ok := resilience.CheckedMulInt64(math.MaxInt64/2+1, 3); ok {
		t.Fatalf("expected overflow on large multiplication")
	}
}

func TestCircuitBreaker_OpenAndHalfOpenRecovery(t *testing.T) {
	cb := resilience.NewCircuitBreaker(2, 40*time.Millisecond)
	boom := errors.New("upstream error")

	// Two consecutive failures trip breaker open
	_ = cb.Execute(func() error { return boom })
	_ = cb.Execute(func() error { return boom })

	err := cb.Execute(func() error {
		t.Fatalf("should not execute fn while circuit is open")
		return nil
	})
	if !errors.Is(err, resilience.ErrCircuitOpen) {
		t.Fatalf("expected ErrCircuitOpen, got %v", err)
	}

	// Wait cooldown -> HalfOpen probe succeeds -> Closed
	time.Sleep(50 * time.Millisecond)
	if err := cb.Execute(func() error { return nil }); err != nil {
		t.Fatalf("expected half-open probe to succeed, got %v", err)
	}
	if err := cb.Execute(func() error { return nil }); err != nil {
		t.Fatalf("expected closed circuit call to succeed, got %v", err)
	}
}

func TestJakartaLocationAndEscapeLike(t *testing.T) {
	loc := resilience.JakartaLocation()
	if loc == nil {
		t.Fatalf("expected non-nil JakartaLocation")
	}
	escaped := resilience.EscapeLikePattern(`100%_test\path`)
	if escaped != `100\%\_test\\path` {
		t.Fatalf("unexpected escaped pattern: %s", escaped)
	}
}
