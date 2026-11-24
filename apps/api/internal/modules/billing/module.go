package billing

import (
	"embed"
)

//go:embed migrations/*.sql
var migrationFS embed.FS

// Module implements the module.Module interface for billing.
type Module struct{}

// New creates and returns a new billing module instance.
func New() *Module {
	return &Module{}
}

// ID returns the unique identifier of the module.
func (m *Module) ID() string {
	return "billing"
}

// Migrations returns the embedded filesystem and directory path for migrations.
func (m *Module) Migrations() (embed.FS, string) {
	return migrationFS, "migrations"
}
