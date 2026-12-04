package core

import (
	"context"
	"errors"
	"fmt"
	"html"
	"io"
	"log/slog"
	"net/http"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"time"

	"gilabs.id/portal/api/internal/platform/cache"
	"gilabs.id/portal/api/internal/platform/db"
	"gilabs.id/portal/api/internal/platform/httpx"
	"gilabs.id/portal/api/internal/platform/storage"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

const (
	AssetCategorySourceCode      = "source_code"
	AssetCategoryFeatureProof    = "feature_proof"
	AssetCategoryClientReference = "client_reference"

	AssetStatusActive  = "active"
	AssetStatusExpired = "expired"
)

var (
	ErrAssetNotFound        = errors.New("ASSET_NOT_FOUND")
	ErrAssetExpired         = errors.New("ASSET_EXPIRED")
	ErrInvalidAssetCategory = errors.New("INVALID_ASSET_CATEGORY")
	ErrAssetForbidden       = errors.New("ASSET_FORBIDDEN")
)

// AssetRetentionPolicy describes the two-stage automatic retention rules.
type AssetRetentionPolicy struct {
	MediaRetentionDays  int `json:"media_retention_days"`
	SourceRetentionDays int `json:"source_retention_days"`
	DBRetentionDays     int `json:"db_retention_days"`
}

func normalizePolicy(p AssetRetentionPolicy) AssetRetentionPolicy {
	if p.MediaRetentionDays <= 0 {
		p.MediaRetentionDays = 30
	}
	if p.SourceRetentionDays <= 0 {
		p.SourceRetentionDays = 90
	}
	if p.DBRetentionDays <= 0 {
		p.DBRetentionDays = 180
	}
	if p.DBRetentionDays < p.SourceRetentionDays {
		p.DBRetentionDays = p.SourceRetentionDays + 30
	}
	return p
}

// Asset represents an uploaded deliverable archive, feature proof media, or client visual reference.
type Asset struct {
	ID                       string     `gorm:"primaryKey" json:"id"`
	OrgID                    string     `gorm:"index;not null" json:"org_id"`
	OrgNameSnapshot          string     `gorm:"not null;default:''" json:"org_name_snapshot"`
	RequestRef               string     `gorm:"index;not null;default:''" json:"request_ref"`
	RequestTitleSnapshot     string     `gorm:"not null;default:''" json:"request_title_snapshot"`
	RoadmapItemRef           string     `gorm:"not null;default:''" json:"roadmap_item_ref"`
	RoadmapItemTitleSnapshot string     `gorm:"not null;default:''" json:"roadmap_item_title_snapshot"`
	Category                 string     `gorm:"not null" json:"category"`
	VersionLabel             string     `gorm:"not null;default:''" json:"version_label"`
	Note                     string     `gorm:"not null;default:''" json:"note"`
	OriginalName             string     `gorm:"not null" json:"original_name"`
	StorageKey               string     `gorm:"not null" json:"-"`
	MimeType                 string     `gorm:"not null" json:"mime_type"`
	SizeBytes                int64      `gorm:"not null;default:0" json:"size_bytes"`
	OriginalSizeBytes        int64      `gorm:"not null;default:0" json:"original_size_bytes"`
	Width                    int        `gorm:"not null;default:0" json:"width"`
	Height                   int        `gorm:"not null;default:0" json:"height"`
	UploadedByID             string     `gorm:"not null" json:"uploaded_by_id"`
	UploadedByName           string     `gorm:"not null" json:"uploaded_by_name"`
	UploadedByRole           string     `gorm:"not null" json:"uploaded_by_role"`
	Status                   string     `gorm:"not null;default:'active'" json:"status"`
	ExpiresAt                time.Time  `gorm:"not null" json:"expires_at"`
	PurgedAt                 *time.Time `json:"purged_at,omitempty"`
	DBPurgeAt                time.Time  `gorm:"not null" json:"db_purge_at"`
	CreatedAt                time.Time  `json:"created_at"`
}

func (Asset) TableName() string {
	return "core_assets"
}

// AssetFilter defines query parameters for listing assets.
type AssetFilter struct {
	OrgID      string
	Category   string
	Status     string
	RequestRef string
	Query      string
	Offset     int
	Limit      int
}

// AssetFolderSummary summarizes grouped asset folders for Drive navigation.
type AssetFolderSummary struct {
	Key         string     `json:"key"`
	Label       string     `json:"label"`
	OrgID       string     `json:"org_id,omitempty"`
	OrgName     string     `json:"org_name,omitempty"`
	OrgSlug     string     `json:"org_slug,omitempty"`
	OrgStatus   string     `json:"org_status,omitempty"`
	RequestRef  string     `json:"request_ref,omitempty"`
	ItemCount   int64      `json:"item_count"`
	ActiveCount int64      `json:"active_count"`
	TotalBytes  int64      `json:"total_bytes"`
	LatestAt    *time.Time `json:"latest_at,omitempty"`
}

// AssetStorageSummary summarizes active storage, live cloud storage usage (when R2 is configured),
// retention policy, and folder counts.
type AssetStorageSummary struct {
	Policy           AssetRetentionPolicy  `json:"policy"`
	CloudStorage     *storage.BucketUsage  `json:"cloud_storage,omitempty"`
	ActiveBytes      int64                 `json:"active_bytes"`
	SavedBytes       int64                 `json:"saved_bytes"`
	TotalCount       int64                 `json:"total_count"`
	ActiveCount      int64                 `json:"active_count"`
	ExpiredCount     int64                 `json:"expired_count"`
	CountsByCategory map[string]int64      `json:"counts_by_category"`
	BytesByCategory  map[string]int64      `json:"bytes_by_category"`
	OrgFolders       []AssetFolderSummary  `json:"org_folders"`
	ProjectFolders   []AssetFolderSummary  `json:"project_folders"`
}

// UploadAssetInput defines parameters for uploading a sanitized asset.
type UploadAssetInput struct {
	OrgID                    string
	RequestRef               string
	RequestTitleSnapshot     string
	RoadmapItemRef           string
	RoadmapItemTitleSnapshot string
	Category                 string
	VersionLabel             string
	Note                     string
	OriginalName             string
	OriginalSizeBytes        int64
	Reader                   io.Reader
	UploaderID               string
	UploaderName             string
	UploaderRole             string
	IsStaff                  bool
	SkipNotification         bool
}

// AssetService manages asset uploads, tenant-isolated reads, and automatic expiration sweeping.
type AssetService struct {
	db         *gorm.DB
	store      storage.Storage
	policy     AssetRetentionPolicy
	logger     *slog.Logger
	usageCache *cache.TTLCache[storage.BucketUsage]
}

// NewAssetService creates a new AssetService.
func NewAssetService(gdb *gorm.DB, store storage.Storage, policy AssetRetentionPolicy, logger *slog.Logger) *AssetService {
	if logger == nil {
		logger = slog.Default()
	}
	return &AssetService{
		db:     gdb,
		store:  store,
		policy: normalizePolicy(policy),
		logger: logger,
		usageCache: cache.NewTTLCache(cache.Options[storage.BucketUsage]{
			TTL:         2 * time.Minute,
			MaxEntries:  4,
			LoadTimeout: 4 * time.Second,
		}),
	}
}

func IsValidAssetCategory(c string) bool {
	return c == AssetCategorySourceCode || c == AssetCategoryFeatureProof || c == AssetCategoryClientReference
}

func (s *AssetService) Policy() AssetRetentionPolicy {
	return s.policy
}

func (s *AssetService) UploadAsset(ctx context.Context, input UploadAssetInput) (*Asset, error) {
	if strings.TrimSpace(input.OrgID) == "" {
		return nil, errors.New("org_id is required")
	}
	category := strings.TrimSpace(input.Category)
	if !IsValidAssetCategory(category) {
		return nil, ErrInvalidAssetCategory
	}
	if !input.IsStaff && category != AssetCategoryClientReference {
		return nil, ErrAssetForbidden
	}

	allowArchive := category == AssetCategorySourceCode
	sanitized, err := storage.InspectAndSanitizeUpload(input.OriginalName, input.Reader, allowArchive)
	if err != nil {
		return nil, err
	}

	assetID, err := uuid.NewV7()
	if err != nil {
		assetID = uuid.New()
	}

	now := time.Now().UTC()
	retentionDays := s.policy.MediaRetentionDays
	if category == AssetCategorySourceCode {
		retentionDays = s.policy.SourceRetentionDays
	}
	expiresAt := now.AddDate(0, 0, retentionDays)
	dbPurgeAt := now.AddDate(0, 0, s.policy.DBRetentionDays)

	storageKey := fmt.Sprintf("assets/%s/%s/%s-%s", input.OrgID, category, assetID.String(), sanitized.SafeFilename)
	if err := s.store.SaveRaw(ctx, storageKey, sanitized.Data, sanitized.MimeType); err != nil {
		return nil, fmt.Errorf("storing sanitized asset: %w", err)
	}

	var orgName string
	_ = s.db.WithContext(ctx).Table("core_orgs").Select("name").Where("id = ?", input.OrgID).Scan(&orgName).Error

	origSize := input.OriginalSizeBytes
	if origSize <= 0 {
		origSize = int64(len(sanitized.Data))
	}

	asset := &Asset{
		ID:                       assetID.String(),
		OrgID:                    input.OrgID,
		OrgNameSnapshot:          strings.TrimSpace(orgName),
		RequestRef:               strings.TrimSpace(input.RequestRef),
		RequestTitleSnapshot:     strings.TrimSpace(input.RequestTitleSnapshot),
		RoadmapItemRef:           strings.TrimSpace(input.RoadmapItemRef),
		RoadmapItemTitleSnapshot: strings.TrimSpace(input.RoadmapItemTitleSnapshot),
		Category:                 category,
		VersionLabel:             strings.TrimSpace(input.VersionLabel),
		Note:                     strings.TrimSpace(input.Note),
		OriginalName:             sanitized.SafeFilename,
		StorageKey:               storageKey,
		MimeType:                 sanitized.MimeType,
		SizeBytes:                int64(len(sanitized.Data)),
		OriginalSizeBytes:        origSize,
		Width:                    sanitized.Width,
		Height:                   sanitized.Height,
		UploadedByID:             input.UploaderID,
		UploadedByName:           strings.TrimSpace(input.UploaderName),
		UploadedByRole:           input.UploaderRole,
		Status:                   AssetStatusActive,
		ExpiresAt:                expiresAt,
		DBPurgeAt:                dbPurgeAt,
		CreatedAt:                now,
	}

	if err := s.db.WithContext(ctx).Create(asset).Error; err != nil {
		_ = s.store.Delete(ctx, storageKey)
		return nil, fmt.Errorf("recording asset metadata: %w", err)
	}
	s.usageCache.Delete("r2_usage")

	notifTitle := "Asset baru diunggah"
	if asset.RequestTitleSnapshot != "" {
		notifTitle = "Asset baru di " + asset.RequestTitleSnapshot
	}
	notifPreview := asset.OriginalName
	if asset.Note != "" {
		notifPreview = asset.OriginalName + " - " + asset.Note
	}
	if !input.SkipNotification {
		notifInput := EmitNotificationInput{
			OrgID:           asset.OrgID,
			OrgNameSnapshot: asset.OrgNameSnapshot,
			Category:        NotifCategoryAsset,
			GroupKey:        "asset:" + asset.OrgID,
			Title:           notifTitle,
			BodyPreview:     notifPreview,
			TargetURL:       "/assets",
			ActorName:       asset.UploadedByName,
			// Only standalone source-code deliveries send their own email; feature proofs & references
			// accompany request/chat updates so skipping avoids duplicate Resend emails.
			SkipEmail: asset.Category != AssetCategorySourceCode,
		}
		if input.IsStaff {
			EmitNotificationToOrgMembers(ctx, s.db, asset.OrgID, input.UploaderID, notifInput)
		} else {
			EmitNotificationToStaff(ctx, s.db, asset.OrgID, input.UploaderID, false, notifInput)
		}
	}

	return asset, nil
}

func (s *AssetService) GetAsset(ctx context.Context, orgID, id string, isStaff bool) (*Asset, error) {
	var asset Asset
	q := s.db.WithContext(ctx)
	if !isStaff {
		q = q.Scopes(db.TenantScope(orgID))
	}
	if err := q.Where("id = ?", id).First(&asset).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrAssetNotFound
		}
		return nil, err
	}
	return &asset, nil
}

