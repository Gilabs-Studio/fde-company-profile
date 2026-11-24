package example

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"
	"gilabs.id/portal/api/internal/platform/httpx"
)

type Handler struct {
	svc Service
}

func NewHandler(svc Service) *Handler {
	return &Handler{svc: svc}
}

func getOrgID(c *gin.Context) string {
	orgID := c.GetHeader("X-Org-ID")
	if orgID == "" {
		orgID = "org_default"
	}
	return orgID
}

func (h *Handler) Create(c *gin.Context) {
	var input CreateItemInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed,
			"Nama item wajib diisi.",
			"Item name is required.",
			map[string]string{"name": "wajib diisi"},
		)
		return
	}

	item, err := h.svc.CreateItem(c.Request.Context(), getOrgID(c), input)
	if err != nil {
		httpx.InternalServerError(c, "Gagal membuat item contoh.", "Failed to create example item.")
		return
	}

	httpx.Created(c, item)
}

func (h *Handler) Get(c *gin.Context) {
	id := c.Param("id")
	item, err := h.svc.GetItem(c.Request.Context(), getOrgID(c), id)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			httpx.NotFound(c, httpx.ErrCodeNotFound, "Item contoh tidak ditemukan.", "Example item not found.")
			return
		}
		httpx.InternalServerError(c, "Gagal mengambil item contoh.", "Failed to fetch example item.")
		return
	}

	httpx.Ok(c, item, nil)
}

func (h *Handler) List(c *gin.Context) {
	pagination := httpx.ParsePagination(c)
	items, total, err := h.svc.ListItems(c.Request.Context(), getOrgID(c), pagination.Offset(), pagination.PerPage)
	if err != nil {
		httpx.InternalServerError(c, "Gagal mengambil daftar item contoh.", "Failed to fetch example items.")
		return
	}

	meta := &httpx.Meta{
		Page:    pagination.Page,
		PerPage: pagination.PerPage,
		Total:   total,
	}

	httpx.Ok(c, items, meta)
}

func (h *Handler) Update(c *gin.Context) {
	id := c.Param("id")
	var input UpdateItemInput
	if err := c.ShouldBindJSON(&input); err != nil {
		httpx.BadRequest(c, httpx.ErrCodeValidationFailed, "Payload tidak valid.", "Invalid payload.", nil)
		return
	}

	item, err := h.svc.UpdateItem(c.Request.Context(), getOrgID(c), id, input)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			httpx.NotFound(c, httpx.ErrCodeNotFound, "Item contoh tidak ditemukan.", "Example item not found.")
			return
		}
		httpx.InternalServerError(c, "Gagal memperbarui item contoh.", "Failed to update example item.")
		return
	}

	httpx.Ok(c, item, nil)
}

func (h *Handler) Delete(c *gin.Context) {
	id := c.Param("id")
	err := h.svc.DeleteItem(c.Request.Context(), getOrgID(c), id)
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			httpx.NotFound(c, httpx.ErrCodeNotFound, "Item contoh tidak ditemukan.", "Example item not found.")
			return
		}
		httpx.InternalServerError(c, "Gagal menghapus item contoh.", "Failed to delete example item.")
		return
	}

	c.Status(http.StatusNoContent)
}
