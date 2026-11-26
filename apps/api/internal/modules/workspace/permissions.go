package workspace

import "gilabs.id/portal/api/internal/platform/module"

// Permissions returns RBAC permissions defined by the workspace module.
func (m *Module) Permissions() []module.Permission {
	return []module.Permission{
		{
			Code:        "workspace:read",
			Description: "Membaca percakapan live chat workspace organisasi",
		},
		{
			Code:        "workspace:send",
			Description: "Mengirim pesan live chat di workspace organisasi",
		},
	}
}
