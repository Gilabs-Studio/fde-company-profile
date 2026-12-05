package core

import (
	"errors"
	"fmt"
	"sync"
	"sync/atomic"
	"time"
)

var (
	ErrSSECapacityReached = errors.New("SSE_CAPACITY_REACHED")
	ErrHubClosed          = errors.New("SSE_HUB_CLOSED")
)

// RealtimeEvent represents a compact push notification sent over SSE.
type RealtimeEvent struct {
	ID        string `json:"id"`
	Type      string `json:"type"`
	OrgID     string `json:"org_id,omitempty"`
	Payload   any    `json:"payload,omitempty"`
	Timestamp string `json:"timestamp"`
}

// EventHub broadcasts realtime domain events to subscribed org clients and role-segmented staff sessions.
type EventHub struct {
	mu            sync.RWMutex
	orgSubs       map[string]map[chan RealtimeEvent]struct{}
	adminSubs     map[chan RealtimeEvent]struct{}
	engineerSubs  map[chan RealtimeEvent]struct{}
	seq           atomic.Uint64
	maxPerOrg     int
	maxTotal      int
	closed        bool
	shutdownHooks []func()
}

// NewEventHub creates a new EventHub instance with bounded connection limits.
func NewEventHub() *EventHub {
	return &EventHub{
		orgSubs:      make(map[string]map[chan RealtimeEvent]struct{}),
		adminSubs:    make(map[chan RealtimeEvent]struct{}),
		engineerSubs: make(map[chan RealtimeEvent]struct{}),
		maxPerOrg:    32,
		maxTotal:     300,
	}
}

var defaultEventHub = NewEventHub()

// DefaultEventHub returns the process-wide EventHub used by core and modules.
func DefaultEventHub() *EventHub {
	return defaultEventHub
}

// ConfigureLimits updates the per-org and global concurrent SSE connection caps.
func (h *EventHub) ConfigureLimits(maxPerOrg, maxTotal int) {
	if h == nil {
		return
	}
	h.mu.Lock()
	defer h.mu.Unlock()
	if maxPerOrg > 0 {
		h.maxPerOrg = maxPerOrg
	}
	if maxTotal > 0 {
		h.maxTotal = maxTotal
	}
}

func (h *EventHub) totalCountLocked() int {
	total := len(h.adminSubs) + len(h.engineerSubs)
	for _, subs := range h.orgSubs {
		total += len(subs)
	}
	return total
}

func (h *EventHub) nextEvent(orgID, eventType string, payload any) RealtimeEvent {
	n := h.seq.Add(1)
	now := time.Now().UTC()
	return RealtimeEvent{
		ID:        fmt.Sprintf("%d-%d", now.UnixMilli(), n),
		Type:      eventType,
		OrgID:     orgID,
		Payload:   payload,
		Timestamp: now.Format(time.RFC3339),
	}
}

// TrySubscribeOrg registers a buffered channel for orgID while enforcing per-org and global SSE caps.
func (h *EventHub) TrySubscribeOrg(orgID string) (chan RealtimeEvent, error) {
	h.mu.Lock()
	defer h.mu.Unlock()

	if h.closed {
		return nil, ErrHubClosed
	}
	if h.maxTotal > 0 && h.totalCountLocked() >= h.maxTotal {
		return nil, ErrSSECapacityReached
	}
	if h.maxPerOrg > 0 && len(h.orgSubs[orgID]) >= h.maxPerOrg {
		return nil, ErrSSECapacityReached
	}

	ch := make(chan RealtimeEvent, 32)
	if h.orgSubs[orgID] == nil {
		h.orgSubs[orgID] = make(map[chan RealtimeEvent]struct{})
	}
	h.orgSubs[orgID][ch] = struct{}{}
	return ch, nil
}

// SubscribeOrg registers a buffered channel to receive events for a specific organization.
func (h *EventHub) SubscribeOrg(orgID string) chan RealtimeEvent {
	ch := make(chan RealtimeEvent, 32)
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.closed {
		close(ch)
		return ch
	}
	if h.orgSubs[orgID] == nil {
		h.orgSubs[orgID] = make(map[chan RealtimeEvent]struct{})
	}
	h.orgSubs[orgID][ch] = struct{}{}
	return ch
}

// UnsubscribeOrg removes and closes an organization subscriber channel.
func (h *EventHub) UnsubscribeOrg(orgID string, ch chan RealtimeEvent) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if subs, ok := h.orgSubs[orgID]; ok {
		if _, exists := subs[ch]; exists {
			delete(subs, ch)
			close(ch)
		}
		if len(subs) == 0 {
			delete(h.orgSubs, orgID)
		}
	}
}

// SubscribeStaff registers a buffered channel to receive engineer-scoped staff events.
func (h *EventHub) SubscribeStaff() chan RealtimeEvent {
	return h.SubscribeStaffRole(StaffRoleEngineer)
}

