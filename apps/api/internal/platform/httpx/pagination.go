package httpx

import (
	"strconv"

	"github.com/gin-gonic/gin"
)

// PaginationParams contains common pagination and filtering query parameters.
type PaginationParams struct {
	Page    int
	PerPage int
	Query   string
	Sort    string
}

// ParsePagination extracts and normalizes pagination parameters from the Gin request context.
func ParsePagination(c *gin.Context) PaginationParams {
	page := 1
	if pStr := c.Query("page"); pStr != "" {
		if p, err := strconv.Atoi(pStr); err == nil && p > 0 {
			page = p
		}
	}

	perPage := 20
	if ppStr := c.Query("per_page"); ppStr != "" {
		if pp, err := strconv.Atoi(ppStr); err == nil && pp > 0 {
			perPage = pp
		}
	}

	// Rule: Maksimal 100 per_page
	if perPage > 100 {
		perPage = 100
	}

	return PaginationParams{
		Page:    page,
		PerPage: perPage,
		Query:   c.Query("q"),
		Sort:    c.Query("sort"),
	}
}

// Offset computes the SQL OFFSET clause value.
func (p PaginationParams) Offset() int {
	return (p.Page - 1) * p.PerPage
}
