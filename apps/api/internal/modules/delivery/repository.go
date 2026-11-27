package delivery

import (
	"context"
	"errors"
	"time"

	"gilabs.id/portal/api/internal/platform/db"
	"gorm.io/gorm"
)

var ErrNotFound = errors.New("release not found")

// OwnerContact holds email and name for notifications.
type OwnerContact struct {
	Email string `json:"email"`
	Name  string `json:"name"`
}

type Repository interface {
	DB() *gorm.DB
	CreateRelease(ctx context.Context, release *Release) error
	GetReleaseByID(ctx context.Context, orgID, id string, includeItems bool, onlyPublished bool) (*Release, error)
	ListReleases(ctx context.Context, orgID string, onlyPublished bool, offset, limit int) ([]Release, int64, error)
	UpdateDraftRelease(ctx context.Context, release *Release, items []ReleaseItem) error
	UpdatePublishedRelease(ctx context.Context, orgID, id string, summary string, itemNotes map[string]string) (*Release, error)
	PublishRelease(ctx context.Context, orgID, id string, publishedAt time.Time) (*Release, error)
	FindOrgOwners(ctx context.Context, orgID string) ([]OwnerContact, error)
}

type repository struct {
	db *gorm.DB
}

func NewRepository(gdb *gorm.DB) Repository {
	return &repository{db: gdb}
}

func (r *repository) DB() *gorm.DB {
	return r.db
}

func (r *repository) CreateRelease(ctx context.Context, release *Release) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(release).Error; err != nil {
			return err
		}
		return nil
	})
}

func (r *repository) GetReleaseByID(ctx context.Context, orgID, id string, includeItems bool, onlyPublished bool) (*Release, error) {
	var release Release
	query := r.db.WithContext(ctx).Model(&Release{})

	if orgID != "" {
		query = query.Scopes(db.TenantScope(orgID))
	}
	query = query.Where("id = ?", id)

	if onlyPublished {
		query = query.Where("status = ?", StatusPublished)
	}

	if includeItems {
		query = query.Preload("Items", func(tx *gorm.DB) *gorm.DB {
			return tx.Order("sort_order ASC, created_at ASC")
		})
	}

	err := query.First(&release).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrNotFound
		}
		return nil, err
	}

	return &release, nil
}

func (r *repository) ListReleases(ctx context.Context, orgID string, onlyPublished bool, offset, limit int) ([]Release, int64, error) {
	var releases []Release
	var total int64

	query := r.db.WithContext(ctx).Model(&Release{})
	if orgID != "" {
		query = query.Scopes(db.TenantScope(orgID))
	}
	if onlyPublished {
		query = query.Where("status = ?", StatusPublished)
	}

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	err := query.
		Preload("Items", func(tx *gorm.DB) *gorm.DB {
			return tx.Order("sort_order ASC, created_at ASC")
		}).
		Order("published_at DESC NULLS LAST, created_at DESC").
		Offset(offset).
		Limit(limit).
		Find(&releases).Error
	if err != nil {
		return nil, 0, err
	}

	return releases, total, nil
}

func (r *repository) UpdateDraftRelease(ctx context.Context, release *Release, items []ReleaseItem) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// Update release row
		res := tx.Model(&Release{}).
			Scopes(db.TenantScope(release.OrgID)).
			Where("id = ? AND status = ?", release.ID, StatusDraft).
			Updates(map[string]any{
				"title":        release.Title,
				"summary":      release.Summary,
				"period_start": release.PeriodStart,
				"period_end":   release.PeriodEnd,
				"updated_at":   release.UpdatedAt,
			})
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected == 0 {
			return ErrNotFound
		}

		// Replace items if provided
		if items != nil {
			if err := tx.Where("release_id = ? AND org_id = ?", release.ID, release.OrgID).Delete(&ReleaseItem{}).Error; err != nil {
				return err
			}
			if len(items) > 0 {
				if err := tx.Create(&items).Error; err != nil {
					return err
				}
			}
		}

		return nil
	})
}

func (r *repository) UpdatePublishedRelease(ctx context.Context, orgID, id string, summary string, itemNotes map[string]string) (*Release, error) {
	var updatedRelease *Release
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		now := time.Now().UTC()
		updates := map[string]any{
			"summary":    summary,
			"updated_at": now,
		}

		query := tx.Model(&Release{}).Where("id = ? AND status = ?", id, StatusPublished)
		if orgID != "" {
			query = query.Scopes(db.TenantScope(orgID))
		}

		res := query.Updates(updates)
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected == 0 {
			return ErrNotFound
		}

		// Update item notes if provided
		for itemID, note := range itemNotes {
			itemQuery := tx.Model(&ReleaseItem{}).Where("id = ? AND release_id = ?", itemID, id)
			if orgID != "" {
				itemQuery = itemQuery.Scopes(db.TenantScope(orgID))
			}
			if err := itemQuery.Updates(map[string]any{
				"note":       note,
				"updated_at": now,
			}).Error; err != nil {
				return err
			}
		}

		var rel Release
		selQuery := tx.Where("id = ?", id)
		if orgID != "" {
			selQuery = selQuery.Scopes(db.TenantScope(orgID))
		}
		if err := selQuery.Preload("Items", func(t *gorm.DB) *gorm.DB {
			return t.Order("sort_order ASC, created_at ASC")
		}).First(&rel).Error; err != nil {
			return err
		}

		updatedRelease = &rel
		return nil
	})

	if err != nil {
		return nil, err
	}
	return updatedRelease, nil
}

func (r *repository) PublishRelease(ctx context.Context, orgID, id string, publishedAt time.Time) (*Release, error) {
	var published *Release
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		query := tx.Model(&Release{}).Where("id = ?", id)
		if orgID != "" {
			query = query.Scopes(db.TenantScope(orgID))
		}

		res := query.Updates(map[string]any{
			"status":       StatusPublished,
			"published_at": publishedAt,
			"updated_at":   publishedAt,
		})
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected == 0 {
			return ErrNotFound
		}

		var rel Release
		selQuery := tx.Where("id = ?", id)
		if orgID != "" {
			selQuery = selQuery.Scopes(db.TenantScope(orgID))
		}
		if err := selQuery.Preload("Items", func(t *gorm.DB) *gorm.DB {
			return t.Order("sort_order ASC, created_at ASC")
		}).First(&rel).Error; err != nil {
			return err
		}

		published = &rel
		return nil
	})

	if err != nil {
		return nil, err
	}
	return published, nil
}

func (r *repository) FindOrgOwners(ctx context.Context, orgID string) ([]OwnerContact, error) {
	var owners []OwnerContact
	err := r.db.WithContext(ctx).
		Table("core_users").
		Select("core_users.email, core_users.name").
		Joins("JOIN core_memberships ON core_memberships.user_id = core_users.id").
		Where("core_memberships.org_id = ? AND core_memberships.role = ? AND core_users.deleted_at IS NULL", orgID, "client_owner").
		Scan(&owners).Error
	if err != nil {
		return nil, err
	}
	return owners, nil
}
