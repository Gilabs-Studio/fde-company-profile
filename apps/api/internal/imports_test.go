package internal_test

import (
	"go/parser"
	"go/token"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// ValidateImports inspects Go package imports in the given root internal directory.
// Rules:
// 1. core cannot import modules
// 2. a module in internal/modules/<id> cannot import another module in internal/modules/<other_id>
func ValidateImports(internalRoot string) []string {
	var violations []string

	fset := token.NewFileSet()

	err := filepath.Walk(internalRoot, func(path string, info os.FileInfo, err error) error {
		if err != nil || info.IsDir() || !strings.HasSuffix(path, ".go") {
			return nil
		}

		rel, err := filepath.Rel(internalRoot, path)
		if err != nil {
			return nil
		}

		parts := strings.Split(filepath.ToSlash(rel), "/")
		if len(parts) == 0 {
			return nil
		}

		topPackage := parts[0] // e.g. "core", "platform", "modules"

		node, err := parser.ParseFile(fset, path, nil, parser.ImportsOnly)
		if err != nil {
			return nil
		}

		for _, imp := range node.Imports {
			importPath := strings.Trim(imp.Path.Value, `"`)

			// Rule 1: core cannot import modules
			if topPackage == "core" && strings.Contains(importPath, "internal/modules") {
				violations = append(violations, "core package '"+path+"' illegally imports module '"+importPath+"'")
			}

			// Rule 2: modules/<id> cannot import modules/<other_id>
			if topPackage == "modules" && len(parts) >= 2 {
				currentModuleID := parts[1] // e.g. "example"
				// skip registry.go at modules root
				if currentModuleID != "registry.go" && !strings.HasSuffix(currentModuleID, "_test.go") {
					prefix := "internal/modules/"
					idx := strings.Index(importPath, prefix)
					if idx != -1 {
						rest := importPath[idx+len(prefix):]
						importedModule := strings.Split(rest, "/")[0]
						if importedModule != currentModuleID && importedModule != "" {
							violations = append(violations, "module '"+currentModuleID+"' illegally imports another module '"+importedModule+"' in "+path)
						}
					}
				}
			}
		}

		return nil
	})

	if err != nil {
		violations = append(violations, "error walking directory: "+err.Error())
	}

	return violations
}

func TestArchitectureImportBoundaries(t *testing.T) {
	wd, err := os.Getwd()
	if err != nil {
		t.Fatalf("getwd: %v", err)
	}

	// wd is apps/api/internal
	violations := ValidateImports(wd)
	if len(violations) > 0 {
		for _, v := range violations {
			t.Errorf("Architecture boundary violation: %s", v)
		}
	}
}

func TestArchitectureImportBoundaries_IntentionalViolations(t *testing.T) {
	// Create a temporary directory structure to verify that ValidateImports catches illegal imports
	tmpDir := t.TempDir()

	// 1. Create a core file importing a module
	coreDir := filepath.Join(tmpDir, "core", "auth")
	if err := os.MkdirAll(coreDir, 0755); err != nil {
		t.Fatal(err)
	}
	coreFile := filepath.Join(coreDir, "auth.go")
	coreContent := `package auth

import "gilabs.id/portal/api/internal/modules/backlog"

func DoSomething() {}
`
	if err := os.WriteFile(coreFile, []byte(coreContent), 0644); err != nil {
		t.Fatal(err)
	}

	// 2. Create a module importing another module
	modDir := filepath.Join(tmpDir, "modules", "delivery")
	if err := os.MkdirAll(modDir, 0755); err != nil {
		t.Fatal(err)
	}
	modFile := filepath.Join(modDir, "delivery.go")
	modContent := `package delivery

import "gilabs.id/portal/api/internal/modules/backlog"

func Release() {}
`
	if err := os.WriteFile(modFile, []byte(modContent), 0644); err != nil {
		t.Fatal(err)
	}

	violations := ValidateImports(tmpDir)
	if len(violations) != 2 {
		t.Fatalf("expected 2 violations, got %d: %v", len(violations), violations)
	}

	foundCoreViolation := false
	foundModuleViolation := false
	for _, v := range violations {
		if strings.Contains(v, "core package") && strings.Contains(v, "illegally imports module") {
			foundCoreViolation = true
		}
		if strings.Contains(v, "module 'delivery' illegally imports another module 'backlog'") {
			foundModuleViolation = true
		}
	}

	if !foundCoreViolation {
		t.Errorf("expected to detect core importing module violation")
	}
	if !foundModuleViolation {
		t.Errorf("expected to detect cross-module import violation")
	}
}
