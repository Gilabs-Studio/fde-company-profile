package migrator

import (
	"database/sql"
	"embed"
	"fmt"

	"github.com/pressly/goose/v3"
	"gilabs.id/portal/api/internal/platform/module"
)

// RunAll executes embedded goose migrations for all provided modules in order.
// Each module has its own independent version table: goose_<module_id>.
func RunAll(sqlDB *sql.DB, allModules []module.Module) error {
	if err := goose.SetDialect("postgres"); err != nil {
		return fmt.Errorf("setting goose dialect: %w", err)
	}

	for _, m := range allModules {
		if err := RunModule(sqlDB, m); err != nil {
			return fmt.Errorf("migrating module '%s': %w", m.ID(), err)
		}
	}

	return nil
}

// RunModule executes migrations for a single module using its embedded FS.
func RunModule(sqlDB *sql.DB, m module.Module) error {
	fs, dir := m.Migrations()
	return RunCustomFS(sqlDB, m.ID(), fs, dir)
}

// RunCustomFS executes embedded migrations for a specific module ID and filesystem.
func RunCustomFS(sqlDB *sql.DB, moduleID string, fs embed.FS, dir string) error {
	if err := goose.SetDialect("postgres"); err != nil {
		return fmt.Errorf("setting goose dialect: %w", err)
	}

	tableName := fmt.Sprintf("goose_%s", moduleID)
	goose.SetTableName(tableName)
	goose.SetBaseFS(fs)

	if err := goose.Up(sqlDB, dir); err != nil {
		return fmt.Errorf("running goose up for table %s: %w", tableName, err)
	}

	return nil
}
