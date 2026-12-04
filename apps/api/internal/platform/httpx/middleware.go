package httpx

import (
	"fmt"
	"log/slog"
	"net/http"
	"runtime/debug"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

const (
	HeaderRequestID     = "X-Request-ID"
	HeaderRequestedWith = "X-Requested-With"
)

// RequestID attaches a UUIDv7 (or v4) Request ID to each incoming request and response header.
func RequestID() gin.HandlerFunc {
	return func(c *gin.Context) {
		reqID := c.GetHeader(HeaderRequestID)
		if reqID == "" {
			reqID = uuid.NewString()
		}
		c.Set(HeaderRequestID, reqID)
		c.Header(HeaderRequestID, reqID)
		c.Next()
	}
}

// Logger logs structured information for each request using slog.
func Logger(logger *slog.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		start := time.Now()
		path := c.Request.URL.Path
		raw := c.Request.URL.RawQuery

		c.Next()

		latency := time.Since(start)
		status := c.Writer.Status()
		clientIP := c.ClientIP()
		reqID, _ := c.Get(HeaderRequestID)

		if raw != "" {
			path = path + "?" + raw
		}

		level := slog.LevelInfo
		if status >= 500 {
			level = slog.LevelError
		} else if status >= 400 {
			level = slog.LevelWarn
		}

		logger.Log(c.Request.Context(), level, "HTTP request",
			slog.String("request_id", fmt.Sprint(reqID)),
			slog.Int("status", status),
			slog.String("method", c.Request.Method),
			slog.String("path", path),
			slog.String("client_ip", clientIP),
			slog.Duration("latency", latency),
		)
	}
}

// Recoverer catches panics, logs the stack trace, and returns an internal error envelope.
func Recoverer(logger *slog.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			if r := recover(); r != nil {
				reqID, _ := c.Get(HeaderRequestID)
				stack := string(debug.Stack())
				logger.Error("panic recovered",
					slog.String("request_id", fmt.Sprint(reqID)),
					slog.Any("error", r),
					slog.String("stack", stack),
				)

				InternalServerError(c,
					"Terjadi kesalahan internal pada server.",
					"An internal server error occurred.",
				)
				c.Abort()
			}
		}()
		c.Next()
	}
}

// SecurityHeaders sets essential security response headers.
func SecurityHeaders() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Header("X-Content-Type-Options", "nosniff")
		c.Header("X-Frame-Options", "DENY")
		c.Header("Referrer-Policy", "strict-origin-when-cross-origin")
		c.Header("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'")
		c.Next()
	}
}

// MaxBodyBytes caps incoming request body size to protect server memory.
// Asset upload endpoints are allowed up to 55 MiB for sanitized archives/media.
func MaxBodyBytes(defaultLimit int64) gin.HandlerFunc {
	if defaultLimit <= 0 {
		defaultLimit = 12 * 1024 * 1024
	}
	const assetUploadLimit int64 = 55 * 1024 * 1024

	return func(c *gin.Context) {
		if c.Request.Body == nil || c.Request.Method == http.MethodGet || c.Request.Method == http.MethodHead || c.Request.Method == http.MethodOptions {
			c.Next()
			return
		}
		limit := defaultLimit
		path := c.Request.URL.Path
		if strings.HasPrefix(path, "/api/v1/assets") || strings.HasPrefix(path, "/api/v1/staff/assets") {
			if assetUploadLimit > limit {
				limit = assetUploadLimit
			}
		}
		if c.Request.ContentLength > limit {
			Error(c, http.StatusRequestEntityTooLarge, ErrCodePayloadTooLarge,
				"Ukuran permintaan melebihi batas maksimum yang diizinkan.",
				"Request payload exceeds maximum allowed size.",
				nil,
			)
			c.Abort()
			return
		}
		c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, limit)
		c.Next()
	}
}

// RequireRequestedWith enforces the X-Requested-With header on state-changing requests,
// exempting external payment webhooks which authenticate via provider callback tokens.
func RequireRequestedWith() gin.HandlerFunc {
	return func(c *gin.Context) {
		if c.Request.Method != http.MethodGet && c.Request.Method != http.MethodHead && c.Request.Method != http.MethodOptions {
			if strings.HasPrefix(c.Request.URL.Path, "/api/v1/billing/webhooks/") {
				c.Next()
				return
			}
			if c.GetHeader(HeaderRequestedWith) != "app" {
				Error(c, http.StatusBadRequest, ErrCodeBadRequest,
					"Header X-Requested-With: app wajib disertakan untuk mutasi.",
					"Header X-Requested-With: app is required for mutations.",
					nil,
				)
				c.Abort()
				return
			}
		}
		c.Next()
	}
}
