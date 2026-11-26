package workspace

import "sync"

// Hub manages per-organization SSE message subscribers in memory.
type Hub struct {
	mu          sync.RWMutex
	subscribers map[string]map[chan Message]struct{}
}

// NewHub creates a new workspace SSE Hub.
func NewHub() *Hub {
	return &Hub{
		subscribers: make(map[string]map[chan Message]struct{}),
	}
}

// Subscribe registers a subscriber channel for an organization.
func (h *Hub) Subscribe(orgID string) chan Message {
	ch := make(chan Message, 32)
	h.mu.Lock()
	defer h.mu.Unlock()

	if h.subscribers[orgID] == nil {
		h.subscribers[orgID] = make(map[chan Message]struct{})
	}
	h.subscribers[orgID][ch] = struct{}{}
	return ch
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
