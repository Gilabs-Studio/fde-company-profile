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
)

const (
	// MaxFileSize is 5 MB in bytes.
	MaxFileSize int64 = 5 * 1024 * 1024

	// SniffBufferSize is the buffer size for magic bytes detection.
	SniffBufferSize = 512
)

var (
	ErrFileTooLarge    = errors.New("FILE_TOO_LARGE")
	ErrInvalidFileType = errors.New("INVALID_FILE_TYPE")
	ErrFileNotFound    = errors.New("FILE_NOT_FOUND")
	ErrInvalidKey      = errors.New("INVALID_STORAGE_KEY")
)

// AllowedContentTypes defines supported MIME types for proof documents.
var AllowedContentTypes = map[string]string{
	"image/png":       ".png",
	"image/jpeg":      ".jpg",
	"application/pdf": ".pdf",
}

// Storage defines the contract for document and payment proof storage.
type Storage interface {
	Save(ctx context.Context, key string, r io.Reader) (string, error)
	Open(ctx context.Context, key string) (io.ReadCloser, string, error)
	Delete(ctx context.Context, key string) error
	Exists(ctx context.Context, key string) (bool, error)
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

	// 3. Check PDF signature: %PDF- (25 50 44 46 2D)
	if len(header) >= 5 && bytes.Equal(header[:5], []byte("%PDF-")) {
		return "application/pdf", nil
	}

	// 4. Fallback to http.DetectContentType
	detected := http.DetectContentType(header)
	for allowed := range AllowedContentTypes {
		if strings.HasPrefix(detected, allowed) {
			return allowed, nil
		}
	}

	return "", ErrInvalidFileType
}

func (s *LocalStorage) sanitizeKey(key string) (string, error) {
	cleaned := filepath.Clean(key)
	if strings.Contains(cleaned, "..") || strings.HasPrefix(cleaned, "/") || strings.HasPrefix(cleaned, "\\") {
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

	// Write header buffer first
	if _, err := file.Write(headerBuf); err != nil {
		_ = os.Remove(targetPath)
		return "", fmt.Errorf("writing header: %w", err)
	}

	// Stream remaining content with size limit enforcement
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

	// Read small header to detect content type
	header := make([]byte, SniffBufferSize)
	n, _ := file.Read(header)
	_, _ = file.Seek(0, io.SeekStart)

	mimeType, _ := ValidateMagicBytes(header[:n])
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