func (s *AssetService) OpenAssetContent(ctx context.Context, orgID, id string, isStaff bool) (*Asset, io.ReadCloser, string, error) {
	asset, err := s.GetAsset(ctx, orgID, id, isStaff)
	if err != nil {
		return nil, nil, "", err
	}
	now := time.Now().UTC()
	if asset.Status == AssetStatusExpired || !now.Before(asset.ExpiresAt) {
		if asset.Status != AssetStatusExpired {
			_ = s.expireSingleAsset(ctx, asset, now)
		}
		return asset, nil, "", ErrAssetExpired
	}

	rc, mimeType, err := s.store.Open(ctx, asset.StorageKey)
	if err != nil {
		if errors.Is(err, storage.ErrFileNotFound) {
			_ = s.expireSingleAsset(ctx, asset, now)
			return asset, nil, "", ErrAssetExpired
		}
		return nil, nil, "", err
	}
	if asset.MimeType != "" {
		mimeType = asset.MimeType
	}
	return asset, rc, mimeType, nil
}

func (s *AssetService) ExpireAssetNow(ctx context.Context, id string) (*Asset, error) {
	asset, err := s.GetAsset(ctx, "", id, true)
	if err != nil {
		return nil, err
	}
	now := time.Now().UTC()
	if err := s.expireSingleAsset(ctx, asset, now); err != nil {
		return nil, err
	}
	return asset, nil
}

