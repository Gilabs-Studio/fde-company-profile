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
			PriceIDR:    HypotheticalPriceStarter, // Rp1.700.000
			ActiveSlots: 1,
			Description: "Untuk UMKM dan bisnis kecil (1 task aktif, unlimited request backlog).",
			IsActive:    true,
			CreatedAt:   now,
			UpdatedAt:   now,
		},
		{
			ID:          growthID.String(),
			Code:        PlanCodeGrowth,
			Name:        "Growth",
			PriceIDR:    HypotheticalPriceGrowth, // Rp7.700.000
			ActiveSlots: 2,
			Description: "Untuk bisnis berkembang dan startup (hingga 2 task aktif, API & integrasi).",
			IsActive:    true,
			CreatedAt:   now,
			UpdatedAt:   now,
		},
		{
			ID:          scaleID.String(),
			Code:        PlanCodeScale,
			Name:        "Scale",
			PriceIDR:    HypotheticalPriceScale, // Rp17.000.000
			ActiveSlots: 4,                      // Slot engineering pod dapat disesuaikan per kesepakatan
			Description: "Engineering pod dengan kapasitas sesuai kesepakatan untuk kebutuhan berkelanjutan.",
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
