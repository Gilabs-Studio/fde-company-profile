package example

import (
	"context"
	"strings"
	"time"

	"github.com/google/uuid"
)

type Service interface {
	CreateItem(ctx context.Context, orgID string, input CreateItemInput) (*ExampleItem, error)
	GetItem(ctx context.Context, orgID, id string) (*ExampleItem, error)
	ListItems(ctx context.Context, orgID string, offset, limit int) ([]ExampleItem, int64, error)
	UpdateItem(ctx context.Context, orgID, id string, input UpdateItemInput) (*ExampleItem, error)
	DeleteItem(ctx context.Context, orgID, id string) error
}

type service struct {
	repo Repository
}

func NewService(repo Repository) Service {
	return &service{repo: repo}
}

func (s *service) CreateItem(ctx context.Context, orgID string, input CreateItemInput) (*ExampleItem, error) {
	now := time.Now().UTC()
	// Generate UUIDv7 for primary key
	id, err := uuid.NewV7()
	if err != nil {
		id = uuid.New()
	}

	item := &ExampleItem{
		ID:          id.String(),
		OrgID:       orgID,
		Name:        strings.TrimSpace(input.Name),
		Description: strings.TrimSpace(input.Description),
		CreatedAt:   now,
		UpdatedAt:   now,
	}

	if err := s.repo.Create(ctx, item); err != nil {
		return nil, err
	}
	return item, nil
}

func (s *service) GetItem(ctx context.Context, orgID, id string) (*ExampleItem, error) {
	return s.repo.GetByID(ctx, orgID, id)
}

func (s *service) ListItems(ctx context.Context, orgID string, offset, limit int) ([]ExampleItem, int64, error) {
	return s.repo.List(ctx, orgID, offset, limit)
}

func (s *service) UpdateItem(ctx context.Context, orgID, id string, input UpdateItemInput) (*ExampleItem, error) {
	return s.repo.Update(ctx, orgID, id, strings.TrimSpace(input.Name), strings.TrimSpace(input.Description))
}

func (s *service) DeleteItem(ctx context.Context, orgID, id string) error {
	return s.repo.Delete(ctx, orgID, id)
}