func (s *AssetService) expireSingleAsset(ctx context.Context, asset *Asset, now time.Time) error {
	if asset.StorageKey != "" {
		if err := s.store.Delete(ctx, asset.StorageKey); err != nil {
			s.logger.Warn("Failed deleting expired asset from storage", slog.String("asset_id", asset.ID), slog.Any("error", err))
		}
	}
	s.usageCache.Delete("r2_usage")
	asset.Status = AssetStatusExpired
	asset.PurgedAt = &now
	asset.SizeBytes = 0
	return s.db.WithContext(ctx).
		Model(&Asset{}).
		Where("id = ?", asset.ID).
		Updates(map[string]any{
			"status":     AssetStatusExpired,
			"purged_at":  now,
			"size_bytes": 0,
		}).Error
}

func (s *AssetService) ListAssets(ctx context.Context, filter AssetFilter, isStaff bool) ([]Asset, int64, error) {
	q := s.db.WithContext(ctx).Model(&Asset{})
	if !isStaff || filter.OrgID != "" {
		q = q.Scopes(db.TenantScope(filter.OrgID))
	}
	if filter.Category != "" && filter.Category != "all" {
		q = q.Where("category = ?", filter.Category)
	}
	if filter.Status != "" && filter.Status != "all" {
		q = q.Where("status = ?", filter.Status)
	}
	if filter.RequestRef != "" {
		q = q.Where("request_ref = ?", filter.RequestRef)
	}
	if term := strings.TrimSpace(filter.Query); term != "" {
		like := "%" + strings.ToLower(term) + "%"
		q = q.Where(
			"LOWER(original_name) LIKE ? OR LOWER(note) LIKE ? OR LOWER(version_label) LIKE ? OR LOWER(request_title_snapshot) LIKE ? OR LOWER(roadmap_item_title_snapshot) LIKE ?",
			like, like, like, like, like,
		)
	}

	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	limit := filter.Limit
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	var items []Asset
	if err := q.Order("created_at DESC").Offset(filter.Offset).Limit(limit).Find(&items).Error; err != nil {
		return nil, 0, err
	}
	return items, total, nil
}

