package httpx

import (
	"net/http"

	"github.com/gin-gonic/gin"
)

// Envelope is the standard API JSON response wrapper.
type Envelope[T any] struct {
	Success bool      `json:"success"`
	Data    T         `json:"data,omitempty"`
	Error   *APIError `json:"error,omitempty"`
	Meta    *Meta     `json:"meta,omitempty"`
}

// APIError holds localized error descriptions and code.
type APIError struct {
	Code      string            `json:"code"`
	MessageID string            `json:"message_id"`
	MessageEN string            `json:"message_en"`
	Fields    map[string]string `json:"fields,omitempty"`
}

// Meta holds pagination metadata.
type Meta struct {
	Page    int   `json:"page,omitempty"`
	PerPage int   `json:"per_page,omitempty"`
	Total   int64 `json:"total,omitempty"`
	HasMore *bool `json:"has_more,omitempty"`
}

// Ok sends a successful JSON response with HTTP 200 OK.
func Ok[T any](c *gin.Context, data T, meta *Meta) {
	c.JSON(http.StatusOK, Envelope[T]{
		Success: true,
		Data:    data,
		Meta:    meta,
	})
}

// Created sends a successful JSON response with HTTP 201 Created.
func Created[T any](c *gin.Context, data T) {
	c.JSON(http.StatusCreated, Envelope[T]{
		Success: true,
		Data:    data,
	})
}

// Error sends a standardized error JSON response.
func Error(c *gin.Context, httpStatus int, code, msgID, msgEN string, fields map[string]string) {
	c.JSON(httpStatus, Envelope[any]{
		Success: false,
		Error: &APIError{
			Code:      code,
			MessageID: msgID,
			MessageEN: msgEN,
			Fields:    fields,
		},
	})
}

// BadRequest sends a 400 Bad Request error.
func BadRequest(c *gin.Context, code, msgID, msgEN string, fields map[string]string) {
	Error(c, http.StatusBadRequest, code, msgID, msgEN, fields)
}

// NotFound sends a 404 Not Found error.
func NotFound(c *gin.Context, code, msgID, msgEN string) {
	Error(c, http.StatusNotFound, code, msgID, msgEN, nil)
}

// InternalServerError sends a 500 Internal Server Error.
func InternalServerError(c *gin.Context, msgID, msgEN string) {
	Error(c, http.StatusInternalServerError, ErrCodeInternal, msgID, msgEN, nil)
}
