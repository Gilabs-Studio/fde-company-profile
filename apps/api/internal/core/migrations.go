package core

import (
	"database/sql"
	"embed"

	"gilabs.id/portal/api/internal/platform/migrator"
)

//go:embed migrations/*.sql
var migrationsFS embed.FS

// Migrate executes pending goose migrations for the core system using table goose_core.
func Migrate(sqlDB *sql.DB) error {
	return migrator.RunCustomFS(sqlDB, "core", migrationsFS, "migrations")
}