func (s *AssetService) GetSummary(ctx context.Context, orgID string, isStaff bool) (*AssetStorageSummary, error) {
	baseQ := s.db.WithContext(ctx).Model(&Asset{})
	if !isStaff || orgID != "" {
		baseQ = baseQ.Scopes(db.TenantScope(orgID))
	}

	type catStatRow struct {
		Category          string
		Status            string
		ItemCount         int64
		ActiveBytes       int64
		OriginalSizeBytes int64
	}
	var catRows []catStatRow
	if err := baseQ.Session(&gorm.Session{}).
		Select("category, status, COUNT(*) AS item_count, COALESCE(SUM(size_bytes), 0) AS active_bytes, COALESCE(SUM(original_size_bytes), 0) AS original_size_bytes").
		Group("category, status").
		Scan(&catRows).Error; err != nil {
		return nil, err
	}

	summary := &AssetStorageSummary{
		Policy:           s.policy,
		CountsByCategory: map[string]int64{AssetCategorySourceCode: 0, AssetCategoryFeatureProof: 0, AssetCategoryClientReference: 0},
		BytesByCategory:  map[string]int64{AssetCategorySourceCode: 0, AssetCategoryFeatureProof: 0, AssetCategoryClientReference: 0},
		OrgFolders:       []AssetFolderSummary{},
		ProjectFolders:   []AssetFolderSummary{},
	}

	for _, r := range catRows {
		summary.TotalCount += r.ItemCount
		summary.CountsByCategory[r.Category] += r.ItemCount
		if r.Status == AssetStatusActive {
			summary.ActiveCount += r.ItemCount
			summary.ActiveBytes += r.ActiveBytes
			summary.BytesByCategory[r.Category] += r.ActiveBytes
		} else {
			summary.ExpiredCount += r.ItemCount
			summary.SavedBytes += r.OriginalSizeBytes
		}
	}

	type projAggRow struct {
		OrgID                string
		OrgNameSnapshot      string
		RequestRef           string
		RequestTitleSnapshot string
		ItemCount            int64
		ActiveCount          int64
		TotalBytes           int64
		LatestAt             *time.Time
	}
	var projRows []projAggRow
	if err := baseQ.Session(&gorm.Session{}).
		Select("org_id, MAX(org_name_snapshot) AS org_name_snapshot, request_ref, MAX(request_title_snapshot) AS request_title_snapshot, COUNT(*) AS item_count, SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) AS active_count, COALESCE(SUM(CASE WHEN status = ? THEN size_bytes ELSE 0 END), 0) AS total_bytes, MAX(created_at) AS latest_at", AssetStatusActive, AssetStatusActive).
		Where("request_ref <> ''").
		Group("org_id, request_ref").
		Order("MAX(created_at) DESC").
		Scan(&projRows).Error; err != nil {
		return nil, err
	}

	for _, pr := range projRows {
		title := strings.TrimSpace(pr.RequestTitleSnapshot)
		if title == "" {
			title = pr.RequestRef
		}
		summary.ProjectFolders = append(summary.ProjectFolders, AssetFolderSummary{
			Key:         pr.RequestRef,
			Label:       title,
			OrgID:       pr.OrgID,
			OrgName:     pr.OrgNameSnapshot,
			RequestRef:  pr.RequestRef,
			ItemCount:   pr.ItemCount,
			ActiveCount: pr.ActiveCount,
			TotalBytes:  pr.TotalBytes,
			LatestAt:    pr.LatestAt,
		})
	}

	// For staff, build complete per-org folder stats across real organizations (membership/invite)
	// plus any organization with uploaded assets, regardless of single-org filter on category counts.
	if isStaff {
		orgMap := make(map[string]*AssetFolderSummary)

		type orgAssetAgg struct {
			OrgID           string
			OrgNameSnapshot string
			ItemCount       int64
			ActiveCount     int64
			TotalBytes      int64
			LatestAt        *time.Time
		}
		var aggRows []orgAssetAgg
		if err := s.db.WithContext(ctx).
			Model(&Asset{}).
			Select("org_id, MAX(org_name_snapshot) AS org_name_snapshot, COUNT(*) AS item_count, SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_count, SUM(size_bytes) AS total_bytes, MAX(created_at) AS latest_at").
			Group("org_id").
			Scan(&aggRows).Error; err == nil {
			for _, agg := range aggRows {
				if agg.OrgID == "" {
					continue
				}
				label := strings.TrimSpace(agg.OrgNameSnapshot)
				if label == "" {
					label = agg.OrgID
				}
				t := agg.LatestAt
				orgMap[agg.OrgID] = &AssetFolderSummary{
					Key:         agg.OrgID,
					Label:       label,
					OrgID:       agg.OrgID,
					OrgName:     label,
					OrgStatus:   OrgStatusActive,
					ItemCount:   agg.ItemCount,
					ActiveCount: agg.ActiveCount,
					TotalBytes:  agg.TotalBytes,
					LatestAt:    t,
				}
			}
		}

		type realOrgRow struct {
			ID     string
			Name   string
			Slug   string
			Status string
		}
		var realOrgs []realOrgRow
		if err := s.db.WithContext(ctx).
			Table("core_orgs").
			Select("id, name, slug, status").
			Where("deleted_at IS NULL").
			Where("EXISTS (SELECT 1 FROM core_memberships m WHERE m.org_id = core_orgs.id) OR EXISTS (SELECT 1 FROM core_invites inv WHERE inv.org_id = core_orgs.id)").
			Order("name ASC").
			Find(&realOrgs).Error; err == nil {
			for _, o := range realOrgs {
				if existing, ok := orgMap[o.ID]; ok {
					existing.Label = o.Name
					existing.OrgName = o.Name
					existing.OrgSlug = o.Slug
					existing.OrgStatus = o.Status
				} else {
					orgMap[o.ID] = &AssetFolderSummary{
						Key:       o.ID,
						Label:     o.Name,
						OrgID:     o.ID,
						OrgName:   o.Name,
						OrgSlug:   o.Slug,
						OrgStatus: o.Status,
					}
				}
			}
		}

		for _, v := range orgMap {
			summary.OrgFolders = append(summary.OrgFolders, *v)
		}
		sort.Slice(summary.OrgFolders, func(i, j int) bool {
			li, lj := summary.OrgFolders[i].LatestAt, summary.OrgFolders[j].LatestAt
			if li != nil && lj != nil && !li.Equal(*lj) {
				return li.After(*lj)
			}
			if (li != nil) != (lj != nil) {
				return li != nil
			}
			return strings.ToLower(summary.OrgFolders[i].Label) < strings.ToLower(summary.OrgFolders[j].Label)
		})

		if provider, ok := s.store.(storage.BucketUsageProvider); ok {
			usage, uErr := s.usageCache.GetOrLoad(ctx, "r2_usage", func(loadCtx context.Context) (storage.BucketUsage, error) {
				usageCtx, cancel := context.WithTimeout(loadCtx, 3*time.Second)
				defer cancel()
				return provider.BucketUsage(usageCtx)
			})
			if uErr == nil {
				summary.CloudStorage = &usage
			} else {
				s.logger.Warn("Cloudflare R2 BucketUsage lookup skipped", slog.Any("error", uErr))
			}
		}
	}

	return summary, nil
}

