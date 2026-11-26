package backlog

import "gilabs.id/portal/api/internal/platform/module"

// Permissions returns RBAC permissions defined by the backlog module.
func (m *Module) Permissions() []module.Permission {
	return []module.Permission{
		{
			Code:        "backlog:read",
			Description: "Membaca daftar dan detail project backlog organisasi",
		},
		{
			Code:        "backlog:create",
			Description: "Membuat project dan menambah request fitur baru (khusus klien)",
		},
		{
			Code:        "backlog:prioritize",
			Description: "Mengatur urutan prioritas project dan fitur (khusus klien)",
		},
		{
			Code:        "backlog:review",
			Description: "Menerima hasil atau meminta revisi project (khusus klien)",
		},
		{
			Code:        "backlog:approve",
			Description: "Menyetujui request masuk dan menggerakkan status pengerjaan (khusus staf)",
		},
		{
			Code:        "backlog:schedule",
			Description: "Mengelola jadwal dan status penyelesaian per fitur (khusus staf)",
		},
	}
}
