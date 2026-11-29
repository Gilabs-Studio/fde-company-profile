package storage_test

import (
	"archive/zip"
	"bytes"
	"context"
	"errors"
	"image"
	"image/color"
	"image/png"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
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

func TestInspectAndSanitizeUpload_ImageSecurityAndHDOptimization(t *testing.T) {
	// 1. Reject SVG / XSS attempts
	_, err := storage.InspectAndSanitizeUpload("exploit.svg", strings.NewReader(`<svg onload="alert(1)"/>`), true)
	if !errors.Is(err, storage.ErrInvalidFileType) {
		t.Fatalf("expected SVG to be rejected, got: %v", err)
	}

	// 2. Downscale oversized 2400x1200 opaque image to 1920x960 HD JPEG
	img := image.NewRGBA(image.Rect(0, 0, 2400, 1200))
	for y := 0; y < 1200; y++ {
		for x := 0; x < 2400; x++ {
			img.SetRGBA(x, y, color.RGBA{R: 30, G: 120, B: 220, A: 255})
		}
	}
	var pngBuf bytes.Buffer
	if err := png.Encode(&pngBuf, img); err != nil {
		t.Fatalf("encode png: %v", err)
	}

	out, err := storage.InspectAndSanitizeUpload("../../screenshot proof.png", &pngBuf, false)
	if err != nil {
		t.Fatalf("expected valid image sanitization, got: %v", err)
	}
	if out.Width != 1920 || out.Height != 960 {
		t.Fatalf("expected proportional HD 1920x960, got %dx%d", out.Width, out.Height)
	}
	if out.MimeType != "image/jpeg" {
		t.Fatalf("expected opaque raster compressed to image/jpeg, got %s", out.MimeType)
	}
	if strings.Contains(out.SafeFilename, "..") {
		t.Fatalf("filename not sanitized: %s", out.SafeFilename)
	}
}

func TestInspectAndSanitizeUpload_ZipSecurity(t *testing.T) {
	// 1. Reject ZIP with path traversal entry
	var badZip bytes.Buffer
	zw := zip.NewWriter(&badZip)
	f, _ := zw.Create("../../etc/cron.d/pwn")
	_, _ = f.Write([]byte("bad"))
	_ = zw.Close()

	_, err := storage.InspectAndSanitizeUpload("release.zip", &badZip, true)
	if !errors.Is(err, storage.ErrUnsafeArchive) {
		t.Fatalf("expected ErrUnsafeArchive for zip traversal, got: %v", err)
	}

	// 2. Accept safe source code ZIP
	var goodZip bytes.Buffer
	zw2 := zip.NewWriter(&goodZip)
	f2, _ := zw2.Create("src/index.ts")
	_, _ = f2.Write([]byte("export const ok = true;\n"))
	_ = zw2.Close()

	out, err := storage.InspectAndSanitizeUpload("v1.2.0-release.zip", &goodZip, true)
	if err != nil {
		t.Fatalf("expected valid zip to succeed, got: %v", err)
	}
	if out.MimeType != "application/zip" {
		t.Fatalf("expected application/zip, got %s", out.MimeType)
	}
}

func TestR2Storage_SigV4Lifecycle(t *testing.T) {
	var mu sync.Mutex
	objects := make(map[string]struct {
		data []byte
		ct   string
	})

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		auth := r.Header.Get("Authorization")
		if !strings.HasPrefix(auth, "AWS4-HMAC-SHA256 ") || r.Header.Get("x-amz-date") == "" {
			w.WriteHeader(http.StatusForbidden)
			return
		}
		mu.Lock()
		defer mu.Unlock()
		key := r.URL.Path
		switch r.Method {
		case http.MethodPut:
			body, _ := io.ReadAll(r.Body)
			objects[key] = struct {
				data []byte
				ct   string
			}{data: body, ct: r.Header.Get("Content-Type")}
			w.WriteHeader(http.StatusOK)
		case http.MethodGet:
			obj, ok := objects[key]
			if !ok {
				w.WriteHeader(http.StatusNotFound)
				return
			}
			w.Header().Set("Content-Type", obj.ct)
			w.WriteHeader(http.StatusOK)
			_, _ = w.Write(obj.data)
		case http.MethodHead:
			if _, ok := objects[key]; !ok {
				w.WriteHeader(http.StatusNotFound)
				return
			}
			w.WriteHeader(http.StatusOK)
		case http.MethodDelete:
			delete(objects, key)
			w.WriteHeader(http.StatusNoContent)
		}
	}))
	defer srv.Close()

	r2, err := storage.NewR2Storage(storage.R2Config{
		Endpoint:        srv.URL,
		BucketName:      "test-bucket",
		AccessKeyID:     "test-access",
		SecretAccessKey: "test-secret",
		HTTPClient:      srv.Client(),
	})
	if err != nil {
		t.Fatalf("NewR2Storage: %v", err)
	}

	ctx := context.Background()
	key := "org-1/source_code/app.zip"
	if err := r2.SaveRaw(ctx, key, []byte("PK\x03\x04hello"), "application/zip"); err != nil {
		t.Fatalf("R2 SaveRaw: %v", err)
	}
	exists, err := r2.Exists(ctx, key)
	if err != nil || !exists {
		t.Fatalf("R2 Exists: exists=%v err=%v", exists, err)
	}
	rc, mime, err := r2.Open(ctx, key)
	if err != nil {
		t.Fatalf("R2 Open: %v", err)
	}
	got, _ := io.ReadAll(rc)
	rc.Close()
	if mime != "application/zip" || string(got) != "PK\x03\x04hello" {
		t.Fatalf("unexpected R2 payload: mime=%s data=%q", mime, string(got))
	}
	if err := r2.Delete(ctx, key); err != nil {
		t.Fatalf("R2 Delete: %v", err)
	}
	existsAfter, _ := r2.Exists(ctx, key)
	if existsAfter {
		t.Fatalf("expected object to be deleted")
	}
}