// RunRetentionSweep executes Stage 1 (binary storage purge) and Stage 2 (permanent DB row purge).
func (s *AssetService) RunRetentionSweep(ctx context.Context, now time.Time) (expiredCount int, dbPurgedCount int, err error) {
	var dueForStoragePurge []Asset
	if err := s.db.WithContext(ctx).
		Where("status = ? AND expires_at <= ?", AssetStatusActive, now.UTC()).
		Limit(200).
		Find(&dueForStoragePurge).Error; err != nil {
		return 0, 0, err
	}

	for i := range dueForStoragePurge {
		if err := s.expireSingleAsset(ctx, &dueForStoragePurge[i], now.UTC()); err == nil {
			expiredCount++
		}
	}

	res := s.db.WithContext(ctx).
		Where("db_purge_at <= ?", now.UTC()).
		Delete(&Asset{})
	if res.Error != nil {
		return expiredCount, 0, res.Error
	}
	if expiredCount > 0 {
		s.usageCache.Delete("r2_usage")
	}
	return expiredCount, int(res.RowsAffected), nil
}

// AssetStatusSnapshot holds the live retention state of a core_assets row.
type AssetStatusSnapshot struct {
	ID        string
	Status    string
	ExpiresAt time.Time
	PurgedAt  *time.Time
	DBPurgeAt time.Time
}

// LookupAssetStatuses fetches live status metadata for a batch of asset IDs.
// When orgID is non-empty, results are tenant-scoped to that organization.
func LookupAssetStatuses(
	ctx context.Context,
	database *gorm.DB,
	orgID string,
	assetIDs []string,
) (map[string]AssetStatusSnapshot, error) {
	result := make(map[string]AssetStatusSnapshot)
	if database == nil || len(assetIDs) == 0 {
		return result, nil
	}

	uniqueIDs := make([]string, 0, len(assetIDs))
	seen := make(map[string]struct{}, len(assetIDs))
	for _, id := range assetIDs {
		trimmed := strings.TrimSpace(id)
		if trimmed == "" {
			continue
		}
		if _, ok := seen[trimmed]; ok {
			continue
		}
		seen[trimmed] = struct{}{}
		uniqueIDs = append(uniqueIDs, trimmed)
	}
	if len(uniqueIDs) == 0 {
		return result, nil
	}

	q := database.WithContext(ctx).Model(&Asset{}).
		Select("id, status, expires_at, purged_at, db_purge_at").
		Where("id IN ?", uniqueIDs)
	if strings.TrimSpace(orgID) != "" {
		q = q.Scopes(db.TenantScope(orgID))
	}

	var rows []AssetStatusSnapshot
	if err := q.Find(&rows).Error; err != nil {
		return nil, err
	}
	for _, r := range rows {
		result[r.ID] = r
	}
	return result, nil
}

// RelinkAssetsToRequest attaches consultation-uploaded assets to the resulting project inside a transaction.
func RelinkAssetsToRequest(
	ctx context.Context,
	tx *gorm.DB,
	orgID string,
	assetIDs []string,
	consultationID string,
	requestID string,
	requestTitleSnapshot string,
) error {
	if tx == nil || requestID == "" || (len(assetIDs) == 0 && consultationID == "") {
		return nil
	}
	q := tx.WithContext(ctx).Model(&Asset{}).Scopes(db.TenantScope(orgID))
	switch {
	case len(assetIDs) > 0 && consultationID != "":
		q = q.Where("id IN ? OR request_ref = ?", assetIDs, consultationID)
	case len(assetIDs) > 0:
		q = q.Where("id IN ?", assetIDs)
	default:
		q = q.Where("request_ref = ?", consultationID)
	}
	return q.Updates(map[string]any{
		"request_ref":            requestID,
		"request_title_snapshot": requestTitleSnapshot,
	}).Error
}

