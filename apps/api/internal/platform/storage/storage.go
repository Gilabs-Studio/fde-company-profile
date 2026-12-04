package storage

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"

	"gilabs.id/portal/api/internal/platform/config"
)

const (
	// MaxFileSize is 5 MB in bytes (used for payment proofs).
	MaxFileSize int64 = 5 * 1024 * 1024

	// MaxMediaUploadSize is 10 MB raw upload cap for images before HD compression.
	MaxMediaUploadSize int64 = 10 * 1024 * 1024

	// MaxArchiveUploadSize is 50 MB cap for source code deliverable archives.
	MaxArchiveUploadSize int64 = 50 * 1024 * 1024

	// SniffBufferSize is the buffer size for magic bytes detection.
	SniffBufferSize = 512
)

var (
	ErrFileTooLarge        = errors.New("FILE_TOO_LARGE")
	ErrInvalidFileType     = errors.New("INVALID_FILE_TYPE")
	ErrFileNotFound        = errors.New("FILE_NOT_FOUND")
	ErrInvalidKey          = errors.New("INVALID_STORAGE_KEY")
	ErrUnsafeArchive       = errors.New("UNSAFE_ARCHIVE")
	ErrImageDimensionsHigh = errors.New("IMAGE_DIMENSIONS_TOO_LARGE")
)

// AllowedContentTypes defines supported MIME types for proof documents.
var AllowedContentTypes = map[string]string{
	"image/png":       ".png",
	"image/jpeg":      ".jpg",
	"application/pdf": ".pdf",
}

// Storage defines the contract for document, media, and source code storage.
type Storage interface {
	Save(ctx context.Context, key string, r io.Reader) (string, error)
	SaveRaw(ctx context.Context, key string, data []byte, contentType string) error
	Open(ctx context.Context, key string) (io.ReadCloser, string, error)
	Delete(ctx context.Context, key string) error
	Exists(ctx context.Context, key string) (bool, error)
}

// BucketUsage reports live storage metrics fetched from cloud object storage (e.g. Cloudflare R2).
type BucketUsage struct {
	Provider    string `json:"provider"`
	ObjectCount int64  `json:"object_count"`
	TotalBytes  int64  `json:"total_bytes"`
}

// BucketUsageProvider is optionally implemented by cloud storage drivers to expose live bucket usage.
type BucketUsageProvider interface {
	BucketUsage(ctx context.Context) (BucketUsage, error)
}

var (
	defaultStorageMu sync.RWMutex
	defaultStorage   Storage
)

// SetDefaultStorage registers the process-wide Storage backend initialized at server startup.
func SetDefaultStorage(s Storage) {
	defaultStorageMu.Lock()
	defer defaultStorageMu.Unlock()
	defaultStorage = s
}

// GetDefaultStorage returns the registered Storage backend, or initializes a fallback local storage.
func GetDefaultStorage() Storage {
	defaultStorageMu.RLock()
	s := defaultStorage
	defaultStorageMu.RUnlock()
	if s != nil {
		return s
	}
	local, _ := NewLocalStorage("")
	return local
}

// NewStorageFromConfig initializes the configured storage backend (local or Cloudflare R2).
func NewStorageFromConfig(cfg *config.Config) (Storage, error) {
	if cfg != nil && cfg.StorageDriver == "r2" {
		return NewR2Storage(R2Config{
			AccountID:       cfg.R2AccountID,
			AccessKeyID:     cfg.R2AccessKeyID,
			SecretAccessKey: cfg.R2SecretAccessKey,
			BucketName:      cfg.R2BucketName,
			Endpoint:        cfg.R2Endpoint,
		})
	}
	baseDir := ""
	if cfg != nil {
		baseDir = cfg.StorageDir
	}
	return NewLocalStorage(baseDir)
}

// LocalStorage implements Storage using the local filesystem outside public paths.
type LocalStorage struct {
	baseDir string
}

// NewLocalStorage initializes a new LocalStorage rooted at the given directory.
func NewLocalStorage(baseDir string) (*LocalStorage, error) {
	if baseDir == "" {
		baseDir = os.Getenv("STORAGE_DIR")
	}
	if baseDir == "" {
		baseDir = filepath.Join(".", "data", "storage")
	}

	absDir, err := filepath.Abs(baseDir)
	if err != nil {
		return nil, fmt.Errorf("resolving storage path: %w", err)
	}

	if err := os.MkdirAll(absDir, 0700); err != nil {
		return nil, fmt.Errorf("creating storage directory: %w", err)
	}

	return &LocalStorage{baseDir: absDir}, nil
}

// ValidateMagicBytes inspects the initial byte stream to strictly verify file integrity.
// Prevents spoofed files (e.g., text files disguised with .png extensions).
func ValidateMagicBytes(header []byte) (string, error) {
	if len(header) < 4 {
		return "", ErrInvalidFileType
	}

	// 1. Check PNG signature: 89 50 4E 47 0D 0A 1A 0A
	if len(header) >= 8 && bytes.Equal(header[:8], []byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A}) {
		return "image/png", nil
	}

	// 2. Check JPEG signature: FF D8 FF
	if len(header) >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF {
		return "image/jpeg", nil
	}

	// 3. Check WebP signature: RIFF....WEBP
	if len(header) >= 12 && bytes.Equal(header[:4], []byte("RIFF")) && bytes.Equal(header[8:12], []byte("WEBP")) {
		return "image/webp", nil
	}

	// 4. Check PDF signature: %PDF- (25 50 44 46 2D)
	if len(header) >= 5 && bytes.Equal(header[:5], []byte("%PDF-")) {
		return "application/pdf", nil
	}

	// 5. Fallback to http.DetectContentType for proof documents
	detected := http.DetectContentType(header)
	for allowed := range AllowedContentTypes {
		if strings.HasPrefix(detected, allowed) {
			return allowed, nil
		}
	}

	return "", ErrInvalidFileType
}

