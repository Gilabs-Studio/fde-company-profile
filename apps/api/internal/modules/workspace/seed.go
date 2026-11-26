package workspace

import (
	"context"

	"gorm.io/gorm"
)

// Seed performs optional initial seeding for workspace module.
func (m *Module) Seed(_ context.Context, _ *gorm.DB) error {
	return nil
}
