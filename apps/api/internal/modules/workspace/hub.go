package workspace

import (
	"sync"

	"gilabs.id/portal/api/internal/core"
)

// Hub manages per-organization SSE message subscribers in memory.
type Hub struct {
	mu          sync.RWMutex
	subscribers map[string]map[chan Message]struct{}
	maxPerOrg   int
	maxTotal    int
	closed      bool
}

// NewHub creates a new workspace SSE Hub with default bounded capacity.
func NewHub() *Hub {
	return &Hub{
		subscribers: make(map[string]map[chan Message]struct{}),
		maxPerOrg:   32,
		maxTotal:    300,
	}
}

// ConfigureLimits sets the per-organization and global SSE connection caps.
func (h *Hub) ConfigureLimits(maxPerOrg, maxTotal int) {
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

func (h *Hub) totalLocked() int {
	total := 0
	for _, subs := range h.subscribers {
		total += len(subs)
	}
	return total
}

// TrySubscribe registers a subscriber channel while enforcing per-org and global SSE caps.
func (h *Hub) TrySubscribe(orgID string) (chan Message, error) {
	h.mu.Lock()
	defer h.mu.Unlock()

	if h.closed {
		return nil, core.ErrHubClosed
	}
	if h.maxTotal > 0 && h.totalLocked() >= h.maxTotal {
		return nil, core.ErrSSECapacityReached
	}
	if h.maxPerOrg > 0 && len(h.subscribers[orgID]) >= h.maxPerOrg {
		return nil, core.ErrSSECapacityReached
	}

	ch := make(chan Message, 32)
	if h.subscribers[orgID] == nil {
		h.subscribers[orgID] = make(map[chan Message]struct{})
	}
	h.subscribers[orgID][ch] = struct{}{}
	return ch, nil
}

// Subscribe registers a subscriber channel for an organization.
func (h *Hub) Subscribe(orgID string) chan Message {
	ch := make(chan Message, 32)
	h.mu.Lock()
	defer h.mu.Unlock()

	if h.closed {
		close(ch)
		return ch
	}
	if h.subscribers[orgID] == nil {
		h.subscribers[orgID] = make(map[chan Message]struct{})
	}
	h.subscribers[orgID][ch] = struct{}{}
	return ch
}

// Shutdown closes all active subscriber channels so SSE handlers exit promptly on shutdown.
func (h *Hub) Shutdown() {
	if h == nil {
		return
	}
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.closed {
		return
	}
	h.closed = true
	for orgID, orgSubs := range h.subscribers {
		for ch := range orgSubs {
			delete(orgSubs, ch)
			close(ch)
		}
		delete(h.subscribers, orgID)
	}
}

// Unsubscribe removes and closes a subscriber channel.
func (h *Hub) Unsubscribe(orgID string, ch chan Message) {
	h.mu.Lock()
	defer h.mu.Unlock()

	if orgSubs, ok := h.subscribers[orgID]; ok {
		if _, exists := orgSubs[ch]; exists {
			delete(orgSubs, ch)
			close(ch)
		}
		if len(orgSubs) == 0 {
			delete(h.subscribers, orgID)
		}
	}
}

// Publish broadcasts a message to all active subscribers of its organization.
func (h *Hub) Publish(msg Message) {
	h.mu.RLock()
	defer h.mu.RUnlock()

	orgSubs, ok := h.subscribers[msg.OrgID]
	if !ok {
		return
	}
	for ch := range orgSubs {
		select {
		case ch <- msg:
		default:
			// Drop if subscriber buffer is full so slow clients never block senders
		}
	}
}
