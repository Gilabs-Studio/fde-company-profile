package example

import "time"

// ExampleItem represents an item within the example module.
type ExampleItem struct {
	ID          string    `json:"id" gorm:"primaryKey"`
	OrgID       string    `json:"org_id" gorm:"not null;index"`
	Name        string    `json:"name" gorm:"not null"`
	Description string    `json:"description"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

func (ExampleItem) TableName() string {
	return "example_items"
}

// CreateItemInput contains validation payload to create an item.
type CreateItemInput struct {
	Name        string `json:"name" binding:"required"`
	Description string `json:"description"`
}

// UpdateItemInput contains validation payload to update an item.
type UpdateItemInput struct {
	Name        string `json:"name"`
	Description string `json:"description"`
}
