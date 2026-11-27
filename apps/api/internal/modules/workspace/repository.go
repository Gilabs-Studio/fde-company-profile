package workspace

import (
	"context"
	"sort"
	"time"

	"gilabs.id/portal/api/internal/platform/db"
	"gorm.io/gorm"
)

// Repository defines persistence operations for the workspace module.
type Repository interface {
	DB() *gorm.DB
	CreateMessage(ctx context.Context, msg *Message) error
	ListMessages(ctx context.Context, orgID, channel string, limit int) ([]Message, error)
	ListMessagesPage(ctx context.Context, orgID, channel string, limit int, beforeID string) ([]Message, bool, error)
	ListMessagesAfter(ctx context.Context, orgID, channel string, limit int, afterID string) ([]Message, error)
	PruneChannelMessages(ctx context.Context, orgID, channel string) error
	ListThreads(ctx context.Context, orgID string) ([]ThreadSummary, error)
	ListActiveOrgs(ctx context.Context) ([]OrgWorkspaceSummary, error)
}

type repository struct {
	db *gorm.DB
}

// NewRepository creates a new workspace repository.
func NewRepository(gdb *gorm.DB) Repository {
	return &repository{db: gdb}
}

func (r *repository) DB() *gorm.DB {
	return r.db
}

func (r *repository) CreateMessage(ctx context.Context, msg *Message) error {
	return r.db.WithContext(ctx).Create(msg).Error
}

func normalizeMessageLimit(limit int) int {
	if limit <= 0 {
		return DefaultMessageLimit
	}
	if limit > 200 {
		return 200
	}
	return limit
}

func messageRetentionCutoff() time.Time {
	return time.Now().UTC().AddDate(0, 0, -ChatRetentionDays)
}

func (r *repository) ListMessages(ctx context.Context, orgID, channel string, limit int) ([]Message, error) {
	msgs, _, err := r.ListMessagesPage(ctx, orgID, channel, limit, "")
	return msgs, err
}

func (r *repository) ListMessagesPage(ctx context.Context, orgID, channel string, limit int, beforeID string) ([]Message, bool, error) {
	limit = normalizeMessageLimit(limit)
	cutoff := messageRetentionCutoff()

	q := r.db.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Where("channel = ? AND created_at >= ?", NormalizeChannel(channel), cutoff)
	if beforeID != "" {
		q = q.Where("id < ?", beforeID)
	}

	var desc []Message
	if err := q.Order("id DESC").Limit(limit + 1).Find(&desc).Error; err != nil {
		return nil, false, err
	}

	hasMore := len(desc) > limit
	if hasMore {
		desc = desc[:limit]
	}

	// Reverse so messages are returned chronologically (oldest -> newest)
	for i, j := 0, len(desc)-1; i < j; i, j = i+1, j-1 {
		desc[i], desc[j] = desc[j], desc[i]
	}
	return desc, hasMore, nil
}

func (r *repository) ListMessagesAfter(ctx context.Context, orgID, channel string, limit int, afterID string) ([]Message, error) {
	if afterID == "" {
		return r.ListMessages(ctx, orgID, channel, limit)
	}
	limit = normalizeMessageLimit(limit)
	cutoff := messageRetentionCutoff()

	var asc []Message
	err := r.db.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Where("channel = ? AND created_at >= ? AND id > ?", NormalizeChannel(channel), cutoff, afterID).
		Order("id ASC").
		Limit(limit).
		Find(&asc).Error
	if err != nil {
		return nil, err
	}
	return asc, nil
}

func (r *repository) PruneChannelMessages(ctx context.Context, orgID, channel string) error {
	cutoff := messageRetentionCutoff()
	normCh := NormalizeChannel(channel)

	if err := r.db.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Where("channel = ? AND created_at < ?", normCh, cutoff).
		Delete(&Message{}).Error; err != nil {
		return err
	}

	var extraIDs []string
	if err := r.db.WithContext(ctx).
		Model(&Message{}).
		Scopes(db.TenantScope(orgID)).
		Where("channel = ?", normCh).
		Order("id DESC").
		Offset(MaxMessagesPerChannel).
		Limit(1000).
		Pluck("id", &extraIDs).Error; err != nil {
		return err
	}
	if len(extraIDs) > 0 {
		return r.db.WithContext(ctx).
			Scopes(db.TenantScope(orgID)).
			Where("channel = ? AND id IN ?", normCh, extraIDs).
			Delete(&Message{}).Error
	}
	return nil
}

