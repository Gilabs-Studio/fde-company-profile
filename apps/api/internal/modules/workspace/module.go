package workspace

import "embed"

//go:embed migrations/*.sql
var migrationFS embed.FS

// Module implements platform/module.Module for workspace live chat.
type Module struct{}

// New creates a new workspace module instance.
func New() *Module {
	return &Module{}
}

// ID returns the unique module identifier.
func (m *Module) ID() string {
	return "workspace"
}

// Migrations returns embedded SQL migrations.
func (m *Module) Migrations() (embed.FS, string) {
	return migrationFS, "migrations"
}
