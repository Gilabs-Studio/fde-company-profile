package billing

import (
	"context"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// Seed populates the initial catalog of hypothetical billing plans.
// PERHATIAN: Seluruh harga paket (Starter, Growth, Scale) bersifat hipotesis
// untuk keperluan pengujian/pengembangan dan BUKAN harga komersial final.
func (m *Module) Seed(ctx context.Context, db *gorm.DB) error {
	now := time.Now().UTC()

	starterID, _ := uuid.NewV7()
	growthID, _ := uuid.NewV7()
	scaleID, _ := uuid.NewV7()

	plans := []Plan{
		{
			ID:          starterID.String(),
			Code:        PlanCodeStarter,
			Name:        "Starter",
			PriceIDR:    HypotheticalPriceStarter, // Rp7.500.000 (Hipotesis)
			ActiveSlots: 1,
			Description: "Paket Starter untuk kebutuhan pengembangan dasar (1 slot task aktif). Harga bersifat hipotesis untuk keperluan pengujian.",
			IsActive:    true,
			CreatedAt:   now,
			UpdatedAt:   now,
		},
		{
			ID:          growthID.String(),
			Code:        PlanCodeGrowth,
			Name:        "Growth",
			PriceIDR:    HypotheticalPriceGrowth, // Rp15.000.000 (Hipotesis)
			ActiveSlots: 2,
			Description: "Paket Growth untuk akselerasi fitur produk (2 slot task aktif). Harga bersifat hipotesis untuk keperluan pengujian.",
			IsActive:    true,
			CreatedAt:   now,
			UpdatedAt:   now,
		},
		{
			ID:          scaleID.String(),
			Code:        PlanCodeScale,
			Name:        "Scale",
			PriceIDR:    HypotheticalPriceScale, // Rp30.000.000 (Hipotesis)
			ActiveSlots: 4,                      // Slot dapat disesuaikan manual per kesepakatan
			Description: "Paket Scale kapasitas tinggi (slot dapat diatur manual). Harga bersifat hipotesis untuk keperluan pengujian.",
			IsActive:    true,
			CreatedAt:   now,
			UpdatedAt:   now,
		},
	}

	for _, p := range plans {
		err := db.WithContext(ctx).Clauses(clause.OnConflict{
			Columns:   []clause.Column{{Name: "code"}},
			DoNothing: true,
		}).Create(&p).Error
		if err != nil {
			return err
		}
	}

	return nil
}
