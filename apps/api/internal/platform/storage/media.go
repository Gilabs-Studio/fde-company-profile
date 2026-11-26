package storage

import (
	"archive/zip"
	"bytes"
	"encoding/binary"
	"image"
	"image/color"
	"image/draw"
	"image/jpeg"
	"image/png"
	"io"
	"path/filepath"
	"regexp"
	"strings"
)

const (
	MaxImageDimension = 8192
	MaxImagePixels    = 25_000_000
	TargetHDMaxEdge   = 1920
	MaxZipEntries     = 5000
	MaxZipTotalBytes  = 250 * 1024 * 1024 // 250 MB decompressed upper cap
)

var dangerousExtensions = map[string]bool{
	".svg": true, ".svgz": true, ".html": true, ".htm": true, ".xhtml": true,
	".js": true, ".mjs": true, ".cjs": true, ".php": true, ".phtml": true,
	".sh": true, ".bash": true, ".zsh": true, ".exe": true, ".bat": true,
	".cmd": true, ".dll": true, ".msi": true, ".scr": true, ".ps1": true,
	".vbs": true, ".jar": true,
}

var unsafeFilenameChars = regexp.MustCompile(`[^a-zA-Z0-9._-]+`)

// SanitizedUpload holds the security-inspected and optimized payload ready for storage.
type SanitizedUpload struct {
	Data         []byte
	MimeType     string
	SafeFilename string
	Extension    string
	Width        int
	Height       int
}

// SanitizeFilename strips directory traversal, control chars, and unsafe extensions.
func SanitizeFilename(name string) string {
	base := filepath.Base(strings.ReplaceAll(strings.TrimSpace(name), "\\", "/"))
	base = strings.Map(func(r rune) rune {
		if r < 32 || r == 127 {
			return -1
		}
		return r
	}, base)
	cleaned := unsafeFilenameChars.ReplaceAllString(base, "_")
	cleaned = strings.Trim(cleaned, "._")
	if cleaned == "" {
		return "file"
	}
	if len(cleaned) > 120 {
		ext := filepath.Ext(cleaned)
		stem := strings.TrimSuffix(cleaned, ext)
		if len(stem) > 100 {
			stem = stem[:100]
		}
		cleaned = stem + ext
	}
	return cleaned
}

// InspectAndSanitizeUpload validates file signatures, blocks unsafe/polyglot files,
// strips EXIF metadata, and optimizes images to ultra-low-size Full HD.
func InspectAndSanitizeUpload(filename string, r io.Reader, allowArchive bool) (*SanitizedUpload, error) {
	safeName := SanitizeFilename(filename)
	ext := strings.ToLower(filepath.Ext(safeName))
	if dangerousExtensions[ext] {
		return nil, ErrInvalidFileType
	}

	limit := MaxMediaUploadSize
	if allowArchive {
		limit = MaxArchiveUploadSize
	}

	raw, err := io.ReadAll(io.LimitReader(r, limit+1))
	if err != nil {
		return nil, err
	}
	if int64(len(raw)) > limit || len(raw) < 4 {
		if int64(len(raw)) > limit {
			return nil, ErrFileTooLarge
		}
		return nil, ErrInvalidFileType
	}

	mimeType, err := DetectAssetMagicBytes(raw)
	if err != nil {
		return nil, err
	}

	switch mimeType {
	case "image/png", "image/jpeg":
		return sanitizeAndOptimizeRaster(safeName, raw)
	case "image/webp":
		return sanitizeWebP(safeName, raw)
	case "application/zip":
		if !allowArchive {
			return nil, ErrInvalidFileType
		}
		if err := validateZipArchive(raw); err != nil {
			return nil, err
		}
		return &SanitizedUpload{
			Data:         raw,
			MimeType:     "application/zip",
			SafeFilename: replaceExt(safeName, ".zip"),
			Extension:    ".zip",
		}, nil
	case "application/gzip":
		if !allowArchive {
			return nil, ErrInvalidFileType
		}
		outExt := ".gz"
		if strings.HasSuffix(strings.ToLower(safeName), ".tar.gz") {
			outExt = ".tar.gz"
		}
		return &SanitizedUpload{
			Data:         raw,
			MimeType:     "application/gzip",
			SafeFilename: safeName,
			Extension:    outExt,
		}, nil
	case "application/pdf":
		if !allowArchive {
			return nil, ErrInvalidFileType
		}
		return &SanitizedUpload{
			Data:         raw,
			MimeType:     "application/pdf",
			SafeFilename: replaceExt(safeName, ".pdf"),
			Extension:    ".pdf",
		}, nil
	default:
		return nil, ErrInvalidFileType
	}
}

