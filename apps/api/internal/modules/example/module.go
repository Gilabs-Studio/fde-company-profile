package example

import (
	"embed"
)

//go:embed migrations/*.sql
var migrationFS embed.FS

// Module implements the modules.Module interface for the example module.
type Module struct{}

// New creates and returns a new example module instance.
func New() *Module {
	return &Module{}
}

// ID returns the unique identifier of the module.
func (m *Module) ID() string {
	return "example"
}

// Migrations returns the embedded filesystem and directory path for migrations.
func (m *Module) Migrations() (embed.FS, string) {
	return migrationFS, "migrations"
}
