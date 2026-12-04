package resilience

import (
	"errors"
	"net"
	"net/http"
	"sync"
	"time"
)

// ErrCircuitOpen is returned when a circuit breaker is in the open state.
var ErrCircuitOpen = errors.New("CIRCUIT_BREAKER_OPEN")

type breakerState int

const (
	stateClosed breakerState = iota
	stateOpen
	stateHalfOpen
)

// CircuitBreaker protects outbound calls against cascading failures and retry storms.
type CircuitBreaker struct {
	mu               sync.Mutex
	state            breakerState
	failures         int
	failThreshold    int
	openDuration     time.Duration
	openedAt         time.Time
	halfOpenInFlight bool
	nowFn            func() time.Time
}

// NewCircuitBreaker constructs a CircuitBreaker with the given failure threshold and open cooldown.
func NewCircuitBreaker(failThreshold int, openDuration time.Duration) *CircuitBreaker {
	if failThreshold < 1 {
		failThreshold = 5
	}
	if openDuration <= 0 {
		openDuration = 30 * time.Second
	}
	return &CircuitBreaker{
		state:         stateClosed,
		failThreshold: failThreshold,
		openDuration:  openDuration,
		nowFn:         time.Now,
	}
}

// Execute runs fn if the circuit permits it, updating breaker state on completion.
func (cb *CircuitBreaker) Execute(fn func() error) error {
	if cb == nil {
		return fn()
	}

	if err := cb.beforeCall(); err != nil {
		return err
	}

	err := fn()
	cb.afterCall(err == nil)
	return err
}

func (cb *CircuitBreaker) beforeCall() error {
	cb.mu.Lock()
	defer cb.mu.Unlock()

	switch cb.state {
	case stateClosed:
		return nil
	case stateOpen:
		if cb.nowFn().Sub(cb.openedAt) >= cb.openDuration {
			cb.state = stateHalfOpen
			cb.halfOpenInFlight = true
			return nil
		}
		return ErrCircuitOpen
	case stateHalfOpen:
		if cb.halfOpenInFlight {
			return ErrCircuitOpen
		}
		cb.halfOpenInFlight = true
		return nil
	default:
		return nil
	}
}

func (cb *CircuitBreaker) afterCall(success bool) {
	cb.mu.Lock()
	defer cb.mu.Unlock()

	if success {
		cb.state = stateClosed
		cb.failures = 0
		cb.halfOpenInFlight = false
		return
	}

	if cb.state == stateHalfOpen {
		cb.state = stateOpen
		cb.openedAt = cb.nowFn()
		cb.halfOpenInFlight = false
		return
	}

	cb.failures++
	if cb.failures >= cb.failThreshold {
		cb.state = stateOpen
		cb.openedAt = cb.nowFn()
	}
}

// NewHTTPClient returns an outbound HTTP client with bounded dial, TLS, header, and idle-connection timeouts.
func NewHTTPClient(timeout time.Duration) *http.Client {
	if timeout <= 0 {
		timeout = 10 * time.Second
	}
	transport := &http.Transport{
		Proxy: http.ProxyFromEnvironment,
		DialContext: (&net.Dialer{
			Timeout:   5 * time.Second,
			KeepAlive: 30 * time.Second,
		}).DialContext,
		ForceAttemptHTTP2:     true,
		MaxIdleConns:          32,
		MaxIdleConnsPerHost:   16,
		IdleConnTimeout:       90 * time.Second,
		TLSHandshakeTimeout:   5 * time.Second,
		ExpectContinueTimeout: 1 * time.Second,
		ResponseHeaderTimeout: timeout,
	}
	return &http.Client{
		Timeout:   timeout,
		Transport: transport,
	}
}