func replaceExt(name, newExt string) string {
	ext := filepath.Ext(name)
	stem := strings.TrimSuffix(name, ext)
	if stem == "" {
		stem = "asset"
	}
	return stem + newExt
}

func sanitizeAndOptimizeRaster(safeName string, raw []byte) (*SanitizedUpload, error) {
	cfg, format, err := image.DecodeConfig(bytes.NewReader(raw))
	if err != nil {
		return nil, ErrInvalidFileType
	}
	if cfg.Width <= 0 || cfg.Height <= 0 || cfg.Width > MaxImageDimension || cfg.Height > MaxImageDimension || int64(cfg.Width)*int64(cfg.Height) > MaxImagePixels {
		return nil, ErrImageDimensionsHigh
	}

	decoded, _, err := image.Decode(bytes.NewReader(raw))
	if err != nil {
		return nil, ErrInvalidFileType
	}

	resized := resizeProportionalHD(decoded, TargetHDMaxEdge)
	bounds := resized.Bounds()
	w, h := bounds.Dx(), bounds.Dy()

	// Strip EXIF/metadata by drawing onto a fresh canvas.
	if format == "png" && hasTransparency(resized) {
		var pngBuf bytes.Buffer
		enc := png.Encoder{CompressionLevel: png.BestCompression}
		if err := enc.Encode(&pngBuf, resized); err == nil && pngBuf.Len() <= 900*1024 {
			return &SanitizedUpload{
				Data:         pngBuf.Bytes(),
				MimeType:     "image/png",
				SafeFilename: replaceExt(safeName, ".png"),
				Extension:    ".png",
				Width:        w,
				Height:       h,
			}, nil
		}
	}

	// Flatten onto clean opaque RGBA (white background if transparent) and encode JPEG Q82 for ultra-low HD size.
	rgba := image.NewRGBA(image.Rect(0, 0, w, h))
	draw.Draw(rgba, rgba.Bounds(), &image.Uniform{C: color.White}, image.Point{}, draw.Src)
	draw.Draw(rgba, rgba.Bounds(), resized, bounds.Min, draw.Over)

	var jpgBuf bytes.Buffer
	if err := jpeg.Encode(&jpgBuf, rgba, &jpeg.Options{Quality: 82}); err != nil {
		return nil, err
	}

	return &SanitizedUpload{
		Data:         jpgBuf.Bytes(),
		MimeType:     "image/jpeg",
		SafeFilename: replaceExt(safeName, ".jpg"),
		Extension:    ".jpg",
		Width:        w,
		Height:       h,
	}, nil
}

func sanitizeWebP(safeName string, raw []byte) (*SanitizedUpload, error) {
	if len(raw) < 16 || !bytes.Equal(raw[:4], []byte("RIFF")) || !bytes.Equal(raw[8:12], []byte("WEBP")) {
		return nil, ErrInvalidFileType
	}
	riffSize := int(binary.LittleEndian.Uint32(raw[4:8])) + 8
	if riffSize < 16 || riffSize > len(raw) {
		return nil, ErrInvalidFileType
	}
	clean := raw[:riffSize]
	w, h, ok := parseWebPDimensions(clean)
	if !ok {
		return nil, ErrInvalidFileType
	}
	if w <= 0 || h <= 0 || w > MaxImageDimension || h > MaxImageDimension || int64(w)*int64(h) > MaxImagePixels {
		return nil, ErrImageDimensionsHigh
	}
	return &SanitizedUpload{
		Data:         clean,
		MimeType:     "image/webp",
		SafeFilename: replaceExt(safeName, ".webp"),
		Extension:    ".webp",
		Width:        w,
		Height:       h,
	}, nil
}

