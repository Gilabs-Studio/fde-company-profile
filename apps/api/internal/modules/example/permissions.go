package example

import "gilabs.id/portal/api/internal/platform/module"

// Permissions returns RBAC permissions defined by the example module.
func (m *Module) Permissions() []module.Permission {
	return []module.Permission{
		{
			Code:        "example:manage",
			Description: "Mengelola item contoh (CRUD)",
		},
	}
}