// StartSweeper launches a background goroutine that periodically purges expired binaries and DB metadata.
func (s *AssetService) StartSweeper(ctx context.Context, interval time.Duration) {
	if interval <= 0 {
		interval = time.Hour
	}
	go func() {
		if exp, purged, err := s.RunRetentionSweep(ctx, time.Now().UTC()); err != nil {
			s.logger.Warn("Initial asset retention sweep failed", slog.Any("error", err))
		} else if exp > 0 || purged > 0 {
			s.logger.Info("Asset retention sweep completed", slog.Int("expired_binaries", exp), slog.Int("purged_db_rows", purged))
		}

		ticker := time.NewTicker(interval)
		defer ticker.Stop()

		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				if exp, purged, err := s.RunRetentionSweep(ctx, time.Now().UTC()); err != nil {
					s.logger.Warn("Scheduled asset retention sweep failed", slog.Any("error", err))
				} else if exp > 0 || purged > 0 {
					s.logger.Info("Scheduled asset retention sweep completed", slog.Int("expired_binaries", exp), slog.Int("purged_db_rows", purged))
				}
			}
		}
	}()
}

// AssetHandler exposes HTTP handlers for client and staff asset endpoints.
type AssetHandler struct {
	svc *AssetService
}

// NewAssetHandler creates a new AssetHandler.
func NewAssetHandler(svc *AssetService) *AssetHandler {
	return &AssetHandler{svc: svc}
}

func (h *AssetHandler) handleUploadError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, storage.ErrFileTooLarge):
		httpx.BadRequest(c, "FILE_TOO_LARGE", "Ukuran file melebihi batas maksimum yang diizinkan.", "File size exceeds maximum limit.", nil)
	case errors.Is(err, storage.ErrInvalidFileType), errors.Is(err, storage.ErrImageDimensionsHigh):
		httpx.BadRequest(c, "INVALID_FILE_TYPE", "Format file atau dimensi media tidak aman/didukung. Gunakan PNG, JPG, WebP, PDF, ZIP, atau TAR.GZ.", "Unsupported or unsafe file format.", nil)
	case errors.Is(err, storage.ErrUnsafeArchive):
		httpx.BadRequest(c, "UNSAFE_ARCHIVE", "Arsip source code ditolak pemeriksaan keamanan (path traversal atau file berbahaya terdeteksi).", "Archive failed security check.", nil)
	case errors.Is(err, ErrInvalidAssetCategory):
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Kategori asset tidak valid.", "Invalid asset category.", nil)
	case errors.Is(err, ErrAssetForbidden):
		httpx.Error(c, http.StatusForbidden, httpx.ErrCodeForbidden, "Anda tidak memiliki izin mengunggah kategori asset ini.", "Forbidden asset category.", nil)
	default:
		httpx.InternalServerError(c, "Gagal mengunggah asset.", "Failed to upload asset.")
	}
}

func writeBrowserAssetErrorHTML(c *gin.Context, status int, code, title, description string) {
	safeCode := html.EscapeString(code)
	safeTitle := html.EscapeString(title)
	safeDescription := html.EscapeString(description)
	body := fmt.Sprintf(`<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>%s - GiLabs Portal</title>
  <style>
    :root{--bg:#f8fafc;--card:#ffffff;--border:#e2e8f0;--text:#0f172a;--muted:#64748b;--badge:#f1f5f9;--btn:#171717;--btn-text:#ffffff}
    @media (prefers-color-scheme:dark){:root{--bg:#09090b;--card:#111114;--border:#27272a;--text:#fafafa;--muted:#a1a1aa;--badge:#18181b;--btn:#fafafa;--btn-text:#09090b}}
    *{box-sizing:border-box}
    body{margin:0;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px;background:var(--bg);color:var(--text);font-family:ui-sans-serif,system-ui,-apple-system,sans-serif}
    .card{max-width:420px;width:100%%;border:1px solid var(--border);background:var(--card);border-radius:16px;padding:32px 24px;text-align:center}
    .badge{display:inline-block;padding:2px 10px;border-radius:999px;background:var(--badge);color:var(--muted);font-size:12px;font-family:ui-monospace,monospace}
    h1{margin:12px 0 6px;font-size:18px;font-weight:600}
    p{margin:0 0 20px;font-size:13px;line-height:1.55;color:var(--muted)}
    a{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:0 16px;border-radius:8px;background:var(--btn);color:var(--btn-text);text-decoration:none;font-size:13px;font-weight:600}
  </style>
</head>
<body>
  <main class="card">
    <span class="badge">%s</span>
    <h1>%s</h1>
    <p>%s</p>
    <a href="/dashboard">Kembali ke Dashboard</a>
  </main>
</body>
</html>`, safeTitle, safeCode, safeTitle, safeDescription)
	c.Header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
	c.Data(status, "text/html; charset=utf-8", []byte(body))
}