func parseWebPDimensions(data []byte) (int, int, bool) {
	if len(data) < 30 {
		return 0, 0, false
	}
	chunk := string(data[12:16])
	switch chunk {
	case "VP8X":
		if len(data) < 30 {
			return 0, 0, false
		}
		w := 1 + int(data[24]) + int(data[25])<<8 + int(data[26])<<16
		h := 1 + int(data[27]) + int(data[28])<<8 + int(data[29])<<16
		return w, h, true
	case "VP8 ":
		if len(data) < 30 {
			return 0, 0, false
		}
		w := int(binary.LittleEndian.Uint16(data[26:28])) & 0x3fff
		h := int(binary.LittleEndian.Uint16(data[28:30])) & 0x3fff
		return w, h, true
	case "VP8L":
		if len(data) < 25 || data[20] != 0x2f {
			return 0, 0, false
		}
		b := binary.LittleEndian.Uint32(data[21:25])
		w := int(b&0x3fff) + 1
		h := int((b>>14)&0x3fff) + 1
		return w, h, true
	default:
		return 0, 0, false
	}
}

func hasTransparency(img image.Image) bool {
	b := img.Bounds()
	stepX := maxInt(1, b.Dx()/32)
	stepY := maxInt(1, b.Dy()/32)
	for y := b.Min.Y; y < b.Max.Y; y += stepY {
		for x := b.Min.X; x < b.Max.X; x += stepX {
			_, _, _, a := img.At(x, y).RGBA()
			if a < 0xffff {
				return true
			}
		}
	}
	return false
}

func resizeProportionalHD(src image.Image, maxEdge int) image.Image {
	b := src.Bounds()
	w, h := b.Dx(), b.Dy()
	if w <= maxEdge && h <= maxEdge {
		return src
	}

	var newW, newH int
	if w >= h {
		newW = maxEdge
		newH = maxInt(1, (h*maxEdge)/w)
	} else {
		newH = maxEdge
		newW = maxInt(1, (w*maxEdge)/h)
	}

	dst := image.NewRGBA(image.Rect(0, 0, newW, newH))
	for y := 0; y < newH; y++ {
		sy := b.Min.Y + (y*h)/newH
		for x := 0; x < newW; x++ {
			sx := b.Min.X + (x*w)/newW
			dst.Set(x, y, src.At(sx, sy))
		}
	}
	return dst
}

func validateZipArchive(raw []byte) error {
	zr, err := zip.NewReader(bytes.NewReader(raw), int64(len(raw)))
	if err != nil {
		return ErrUnsafeArchive
	}
	if len(zr.File) == 0 || len(zr.File) > MaxZipEntries {
		return ErrUnsafeArchive
	}

	var totalUncompressed uint64
	for _, f := range zr.File {
		name := strings.ReplaceAll(f.Name, "\\", "/")
		if strings.HasPrefix(name, "/") || strings.Contains(name, "..") {
			return ErrUnsafeArchive
		}
		ext := strings.ToLower(filepath.Ext(name))
		if ext == ".exe" || ext == ".dll" || ext == ".bat" || ext == ".cmd" || ext == ".scr" || ext == ".msi" {
			return ErrUnsafeArchive
		}
		totalUncompressed += f.UncompressedSize64
		if totalUncompressed > MaxZipTotalBytes {
			return ErrUnsafeArchive
		}
	}
	if len(raw) > 0 && totalUncompressed > uint64(len(raw))*100 && totalUncompressed > 10*1024*1024 {
		return ErrUnsafeArchive
	}
	return nil
}

func maxInt(a, b int) int {
	if a > b {
		return a
	}
	return b
}
