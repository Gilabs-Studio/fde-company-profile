package core

import (
	"fmt"
	"sync"
	"sync/atomic"
	"time"
)

// RealtimeEvent represents a compact push notification sent over SSE.
type RealtimeEvent struct {
	ID        string `json:"id"`
	Type      string `json:"type"`
	OrgID     string `json:"org_id,omitempty"`
	Payload   any    `json:"payload,omitempty"`
	Timestamp string `json:"timestamp"`
}

// EventHub broadcasts realtime domain events to subscribed org clients and staff sessions.
type EventHub struct {
	mu        sync.RWMutex
	orgSubs   map[string]map[chan RealtimeEvent]struct{}
	staffSubs map[chan RealtimeEvent]struct{}
	seq       atomic.Uint64
}

// NewEventHub creates a new EventHub instance.
func NewEventHub() *EventHub {
	return &EventHub{
		orgSubs:   make(map[string]map[chan RealtimeEvent]struct{}),
		staffSubs: make(map[chan RealtimeEvent]struct{}),
	}
}

var defaultEventHub = NewEventHub()

// DefaultEventHub returns the process-wide EventHub used by core and modules.
func DefaultEventHub() *EventHub {
	return defaultEventHub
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

// SubscribeOrg registers a buffered channel to receive events for a specific organization.
func (h *EventHub) SubscribeOrg(orgID string) chan RealtimeEvent {
	ch := make(chan RealtimeEvent, 32)
	h.mu.Lock()
	defer h.mu.Unlock()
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

// SubscribeStaff registers a buffered channel to receive global staff events.
func (h *EventHub) SubscribeStaff() chan RealtimeEvent {
	ch := make(chan RealtimeEvent, 32)
	h.mu.Lock()
	defer h.mu.Unlock()
	h.staffSubs[ch] = struct{}{}
	return ch
}

// UnsubscribeStaff removes and closes a staff subscriber channel.
func (h *EventHub) UnsubscribeStaff(ch chan RealtimeEvent) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if _, exists := h.staffSubs[ch]; exists {
		delete(h.staffSubs, ch)
		close(ch)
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
	for ch := range h.orgSubs[orgID] {
		select {
		case ch <- evt:
		default:
		}
	}
}

// PublishStaff sends a compact event to all active staff subscribers.
func (h *EventHub) PublishStaff(eventType string, orgID string, payload any) {
	evt := h.nextEvent(orgID, eventType, payload)
	h.mu.RLock()
	defer h.mu.RUnlock()
	for ch := range h.staffSubs {
		select {
		case ch <- evt:
		default:
		}
	}
}

// PublishOrgAndStaff sends a compact event to both the target organization and all staff subscribers.
func (h *EventHub) PublishOrgAndStaff(orgID, eventType string, payload any) {
	h.PublishOrg(orgID, eventType, payload)
	h.PublishStaff(eventType, orgID, payload)
}
