package example

import (
	"context"

	"gorm.io/gorm"
)

// Seed performs optional initial data seeding for the example module.
func (m *Module) Seed(ctx context.Context, db *gorm.DB) error {
	// Example module requires no mandatory initial seed
	return nil
}
