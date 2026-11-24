package db

import (
	"gorm.io/gorm"
)

// TenantScope enforces tenant isolation on queries.
// All repository queries against tenant-scoped tables MUST pass through this helper.
func TenantScope(orgID string) func(db *gorm.DB) *gorm.DB {
	return func(db *gorm.DB) *gorm.DB {
		return db.Where("org_id = ?", orgID)
	}
}
