package backlog

import "gilabs.id/portal/api/internal/platform/module"

// Permissions returns RBAC permissions defined by the backlog module.
func (m *Module) Permissions() []module.Permission {
	return []module.Permission{
		{
			Code:        "backlog:read",
			Description: "Membaca daftar dan detail request backlog organisasi",
		},
		{
			Code:        "backlog:create",
			Description: "Membuat request backlog baru",
		},
		{
			Code:        "backlog:review",
			Description: "Menerima hasil atau meminta revisi request backlog",
		},
		{
			Code:        "backlog:manage",
			Description: "Mengelola prioritas, posisi, dan transisi status rekayasa (khusus staf)",
		},
	}
}
