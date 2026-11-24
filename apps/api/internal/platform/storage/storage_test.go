package storage_test

import (
	"bytes"
	"context"
	"errors"
	"testing"

	"gilabs.id/portal/api/internal/platform/storage"
)

func TestStorage_ValidFiles(t *testing.T) {
	tempDir := t.TempDir()
	store, err := storage.NewLocalStorage(tempDir)
	if err != nil {
		t.Fatalf("failed to create storage: %v", err)
	}

	ctx := context.Background()

	// 1. Valid PNG
	pngHeader := []byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52}
	mime, err := store.Save(ctx, "proofs/valid.png", bytes.NewReader(pngHeader))
	if err != nil {
		t.Fatalf("expected PNG save to succeed, got %v", err)
	}
	if mime != "image/png" {
		t.Errorf("expected image/png, got %s", mime)
	}

	exists, err := store.Exists(ctx, "proofs/valid.png")
	if err != nil || !exists {
		t.Errorf("expected file to exist, exists=%v err=%v", exists, err)
	}

	rc, readMime, err := store.Open(ctx, "proofs/valid.png")
	if err != nil {
		t.Fatalf("failed to open stored file: %v", err)
	}
	defer rc.Close()
	if readMime != "image/png" {
		t.Errorf("expected read mime image/png, got %s", readMime)
	}

	// 2. Valid JPEG
	jpegHeader := []byte{0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46}
	mime, err = store.Save(ctx, "proofs/valid.jpg", bytes.NewReader(jpegHeader))
	if err != nil {
		t.Fatalf("expected JPEG save to succeed, got %v", err)
	}
	if mime != "image/jpeg" {
		t.Errorf("expected image/jpeg, got %s", mime)
	}

	// 3. Valid PDF
	pdfHeader := []byte("%PDF-1.7\n%fake pdf content")
	mime, err = store.Save(ctx, "proofs/valid.pdf", bytes.NewReader(pdfHeader))
	if err != nil {
		t.Fatalf("expected PDF save to succeed, got %v", err)
	}
	if mime != "application/pdf" {
		t.Errorf("expected application/pdf, got %s", mime)
	}
}

func TestStorage_RejectFakeFile(t *testing.T) {
	tempDir := t.TempDir()
	store, err := storage.NewLocalStorage(tempDir)
	if err != nil {
		t.Fatal(err)
	}

	ctx := context.Background()

	// Spoofed PNG containing plain text
	fakeContent := []byte("This is plain text disguised as an image file.")
	_, err = store.Save(ctx, "proofs/fake.png", bytes.NewReader(fakeContent))
	if !errors.Is(err, storage.ErrInvalidFileType) {
		t.Fatalf("expected ErrInvalidFileType for fake png, got: %v", err)
	}
}

func TestStorage_RejectTooLargeFile(t *testing.T) {
	tempDir := t.TempDir()
	store, err := storage.NewLocalStorage(tempDir)
	if err != nil {
		t.Fatal(err)
	}

	ctx := context.Background()

	// Header + oversized body > 5MB
	buf := make([]byte, 5*1024*1024+100)
	copy(buf[:8], []byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A})

	_, err = store.Save(ctx, "proofs/huge.png", bytes.NewReader(buf))
	if !errors.Is(err, storage.ErrFileTooLarge) {
		t.Fatalf("expected ErrFileTooLarge, got: %v", err)
	}
}

func TestStorage_RejectPathTraversal(t *testing.T) {
	tempDir := t.TempDir()
	store, err := storage.NewLocalStorage(tempDir)
	if err != nil {
		t.Fatal(err)
	}

	ctx := context.Background()
	pngHeader := []byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A}

	_, err = store.Save(ctx, "../secret.txt", bytes.NewReader(pngHeader))
	if !errors.Is(err, storage.ErrInvalidKey) {
		t.Fatalf("expected ErrInvalidKey, got: %v", err)
	}

	_, _, err = store.Open(ctx, "/etc/passwd")
	if !errors.Is(err, storage.ErrInvalidKey) {
		t.Fatalf("expected ErrInvalidKey, got: %v", err)
	}
}

func TestStorage_DeleteAndNotFound(t *testing.T) {
	tempDir := t.TempDir()
	store, err := storage.NewLocalStorage(tempDir)
	if err != nil {
		t.Fatal(err)
	}

	ctx := context.Background()
	pngHeader := []byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A}

	key := "proofs/temp.png"
	_, _ = store.Save(ctx, key, bytes.NewReader(pngHeader))

	if err := store.Delete(ctx, key); err != nil {
		t.Fatalf("expected delete to succeed: %v", err)
	}

	_, _, err = store.Open(ctx, key)
	if !errors.Is(err, storage.ErrFileNotFound) {
		t.Fatalf("expected ErrFileNotFound, got: %v", err)
	}
}
