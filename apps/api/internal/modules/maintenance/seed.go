package maintenance

import (
	"context"

	"gorm.io/gorm"
)

// Seed runs initial seed logic for the maintenance module.
func (m *Module) Seed(ctx context.Context, db *gorm.DB) error {
	return nil
}
