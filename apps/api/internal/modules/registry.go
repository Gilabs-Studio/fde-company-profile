package modules

import (
	"sync"

	"gilabs.id/portal/api/internal/modules/backlog"
	"gilabs.id/portal/api/internal/modules/billing"
	"gilabs.id/portal/api/internal/modules/delivery"
	"gilabs.id/portal/api/internal/modules/maintenance"
	"gilabs.id/portal/api/internal/modules/workspace"
	"gilabs.id/portal/api/internal/platform/module"
)

// Module alias from platform/module.
type Module = module.Module
type Permission = module.Permission

var (
	mu      sync.RWMutex
	modules = make(map[string]Module)
)

// Register registers a module into the central registry.
func Register(m Module) {
	mu.Lock()
	defer mu.Unlock()
	modules[m.ID()] = m
}

// GetAll returns all registered modules in deterministic slice.
func GetAll() []Module {
	mu.RLock()
	defer mu.RUnlock()
	res := make([]Module, 0, len(modules))
	for _, m := range modules {
		res = append(res, m)
	}
	return res
}

// Get finds a module by its identifier.
func Get(id string) (Module, bool) {
	mu.RLock()
	defer mu.RUnlock()
	m, ok := modules[id]
	return m, ok
}

func init() {
	Register(billing.New())
	Register(backlog.New())
	Register(delivery.New())
	Register(maintenance.New())
	Register(workspace.New())
}