func (h *AssetHandler) streamAsset(c *gin.Context, orgID, assetID string, isStaff bool) {
	wantsHTML := strings.Contains(c.GetHeader("Accept"), "text/html")
	asset, rc, mimeType, err := h.svc.OpenAssetContent(c.Request.Context(), orgID, assetID, isStaff)
	if err != nil {
		if errors.Is(err, ErrAssetNotFound) {
			if wantsHTML {
				writeBrowserAssetErrorHTML(
					c,
					http.StatusNotFound,
					"404 · NOT_FOUND",
					"Asset tidak ditemukan",
					"Berkas yang Anda buka tidak tersedia, sudah dihapus, atau tidak dapat diakses dari akun ini.",
				)
				return
			}
			httpx.NotFound(c, httpx.ErrCodeNotFound, "Asset tidak ditemukan.", "Asset not found.")
			return
		}
		if errors.Is(err, ErrAssetExpired) {
			if wantsHTML {
				writeBrowserAssetErrorHTML(
					c,
					http.StatusGone,
					"410 · ASSET_EXPIRED",
					"Berkas sudah kedaluwarsa",
					"File media atau dokumen ini telah dihapus otomatis sesuai masa retensi penyimpanan.",
				)
				return
			}
			httpx.Error(c, http.StatusGone, "ASSET_EXPIRED",
				"File media/source code ini sudah dihapus otomatis untuk menghemat ruang penyimpanan.",
				"This asset has expired and was automatically purged from storage.",
				map[string]string{
					"expires_at":  asset.ExpiresAt.Format(time.RFC3339),
					"db_purge_at": asset.DBPurgeAt.Format(time.RFC3339),
				},
			)
			return
		}
		httpx.InternalServerError(c, "Gagal membaca file asset.", "Failed to stream asset.")
		return
	}
	defer rc.Close()

	disp := "inline"
	if asset.Category == AssetCategorySourceCode || c.Query("download") == "1" {
		disp = fmt.Sprintf(`attachment; filename="%s"`, filepath.Base(asset.OriginalName))
	}
	c.Header("Content-Type", mimeType)
	c.Header("Content-Disposition", disp)
	c.Header("X-Content-Type-Options", "nosniff")
	c.Header("Content-Security-Policy", "sandbox")
	c.Header("Cache-Control", "private, max-age=3600")
	c.Status(http.StatusOK)
	_, _ = io.Copy(c.Writer, rc)
}

func (h *AssetHandler) ClientList(c *gin.Context) {
	orgID := c.GetString(ContextKeyOrgID)
	p := httpx.ParsePagination(c)

	items, total, err := h.svc.ListAssets(c.Request.Context(), AssetFilter{
		OrgID:      orgID,
		Category:   c.Query("category"),
		Status:     c.Query("status"),
		RequestRef: c.Query("request_ref"),
		Query:      c.Query("q"),
		Offset:     p.Offset(),
		Limit:      p.PerPage,
	}, false)
	if err != nil {
		httpx.InternalServerError(c, "Gagal memuat daftar asset.", "Failed to list assets.")
		return
	}
	if items == nil {
		items = []Asset{}
	}
	httpx.Ok(c, items, &httpx.Meta{Page: p.Page, PerPage: p.PerPage, Total: total})
}

func (h *AssetHandler) ClientSummary(c *gin.Context) {
	orgID := c.GetString(ContextKeyOrgID)
	summary, err := h.svc.GetSummary(c.Request.Context(), orgID, false)
	if err != nil {
		httpx.InternalServerError(c, "Gagal memuat ringkasan penyimpanan.", "Failed to fetch storage summary.")
		return
	}
	httpx.Ok(c, summary, nil)
}

func (h *AssetHandler) ClientUpload(c *gin.Context) {
	orgID := c.GetString(ContextKeyOrgID)
	userID := c.GetString(ContextKeyUserID)
	userName := "Klien"
	if uVal, ok := c.Get(ContextKeyUser); ok && uVal != nil {
		if u, ok := uVal.(*User); ok && u.Name != "" {
			userName = u.Name
		}
	}

	fileHeader, err := c.FormFile("file")
	if err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Berkas wajib dipilih.", "File is required.", nil)
		return
	}
	f, err := fileHeader.Open()
	if err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Berkas tidak dapat dibaca.", "Unable to open uploaded file.", nil)
		return
	}
	defer f.Close()

	category := strings.TrimSpace(c.PostForm("category"))
	if category == "" {
		category = AssetCategoryClientReference
	}

	asset, err := h.svc.UploadAsset(c.Request.Context(), UploadAssetInput{
		OrgID:                orgID,
		RequestRef:           c.PostForm("request_ref"),
		RequestTitleSnapshot: c.PostForm("request_title_snapshot"),
		Category:             category,
		Note:                 c.PostForm("note"),
		OriginalName:         fileHeader.Filename,
		OriginalSizeBytes:    fileHeader.Size,
		Reader:               f,
		UploaderID:           userID,
		UploaderName:         userName,
		UploaderRole:         "client",
		IsStaff:              false,
		SkipNotification:     strings.EqualFold(strings.TrimSpace(c.PostForm("skip_notification")), "true"),
	})
	if err != nil {
		h.handleUploadError(c, err)
		return
	}
	DefaultEventHub().PublishOrgAndStaff(asset.OrgID, "asset.updated", map[string]any{
		"asset_id":    asset.ID,
		"org_id":      asset.OrgID,
		"category":    asset.Category,
		"request_ref": asset.RequestRef,
	})
	httpx.Created(c, asset)
}

func (h *AssetHandler) ClientContent(c *gin.Context) {
	orgID := c.GetString(ContextKeyOrgID)
	h.streamAsset(c, orgID, c.Param("id"), false)
}

