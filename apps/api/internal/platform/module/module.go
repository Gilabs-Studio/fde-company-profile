package module

import (
	"context"
	"embed"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// Permission represents an RBAC permission defined by a module.
type Permission struct {
	Code        string
	Description string
}

// Module defines the contract required for any business domain module.
type Module interface {
	ID() string
	Migrations() (embed.FS, string)
	RegisterRoutes(rg *gin.RouterGroup, db *gorm.DB)
	Permissions() []Permission
	Seed(ctx context.Context, db *gorm.DB) error
}