func TestR2Storage_BucketUsageAndSigV4Query(t *testing.T) {
	var listCalls int
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		auth := r.Header.Get("Authorization")
		if !strings.HasPrefix(auth, "AWS4-HMAC-SHA256 ") || r.Header.Get("x-amz-date") == "" {
			w.WriteHeader(http.StatusForbidden)
			return
		}
		if r.URL.Path == "/test-bucket" && r.URL.Query().Get("list-type") == "2" {
			listCalls++
			w.Header().Set("Content-Type", "application/xml")
			token := r.URL.Query().Get("continuation-token")
			if token == "" {
				_, _ = io.WriteString(w, `<?xml version="1.0" encoding="UTF-8"?>
<ListBucketResult>
  <IsTruncated>true</IsTruncated>
  <NextContinuationToken>page-2</NextContinuationToken>
  <Contents><Key>a.zip</Key><Size>1200</Size></Contents>
  <Contents><Key>b.webp</Key><Size>800</Size></Contents>
</ListBucketResult>`)
				return
			}
			_, _ = io.WriteString(w, `<?xml version="1.0" encoding="UTF-8"?>
<ListBucketResult>
  <IsTruncated>false</IsTruncated>
  <Contents><Key>c.pdf</Key><Size>500</Size></Contents>
</ListBucketResult>`)
			return
		}
		w.WriteHeader(http.StatusOK)
	}))
	defer srv.Close()

	r2, err := storage.NewR2Storage(storage.R2Config{
		Endpoint:        srv.URL,
		BucketName:      "test-bucket",
		AccessKeyID:     "test-access",
		SecretAccessKey: "test-secret",
		HTTPClient:      srv.Client(),
	})
	if err != nil {
		t.Fatalf("NewR2Storage: %v", err)
	}

	ctx := context.Background()
	usage, err := r2.BucketUsage(ctx)
	if err != nil {
		t.Fatalf("BucketUsage: %v", err)
	}
	if usage.Provider != "cloudflare_r2" || usage.ObjectCount != 3 || usage.TotalBytes != 2500 {
		t.Fatalf("unexpected bucket usage: %+v", usage)
	}
	if listCalls != 2 {
		t.Fatalf("expected 2 paginated ListObjectsV2 calls, got %d", listCalls)
	}

	// Second call within 60s should hit in-memory cache
	usage2, err := r2.BucketUsage(ctx)
	if err != nil {
		t.Fatalf("cached BucketUsage: %v", err)
	}
	if usage2.TotalBytes != 2500 || listCalls != 2 {
		t.Fatalf("expected cached usage without additional HTTP calls, listCalls=%d", listCalls)
	}
}

func TestInspectAndSanitizeUpload_AllowsPDFWithoutArchive(t *testing.T) {
	pdfBytes := []byte("%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n")
	res, err := storage.InspectAndSanitizeUpload("sop-gudang.pdf", bytes.NewReader(pdfBytes), false)
	if err != nil {
		t.Fatalf("expected PDF to be allowed with allowArchive=false, got: %v", err)
	}
	if res.MimeType != "application/pdf" || res.Extension != ".pdf" {
		t.Fatalf("unexpected sanitized PDF result: %+v", res)
	}

	// ZIP must still be rejected when allowArchive=false
	var zipBuf bytes.Buffer
	zw := zip.NewWriter(&zipBuf)
	f, _ := zw.Create("note.txt")
	_, _ = f.Write([]byte("hi"))
	_ = zw.Close()

	if _, err := storage.InspectAndSanitizeUpload("archive.zip", bytes.NewReader(zipBuf.Bytes()), false); !errors.Is(err, storage.ErrInvalidFileType) {
		t.Fatalf("expected ErrInvalidFileType for zip when allowArchive=false, got: %v", err)
	}

	// Dangerous SVG/HTML must remain rejected
	if _, err := storage.InspectAndSanitizeUpload("evil.svg", strings.NewReader("<svg onload=alert(1)></svg>"), false); !errors.Is(err, storage.ErrInvalidFileType) {
		t.Fatalf("expected ErrInvalidFileType for svg, got: %v", err)
	}
}