func (h *AssetHandler) StaffList(c *gin.Context) {
	p := httpx.ParsePagination(c)
	items, total, err := h.svc.ListAssets(c.Request.Context(), AssetFilter{
		OrgID:      c.Query("org_id"),
		Category:   c.Query("category"),
		Status:     c.Query("status"),
		RequestRef: c.Query("request_ref"),
		Query:      c.Query("q"),
		Offset:     p.Offset(),
		Limit:      p.PerPage,
	}, true)
	if err != nil {
		httpx.InternalServerError(c, "Gagal memuat master asset.", "Failed to list staff assets.")
		return
	}
	if items == nil {
		items = []Asset{}
	}
	httpx.Ok(c, items, &httpx.Meta{Page: p.Page, PerPage: p.PerPage, Total: total})
}

func (h *AssetHandler) StaffSummary(c *gin.Context) {
	summary, err := h.svc.GetSummary(c.Request.Context(), c.Query("org_id"), true)
	if err != nil {
		httpx.InternalServerError(c, "Gagal memuat ringkasan master penyimpanan.", "Failed to fetch staff storage summary.")
		return
	}
	httpx.Ok(c, summary, nil)
}

func (h *AssetHandler) StaffUpload(c *gin.Context) {
	orgID := strings.TrimSpace(c.PostForm("org_id"))
	if orgID == "" {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Organisasi klien wajib dipilih.", "org_id is required.", map[string]string{"org_id": "Organisasi wajib dipilih"})
		return
	}
	userID := c.GetString(ContextKeyUserID)
	userName := "Tim GiLabs"
	if uVal, ok := c.Get(ContextKeyUser); ok && uVal != nil {
		if u, ok := uVal.(*User); ok && u.Name != "" {
			userName = u.Name
		}
	}

	fileHeader, err := c.FormFile("file")
	if err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Berkas wajib dipilih.", "File is required.", nil)
		return
	}
	f, err := fileHeader.Open()
	if err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Berkas tidak dapat dibaca.", "Unable to open uploaded file.", nil)
		return
	}
	defer f.Close()

	category := strings.TrimSpace(c.PostForm("category"))
	if category == "" {
		category = AssetCategorySourceCode
	}

	asset, err := h.svc.UploadAsset(c.Request.Context(), UploadAssetInput{
		OrgID:                    orgID,
		RequestRef:               c.PostForm("request_ref"),
		RequestTitleSnapshot:     c.PostForm("request_title_snapshot"),
		RoadmapItemRef:           c.PostForm("roadmap_item_ref"),
		RoadmapItemTitleSnapshot: c.PostForm("roadmap_item_title_snapshot"),
		Category:                 category,
		VersionLabel:             c.PostForm("version_label"),
		Note:                     c.PostForm("note"),
		OriginalName:             fileHeader.Filename,
		OriginalSizeBytes:        fileHeader.Size,
		Reader:                   f,
		UploaderID:               userID,
		UploaderName:             userName,
		UploaderRole:             "staff",
		IsStaff:                  true,
	})
	if err != nil {
		h.handleUploadError(c, err)
		return
	}
	DefaultEventHub().PublishOrgAndStaff(asset.OrgID, "asset.updated", map[string]any{
		"asset_id":    asset.ID,
		"org_id":      asset.OrgID,
		"category":    asset.Category,
		"request_ref": asset.RequestRef,
	})
	httpx.Created(c, asset)
}

func (h *AssetHandler) StaffContent(c *gin.Context) {
	h.streamAsset(c, "", c.Param("id"), true)
}

func (h *AssetHandler) StaffExpire(c *gin.Context) {
	asset, err := h.svc.ExpireAssetNow(c.Request.Context(), c.Param("id"))
	if err != nil {
		if errors.Is(err, ErrAssetNotFound) {
			httpx.NotFound(c, httpx.ErrCodeNotFound, "Asset tidak ditemukan.", "Asset not found.")
			return
		}
		httpx.InternalServerError(c, "Gagal menghapus file asset dari storage.", "Failed to purge asset binary.")
		return
	}
	DefaultEventHub().PublishOrgAndStaff(asset.OrgID, "asset.updated", map[string]any{
		"asset_id":    asset.ID,
		"org_id":      asset.OrgID,
		"category":    asset.Category,
		"request_ref": asset.RequestRef,
	})
	httpx.Ok(c, asset, nil)
}

// RegisterAssetRoutes registers client & staff asset routes onto /api/v1.
func RegisterAssetRoutes(rg *gin.RouterGroup, authSvc *Service, assetSvc *AssetService) {
	if assetSvc == nil {
		return
	}
	h := NewAssetHandler(assetSvc)
	authMW := RequireAuth(authSvc)
	staffMW := RequireStaff()
	orgMW := RequireOrg()

	assetsGroup := rg.Group("/assets", authMW, orgMW)
	{
		assetsGroup.GET("", h.ClientList)
		assetsGroup.GET("/summary", h.ClientSummary)
		assetsGroup.POST("", h.ClientUpload)
		assetsGroup.GET("/:id/content", h.ClientContent)
	}

	staffAssets := rg.Group("/staff/assets", authMW, staffMW, RequirePermission(PermBacklogRead))
	{
		staffAssets.GET("", h.StaffList)
		staffAssets.GET("/summary", h.StaffSummary)
		staffAssets.POST("", h.StaffUpload)
		staffAssets.GET("/:id/content", h.StaffContent)
		staffAssets.DELETE("/:id", h.StaffExpire)
	}

	_ = strconv.Itoa
}
