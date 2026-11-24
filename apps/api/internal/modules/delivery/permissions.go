package delivery

import "gilabs.id/portal/api/internal/platform/module"

// Permissions returns RBAC permissions defined by the delivery module.
func (m *Module) Permissions() []module.Permission {
	return []module.Permission{
		{
			Code:        "delivery:read",
			Description: "Membaca catatan rilis organisasi",
		},
		{
			Code:        "delivery:manage",
			Description: "Membuat, mengubah, dan menerbitkan catatan rilis (staf)",
		},
	}
}
