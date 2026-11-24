package core

import (
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// AuditRecorder provides methods to record audit log entries.
type AuditRecorder struct {
	db *gorm.DB
	l  *slog.Logger
}

// NewAuditRecorder creates a new AuditRecorder.
func NewAuditRecorder(db *gorm.DB, l *slog.Logger) *AuditRecorder {
	return &AuditRecorder{db: db, l: l}
}

// Log records an audit log entry into core_audit_logs.
func (a *AuditRecorder) Log(
	ctx context.Context,
	tx *gorm.DB,
	orgID *string,
	userID *string,
	action string,
	targetType string,
	targetID string,
	details any,
	ipAddress string,
	userAgent string,
) error {
	var detailsJSON []byte
	if details != nil {
		var err error
		detailsJSON, err = json.Marshal(details)
		if err != nil {
			detailsJSON = []byte("{}")
		}
	} else {
		detailsJSON = []byte("{}")
	}

	id, err := uuid.NewV7()
	if err != nil {
		return fmt.Errorf("generating uuidv7 for audit log: %w", err)
	}

	logEntry := AuditLog{
		ID:         id.String(),
		OrgID:      orgID,
		UserID:     userID,
		Action:     action,
		TargetType: targetType,
		TargetID:   targetID,
		Details:    string(detailsJSON),
		IPAddress:  ipAddress,
		UserAgent:  userAgent,
		CreatedAt:  time.Now().UTC(),
	}

	targetDB := a.db
	if tx != nil {
		targetDB = tx
	}

	if err := targetDB.WithContext(ctx).Create(&logEntry).Error; err != nil {
		if a.l != nil {
			a.l.Error("Failed to write audit log", slog.String("action", action), slog.Any("error", err))
		}
		return err
	}

	return nil
}
