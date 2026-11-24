package example

import (
	"context"
	"errors"

	"gilabs.id/portal/api/internal/platform/db"
	"gorm.io/gorm"
)

var ErrNotFound = errors.New("example item not found")

type Repository interface {
	Create(ctx context.Context, item *ExampleItem) error
	GetByID(ctx context.Context, orgID, id string) (*ExampleItem, error)
	List(ctx context.Context, orgID string, offset, limit int) ([]ExampleItem, int64, error)
	Update(ctx context.Context, orgID, id string, name, description string) (*ExampleItem, error)
	Delete(ctx context.Context, orgID, id string) error
}

type repository struct {
	db *gorm.DB
}

func NewRepository(gdb *gorm.DB) Repository {
	return &repository{db: gdb}
}

func (r *repository) Create(ctx context.Context, item *ExampleItem) error {
	return r.db.WithContext(ctx).Create(item).Error
}

func (r *repository) GetByID(ctx context.Context, orgID, id string) (*ExampleItem, error) {
	var item ExampleItem
	err := r.db.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Where("id = ?", id).
		First(&item).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &item, nil
}

func (r *repository) List(ctx context.Context, orgID string, offset, limit int) ([]ExampleItem, int64, error) {
	var items []ExampleItem
	var total int64

	query := r.db.WithContext(ctx).Model(&ExampleItem{}).Scopes(db.TenantScope(orgID))
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	if err := query.Order("created_at DESC").Offset(offset).Limit(limit).Find(&items).Error; err != nil {
		return nil, 0, err
	}

	return items, total, nil
}

func (r *repository) Update(ctx context.Context, orgID, id string, name, description string) (*ExampleItem, error) {
	item, err := r.GetByID(ctx, orgID, id)
	if err != nil {
		return nil, err
	}

	updates := map[string]any{}
	if name != "" {
		updates["name"] = name
	}
	if description != "" {
		updates["description"] = description
	}

	if len(updates) > 0 {
		err = r.db.WithContext(ctx).Model(item).
			Scopes(db.TenantScope(orgID)).
			Where("id = ?", id).
			Updates(updates).Error
		if err != nil {
			return nil, err
		}
	}

	return r.GetByID(ctx, orgID, id)
}

func (r *repository) Delete(ctx context.Context, orgID, id string) error {
	res := r.db.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Where("id = ?", id).
		Delete(&ExampleItem{})
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return ErrNotFound
	}
	return nil
}