// DetectAssetMagicBytes detects allowed MIME types for portal assets (images, PDF, ZIP, GZIP).
func DetectAssetMagicBytes(header []byte) (string, error) {
	if mime, err := ValidateMagicBytes(header); err == nil {
		return mime, nil
	}
	if len(header) >= 4 && bytes.Equal(header[:4], []byte{0x50, 0x4B, 0x03, 0x04}) {
		return "application/zip", nil
	}
	if len(header) >= 2 && header[0] == 0x1F && header[1] == 0x8B {
		return "application/gzip", nil
	}
	return "", ErrInvalidFileType
}

func (s *LocalStorage) sanitizeKey(key string) (string, error) {
	cleaned := filepath.Clean(key)
	if strings.Contains(cleaned, "..") || strings.HasPrefix(cleaned, "/") || strings.HasPrefix(cleaned, "\\") || cleaned == "." {
		return "", ErrInvalidKey
	}
	return filepath.Join(s.baseDir, cleaned), nil
}

// Save validates file content against size and magic bytes before persisting.
// Returns the detected MIME type upon successful write.
func (s *LocalStorage) Save(ctx context.Context, key string, r io.Reader) (string, error) {
	targetPath, err := s.sanitizeKey(key)
	if err != nil {
		return "", err
	}

	// Read first 512 bytes for magic bytes sniffing
	headerBuf := make([]byte, SniffBufferSize)
	n, err := io.ReadFull(r, headerBuf)
	if err != nil && err != io.EOF && err != io.ErrUnexpectedEOF {
		return "", fmt.Errorf("reading file header: %w", err)
	}
	headerBuf = headerBuf[:n]

	mimeType, err := ValidateMagicBytes(headerBuf)
	if err != nil {
		return "", err
	}

	if err := os.MkdirAll(filepath.Dir(targetPath), 0700); err != nil {
		return "", fmt.Errorf("creating parent directory: %w", err)
	}

	file, err := os.OpenFile(targetPath, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0600)
	if err != nil {
		return "", fmt.Errorf("creating storage file: %w", err)
	}
	defer file.Close()

	if _, err := file.Write(headerBuf); err != nil {
		_ = os.Remove(targetPath)
		return "", fmt.Errorf("writing header: %w", err)
	}

	remainingLimit := MaxFileSize - int64(n)
	if remainingLimit < 0 {
		_ = os.Remove(targetPath)
		return "", ErrFileTooLarge
	}

	limitedReader := io.LimitReader(r, remainingLimit+1)
	copied, err := io.Copy(file, limitedReader)
	if err != nil {
		_ = os.Remove(targetPath)
		return "", fmt.Errorf("writing file body: %w", err)
	}

	if copied > remainingLimit {
		_ = os.Remove(targetPath)
		return "", ErrFileTooLarge
	}

	return mimeType, nil
}

// SaveRaw writes pre-validated and sanitized asset bytes directly to local storage.
func (s *LocalStorage) SaveRaw(ctx context.Context, key string, data []byte, _ string) error {
	targetPath, err := s.sanitizeKey(key)
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(targetPath), 0700); err != nil {
		return fmt.Errorf("creating parent directory: %w", err)
	}
	if err := os.WriteFile(targetPath, data, 0600); err != nil {
		return fmt.Errorf("writing storage file: %w", err)
	}
	return nil
}

// Open opens a stored file and returns its content stream and detected MIME type.
func (s *LocalStorage) Open(ctx context.Context, key string) (io.ReadCloser, string, error) {
	targetPath, err := s.sanitizeKey(key)
	if err != nil {
		return nil, "", err
	}

	file, err := os.Open(targetPath)
	if err != nil {
		if os.IsNotExist(err) {
			return nil, "", ErrFileNotFound
		}
		return nil, "", fmt.Errorf("opening storage file: %w", err)
	}

	header := make([]byte, SniffBufferSize)
	n, _ := file.Read(header)
	_, _ = file.Seek(0, io.SeekStart)

	mimeType, _ := DetectAssetMagicBytes(header[:n])
	if mimeType == "" {
		mimeType = "application/octet-stream"
	}

	return file, mimeType, nil
}

// Delete removes a stored file.
func (s *LocalStorage) Delete(ctx context.Context, key string) error {
	targetPath, err := s.sanitizeKey(key)
	if err != nil {
		return err
	}

	if err := os.Remove(targetPath); err != nil && !os.IsNotExist(err) {
		return fmt.Errorf("deleting storage file: %w", err)
	}
	return nil
}

// Exists checks whether a file exists at the given key.
func (s *LocalStorage) Exists(ctx context.Context, key string) (bool, error) {
	targetPath, err := s.sanitizeKey(key)
	if err != nil {
		return false, err
	}

	_, err = os.Stat(targetPath)
	if err == nil {
		return true, nil
	}
	if os.IsNotExist(err) {
		return false, nil
	}
	return false, err
}
