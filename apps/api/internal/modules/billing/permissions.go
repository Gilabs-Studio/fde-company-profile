package billing

import "gilabs.id/portal/api/internal/platform/module"

// Permissions returns RBAC permissions defined by the billing module.
func (m *Module) Permissions() []module.Permission {
	return []module.Permission{
		{
			Code:        "billing:manage",
			Description: "Melihat invoice, mengunggah bukti bayar, dan mengelola paket langganan",
		},
	}
}