func (r *repository) ListThreads(ctx context.Context, orgID string) ([]ThreadSummary, error) {
	var messages []Message
	err := r.db.WithContext(ctx).
		Scopes(db.TenantScope(orgID)).
		Order("created_at DESC").
		Limit(500).
		Find(&messages).Error
	if err != nil {
		return nil, err
	}

	byChannel := make(map[string]*ThreadSummary)
	order := make([]string, 0)
	for _, msg := range messages {
		entry, exists := byChannel[msg.Channel]
		if !exists {
			entry = &ThreadSummary{
				Channel:              msg.Channel,
				RequestRef:           msg.RequestRef,
				RequestTitleSnapshot: msg.RequestTitleSnapshot,
				LastMessage:          msg.Body,
				LastSenderName:       msg.SenderName,
				LastMessageAt:        msg.CreatedAt,
				MessageCount:         1,
			}
			byChannel[msg.Channel] = entry
			order = append(order, msg.Channel)
		} else {
			entry.MessageCount++
			if entry.RequestTitleSnapshot == "" && msg.RequestTitleSnapshot != "" {
				entry.RequestTitleSnapshot = msg.RequestTitleSnapshot
			}
			if entry.RequestRef == "" && msg.RequestRef != "" {
				entry.RequestRef = msg.RequestRef
			}
		}
	}

	summaries := make([]ThreadSummary, 0, len(order))
	for _, ch := range order {
		summaries = append(summaries, *byChannel[ch])
	}
	return summaries, nil
}

func (r *repository) ListActiveOrgs(ctx context.Context) ([]OrgWorkspaceSummary, error) {
	type msgStatsRow struct {
		OrgID         string
		MessageCount  int
		LastMessageAt *time.Time
	}
	var stats []msgStatsRow
	if err := r.db.WithContext(ctx).
		Model(&Message{}).
		Select("org_id, COUNT(*) as message_count, MAX(created_at) as last_message_at").
		Group("org_id").
		Order("MAX(created_at) DESC").
		Limit(50).
		Scan(&stats).Error; err != nil {
		return nil, err
	}

	statsMap := make(map[string]msgStatsRow, len(stats))
	activeMsgOrgIDs := make([]string, 0, len(stats))
	for _, s := range stats {
		statsMap[s.OrgID] = s
		activeMsgOrgIDs = append(activeMsgOrgIDs, s.OrgID)
	}

	type orgRow struct {
		ID              string
		Name            string
		Slug            string
		ActiveSlotLimit int
		CreatedAt       time.Time
	}
	var recentOrgs []orgRow
	if err := r.db.WithContext(ctx).
		Table("core_orgs").
		Select("id, name, slug, active_slot_limit, created_at").
		Where("status = ?", "active").
		Order("created_at DESC").
		Limit(50).
		Scan(&recentOrgs).Error; err != nil {
		return nil, err
	}

	seen := make(map[string]bool, len(recentOrgs))
	combined := make([]orgRow, 0, len(recentOrgs)+len(activeMsgOrgIDs))
	for _, o := range recentOrgs {
		seen[o.ID] = true
		combined = append(combined, o)
	}

	missingIDs := make([]string, 0)
	for _, id := range activeMsgOrgIDs {
		if !seen[id] {
			missingIDs = append(missingIDs, id)
		}
	}
	if len(missingIDs) > 0 {
		var extraOrgs []orgRow
		if err := r.db.WithContext(ctx).
			Table("core_orgs").
			Select("id, name, slug, active_slot_limit, created_at").
			Where("status = ? AND id IN ?", "active", missingIDs).
			Scan(&extraOrgs).Error; err != nil {
			return nil, err
		}
		combined = append(combined, extraOrgs...)
	}

	type sortableOrg struct {
		summary   OrgWorkspaceSummary
		createdAt time.Time
	}
	sortable := make([]sortableOrg, 0, len(combined))
	for _, o := range combined {
		st := statsMap[o.ID]
		sortable = append(sortable, sortableOrg{
			summary: OrgWorkspaceSummary{
				OrgID:           o.ID,
				Name:            o.Name,
				Slug:            o.Slug,
				ActiveSlotLimit: o.ActiveSlotLimit,
				MessageCount:    st.MessageCount,
				LastMessageAt:   st.LastMessageAt,
			},
			createdAt: o.CreatedAt,
		})
	}

	sort.Slice(sortable, func(i, j int) bool {
		ti := sortable[i].summary.LastMessageAt
		tj := sortable[j].summary.LastMessageAt
		if ti != nil && tj != nil {
			return ti.After(*tj)
		}
		if ti != nil {
			return true
		}
		if tj != nil {
			return false
		}
		return sortable[i].createdAt.After(sortable[j].createdAt)
	})

	if len(sortable) > 50 {
		sortable = sortable[:50]
	}

	result := make([]OrgWorkspaceSummary, len(sortable))
	for i, item := range sortable {
		result[i] = item.summary
	}
	return result, nil
}
