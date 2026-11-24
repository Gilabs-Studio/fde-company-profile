package core

import (
	"context"
	"errors"
	"fmt"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// OrgsService provides organization capacity and lock methods consumed by modules (e.g. backlog, billing).
type OrgsService struct {
	db *gorm.DB
}

// NewOrgsService creates a new OrgsService.
func NewOrgsService(db *gorm.DB) *OrgsService {
	return &OrgsService{db: db}
}

// GetActiveSlotLimit retrieves the current active slot limit for an organization.
func (s *OrgsService) GetActiveSlotLimit(ctx context.Context, orgID string) (int, error) {
	var org Organization
	if err := s.db.WithContext(ctx).Select("active_slot_limit").First(&org, "id = ?", orgID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return 0, fmt.Errorf("organization not found: %s", orgID)
		}
		return 0, fmt.Errorf("fetching active slot limit: %w", err)
	}
	return org.ActiveSlotLimit, nil
}

// SetActiveSlotLimit updates the active slot limit for an organization (invoked by staff or billing module).
func (s *OrgsService) SetActiveSlotLimit(ctx context.Context, tx *gorm.DB, orgID string, limit int) error {
	if limit < 1 {
		return fmt.Errorf("active slot limit must be at least 1, got %d", limit)
	}

	target := s.db
	if tx != nil {
		target = tx
	}

	res := target.WithContext(ctx).Model(&Organization{}).Where("id = ?", orgID).Update("active_slot_limit", limit)
	if res.Error != nil {
		return fmt.Errorf("updating active slot limit: %w", res.Error)
	}
	if res.RowsAffected == 0 {
		return fmt.Errorf("organization not found: %s", orgID)
	}
	return nil
}

// LockOrgForUpdate locks the organization row using SELECT ... FOR UPDATE within a transaction.
func (s *OrgsService) LockOrgForUpdate(ctx context.Context, tx *gorm.DB, orgID string) (*Organization, error) {
	if tx == nil {
		return nil, errors.New("LockOrgForUpdate requires an active transaction")
	}

	var org Organization
	err := tx.WithContext(ctx).
		Clauses(clause.Locking{Strength: "UPDATE"}).
		First(&org, "id = ?", orgID).Error
	if err != nil {
		return nil, fmt.Errorf("locking organization %s for update: %w", orgID, err)
	}

	return &org, nil
}