// TrySubscribeStaffRole registers a role-scoped staff channel while enforcing global SSE caps.
func (h *EventHub) TrySubscribeStaffRole(staffRole string) (chan RealtimeEvent, error) {
	h.mu.Lock()
	defer h.mu.Unlock()

	if h.closed {
		return nil, ErrHubClosed
	}
	if h.maxTotal > 0 && h.totalCountLocked() >= h.maxTotal {
		return nil, ErrSSECapacityReached
	}

	ch := make(chan RealtimeEvent, 32)
	if staffRole == StaffRoleAdmin {
		h.adminSubs[ch] = struct{}{}
	} else {
		h.engineerSubs[ch] = struct{}{}
	}
	return ch, nil
}

// SubscribeStaffRole registers a buffered channel to receive staff events scoped to the given staff role.
func (h *EventHub) SubscribeStaffRole(staffRole string) chan RealtimeEvent {
	ch := make(chan RealtimeEvent, 32)
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.closed {
		close(ch)
		return ch
	}
	if staffRole == StaffRoleAdmin {
		h.adminSubs[ch] = struct{}{}
	} else {
		h.engineerSubs[ch] = struct{}{}
	}
	return ch
}

// UnsubscribeStaff removes and closes an engineer staff subscriber channel.
func (h *EventHub) UnsubscribeStaff(ch chan RealtimeEvent) {
	h.UnsubscribeStaffRole(StaffRoleEngineer, ch)
}

// UnsubscribeStaffRole removes and closes a role-scoped staff subscriber channel.
func (h *EventHub) UnsubscribeStaffRole(staffRole string, ch chan RealtimeEvent) {
	h.mu.Lock()
	defer h.mu.Unlock()
	target := h.engineerSubs
	if staffRole == StaffRoleAdmin {
		target = h.adminSubs
	}
	if _, exists := target[ch]; exists {
		delete(target, ch)
		close(ch)
	}
}

// OnShutdown registers a module callback invoked when DefaultEventHub().Shutdown() runs.
func (h *EventHub) OnShutdown(fn func()) {
	if h == nil || fn == nil {
		return
	}
	h.mu.Lock()
	if h.closed {
		h.mu.Unlock()
		fn()
		return
	}
	h.shutdownHooks = append(h.shutdownHooks, fn)
	h.mu.Unlock()
}

// Shutdown closes all active SSE subscriber channels so graceful HTTP shutdown completes immediately.
func (h *EventHub) Shutdown() {
	if h == nil {
		return
	}
	h.mu.Lock()
	if h.closed {
		h.mu.Unlock()
		return
	}
	h.closed = true
	for orgID, subs := range h.orgSubs {
		for ch := range subs {
			delete(subs, ch)
			close(ch)
		}
		delete(h.orgSubs, orgID)
	}
	for ch := range h.adminSubs {
		delete(h.adminSubs, ch)
		close(ch)
	}
	for ch := range h.engineerSubs {
		delete(h.engineerSubs, ch)
		close(ch)
	}
	hooks := append([]func(){}, h.shutdownHooks...)
	h.shutdownHooks = nil
	h.mu.Unlock()

	for _, fn := range hooks {
		if fn != nil {
			fn()
		}
	}
}

func sendToSubscribers(subs map[chan RealtimeEvent]struct{}, evt RealtimeEvent) {
	for ch := range subs {
		select {
		case ch <- evt:
		default:
		}
	}
}

// PublishOrg sends a compact event to all active subscribers of orgID.
func (h *EventHub) PublishOrg(orgID, eventType string, payload any) {
	if orgID == "" {
		return
	}
	evt := h.nextEvent(orgID, eventType, payload)
	h.mu.RLock()
	defer h.mu.RUnlock()
	sendToSubscribers(h.orgSubs[orgID], evt)
}

// PublishAdmin sends a compact event exclusively to active staff_admin subscribers.
func (h *EventHub) PublishAdmin(eventType string, orgID string, payload any) {
	evt := h.nextEvent(orgID, eventType, payload)
	h.mu.RLock()
	defer h.mu.RUnlock()
	sendToSubscribers(h.adminSubs, evt)
}

// PublishEngineer sends a compact event exclusively to active staff_engineer subscribers.
func (h *EventHub) PublishEngineer(eventType string, orgID string, payload any) {
	evt := h.nextEvent(orgID, eventType, payload)
	h.mu.RLock()
	defer h.mu.RUnlock()
	sendToSubscribers(h.engineerSubs, evt)
}

// PublishStaff routes a compact event to the relevant staff audience based on eventType.
func (h *EventHub) PublishStaff(eventType string, orgID string, payload any) {
	switch eventType {
	case "feedback.created", "feedback.updated", "staff.updated", "billing.updated", "staff_activity.created":
		h.PublishAdmin(eventType, orgID, payload)
	case "request.updated", "consultation.updated", "asset.updated", "maintenance.updated", "workspace.message":
		h.PublishEngineer(eventType, orgID, payload)
	default:
		evt := h.nextEvent(orgID, eventType, payload)
		h.mu.RLock()
		defer h.mu.RUnlock()
		sendToSubscribers(h.adminSubs, evt)
		sendToSubscribers(h.engineerSubs, evt)
	}
}

// PublishOrgAndStaff sends a compact event to both the target organization and all staff subscribers.
func (h *EventHub) PublishOrgAndStaff(orgID, eventType string, payload any) {
	h.PublishOrg(orgID, eventType, payload)
	h.PublishStaff(eventType, orgID, payload)
}
