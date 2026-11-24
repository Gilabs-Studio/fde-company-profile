package delivery

import (
	"context"

	"gorm.io/gorm"
)

// Seed performs optional initial data seeding for the delivery module.
func (m *Module) Seed(ctx context.Context, db *gorm.DB) error {
	// Delivery module requires no mandatory initial seed
	return nil
}
