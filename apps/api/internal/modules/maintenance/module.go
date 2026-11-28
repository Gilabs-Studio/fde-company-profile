package maintenance

import (
	"embed"
)

//go:embed migrations/*.sql
var migrationFS embed.FS

// Module implements platform/module.Module for application maintenance and engineer VPS management.
type Module struct{}

// New creates and returns a new maintenance module instance.
func New() *Module {
	return &Module{}
}

// ID returns the unique identifier of the module.
func (m *Module) ID() string {
	return "maintenance"
}

// Migrations returns the embedded filesystem and directory path for migrations.
func (m *Module) Migrations() (embed.FS, string) {
	return migrationFS, "migrations"
}
