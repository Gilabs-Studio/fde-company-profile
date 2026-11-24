package core

import (
	"context"
	"fmt"
	"time"

	"gorm.io/gorm"
)

// NumberingService provides atomic sequential numbering per organization and key.
type NumberingService struct {
	db *gorm.DB
}

// NewNumberingService creates a new NumberingService.
func NewNumberingService(db *gorm.DB) *NumberingService {
	return &NumberingService{db: db}
}

// Next returns the next sequence number for the given key and orgID atomically.
// If tx is provided, it operates inside that transaction; otherwise it uses the base db.
func (n *NumberingService) Next(ctx context.Context, tx *gorm.DB, key string, orgID string) (int64, error) {
	if orgID == "" {
		return 0, fmt.Errorf("orgID cannot be empty for numbering")
	}
	if key == "" {
		return 0, fmt.Errorf("key cannot be empty for numbering")
	}

	target := n.db
	if tx != nil {
		target = tx
	}

	query := `
		INSERT INTO core_counters (org_id, key, current_val, updated_at)
		VALUES (?, ?, 1, ?)
		ON CONFLICT (org_id, key)
		DO UPDATE SET current_val = core_counters.current_val + 1, updated_at = ?
		RETURNING current_val;
	`

	now := time.Now().UTC()
	var nextVal int64
	if err := target.WithContext(ctx).Raw(query, orgID, key, now, now).Scan(&nextVal).Error; err != nil {
		return 0, fmt.Errorf("incrementing counter for %s/%s: %w", orgID, key, err)
	}

	return nextVal, nil
}
