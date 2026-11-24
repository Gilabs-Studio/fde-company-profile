package delivery

import (
	"embed"
)

//go:embed migrations/*.sql
var migrationFS embed.FS

// Module implements the modules.Module interface for delivery domain.
type Module struct{}

// New creates and returns a new delivery module instance.
func New() *Module {
	return &Module{}
}

// ID returns the unique identifier of the module.
func (m *Module) ID() string {
	return "delivery"
}

// Migrations returns the embedded filesystem and directory path for migrations.
func (m *Module) Migrations() (embed.FS, string) {
	return migrationFS, "migrations"
}
