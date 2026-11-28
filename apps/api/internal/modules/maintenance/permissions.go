package maintenance

import "gilabs.id/portal/api/internal/platform/module"

// Permissions returns RBAC permissions defined by the maintenance module.
func (m *Module) Permissions() []module.Permission {
	return []module.Permission{
		{
			Code:        "maintenance:read",
			Description: "Membaca status aplikasi dan riwayat pemeliharaan organisasi",
		},
		{
			Code:        "maintenance:request",
			Description: "Mengajukan deploy aplikasi dan menyetujui penawaran maintenance",
		},
		{
			Code:        "maintenance:manage",
			Description: "Mengelola inventaris aplikasi, penawaran deploy, log pembaruan, dan server VPS (staf)",
		},
	}
}
