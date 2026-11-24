package backlog

import (
	"context"

	"gorm.io/gorm"
)

// Seed performs optional initial data seeding for the backlog module.
func (m *Module) Seed(_ context.Context, _ *gorm.DB) error {
	return nil
}
