package migrator

import (
	"database/sql"
	"embed"
	"fmt"
	"strings"

	"github.com/pressly/goose/v3"
	"gilabs.id/portal/api/internal/platform/module"
)

// ResetAllTables drops all tables inside the public schema so migrations and seeds start fresh.
func ResetAllTables(sqlDB *sql.DB) error {
	return ResetAllTablesInSchema(sqlDB, "public")
}

// ResetAllTablesInSchema drops all tables inside the given PostgreSQL schema.
func ResetAllTablesInSchema(sqlDB *sql.DB, schema string) error {
	rows, err := sqlDB.Query(`SELECT tablename FROM pg_tables WHERE schemaname = $1`, schema)
	if err != nil {
		return fmt.Errorf("listing tables in schema %s: %w", schema, err)
	}
	defer rows.Close()

	var tables []string
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			return fmt.Errorf("scanning table name: %w", err)
		}
		tables = append(tables, name)
	}
	if err := rows.Err(); err != nil {
		return fmt.Errorf("iterating tables in schema %s: %w", schema, err)
	}

	quotedSchema := strings.ReplaceAll(schema, `"`, `""`)
	for _, table := range tables {
		quoted := strings.ReplaceAll(table, `"`, `""`)
		stmt := fmt.Sprintf(`DROP TABLE IF EXISTS "%s"."%s" CASCADE`, quotedSchema, quoted)
		if _, err := sqlDB.Exec(stmt); err != nil {
			return fmt.Errorf("dropping table %s.%s: %w", schema, table, err)
		}
	}
	return nil
}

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
