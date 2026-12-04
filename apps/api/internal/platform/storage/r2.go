package storage

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/xml"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"path"
	"sort"
	"strings"
	"sync"
	"time"

	"gilabs.id/portal/api/internal/platform/resilience"
)

// R2Config configures Cloudflare R2 S3-compatible object storage.
type R2Config struct {
	AccountID       string
	AccessKeyID     string
	SecretAccessKey string
	BucketName      string
	Endpoint        string
	HTTPClient      *http.Client
	Now             func() time.Time
}

// R2Storage implements Storage and BucketUsageProvider against Cloudflare R2 using AWS Signature Version 4.
type R2Storage struct {
	endpoint        string
	bucketName      string
	accessKeyID     string
	secretAccessKey string
	client          *http.Client
	now             func() time.Time

	usageMu     sync.Mutex
	cachedUsage *BucketUsage
	cachedAt    time.Time
}

// NewR2Storage initializes a Cloudflare R2 Storage client.
func NewR2Storage(cfg R2Config) (*R2Storage, error) {
	endpoint := strings.TrimRight(strings.TrimSpace(cfg.Endpoint), "/")
	if endpoint == "" && strings.TrimSpace(cfg.AccountID) != "" {
		endpoint = fmt.Sprintf("https://%s.r2.cloudflarestorage.com", strings.TrimSpace(cfg.AccountID))
	}
	if endpoint == "" || strings.TrimSpace(cfg.BucketName) == "" || strings.TrimSpace(cfg.AccessKeyID) == "" || strings.TrimSpace(cfg.SecretAccessKey) == "" {
		return nil, errorsInvalidR2Config()
	}

	httpClient := cfg.HTTPClient
	if httpClient == nil {
		httpClient = resilience.NewHTTPClient(45 * time.Second)
	}
	nowFn := cfg.Now
	if nowFn == nil {
		nowFn = time.Now
	}

	return &R2Storage{
		endpoint:        endpoint,
		bucketName:      strings.TrimSpace(cfg.BucketName),
		accessKeyID:     strings.TrimSpace(cfg.AccessKeyID),
		secretAccessKey: strings.TrimSpace(cfg.SecretAccessKey),
		client:          httpClient,
		now:             nowFn,
	}, nil
}

func errorsInvalidR2Config() error {
	return fmt.Errorf("invalid Cloudflare R2 configuration: endpoint, bucket, access key, and secret key are required")
}

func sanitizeR2Key(key string) (string, error) {
	cleaned := path.Clean("/" + strings.ReplaceAll(key, "\\", "/"))
	cleaned = strings.TrimPrefix(cleaned, "/")
	if cleaned == "" || cleaned == "." || strings.Contains(key, "..") || strings.HasPrefix(key, "/") || strings.HasPrefix(key, "\\") {
		return "", ErrInvalidKey
	}
	return cleaned, nil
}

func (r *R2Storage) objectURL(cleanKey string) (string, error) {
	u, err := url.Parse(r.endpoint)
	if err != nil {
		return "", err
	}
	segments := strings.Split(cleanKey, "/")
	for i, seg := range segments {
		segments[i] = url.PathEscape(seg)
	}
	basePath := strings.TrimRight(u.Path, "/")
	u.Path = basePath + "/" + url.PathEscape(r.bucketName) + "/" + strings.Join(segments, "/")
	return u.String(), nil
}

func (r *R2Storage) bucketURL(query url.Values) (string, error) {
	u, err := url.Parse(r.endpoint)
	if err != nil {
		return "", err
	}
	basePath := strings.TrimRight(u.Path, "/")
	u.Path = basePath + "/" + url.PathEscape(r.bucketName)
	if query != nil {
		u.RawQuery = canonicalQueryString(query)
	}
	return u.String(), nil
}

func awsURIEscape(s string) string {
	escaped := url.QueryEscape(s)
	escaped = strings.ReplaceAll(escaped, "+", "%20")
	escaped = strings.ReplaceAll(escaped, "%7E", "~")
	return escaped
}

func canonicalQueryString(vals url.Values) string {
	if len(vals) == 0 {
		return ""
	}
	keys := make([]string, 0, len(vals))
	for k := range vals {
		keys = append(keys, k)
	}
	sort.Strings(keys)

	pairs := make([]string, 0, len(vals))
	for _, k := range keys {
		values := append([]string(nil), vals[k]...)
		sort.Strings(values)
		ek := awsURIEscape(k)
		for _, v := range values {
			pairs = append(pairs, ek+"="+awsURIEscape(v))
		}
	}
	return strings.Join(pairs, "&")
}

func (r *R2Storage) invalidateUsageCache() {
	r.usageMu.Lock()
	r.cachedUsage = nil
	r.cachedAt = time.Time{}
	r.usageMu.Unlock()
}

func sha256Hex(data []byte) string {
	sum := sha256.Sum256(data)
	return hex.EncodeToString(sum[:])
}

func hmacSHA256(key []byte, msg string) []byte {
	mac := hmac.New(sha256.New, key)
	_, _ = mac.Write([]byte(msg))
	return mac.Sum(nil)
}

func (r *R2Storage) signRequest(req *http.Request, payload []byte) {
	now := r.now().UTC()
	amzDate := now.Format("20060102T150405Z")
	dateStamp := now.Format("20060102")
	payloadHash := sha256Hex(payload)

	req.Header.Set("x-amz-date", amzDate)
	req.Header.Set("x-amz-content-sha256", payloadHash)
	if req.Host == "" {
		req.Host = req.URL.Host
	}

	canonicalURI := req.URL.EscapedPath()
	if canonicalURI == "" {
		canonicalURI = "/"
	}

	canonicalQuery := canonicalQueryString(req.URL.Query())

	headerMap := map[string]string{
		"host":                 req.Host,
		"x-amz-content-sha256": payloadHash,
		"x-amz-date":           amzDate,
	}
	if ct := req.Header.Get("Content-Type"); ct != "" {
		headerMap["content-type"] = strings.TrimSpace(ct)
	}

	keys := make([]string, 0, len(headerMap))
	for k := range headerMap {
		keys = append(keys, k)
	}
	sort.Strings(keys)

	var canonicalHeaders strings.Builder
	for _, k := range keys {
		canonicalHeaders.WriteString(k)
		canonicalHeaders.WriteByte(':')
		canonicalHeaders.WriteString(headerMap[k])
		canonicalHeaders.WriteByte('\n')
	}
	signedHeaders := strings.Join(keys, ";")

	canonicalRequest := strings.Join([]string{
		req.Method,
		canonicalURI,
		canonicalQuery,
		canonicalHeaders.String(),
		signedHeaders,
		payloadHash,
	}, "\n")

	credentialScope := fmt.Sprintf("%s/auto/s3/aws4_request", dateStamp)
	stringToSign := strings.Join([]string{
		"AWS4-HMAC-SHA256",
		amzDate,
		credentialScope,
		sha256Hex([]byte(canonicalRequest)),
	}, "\n")

	kDate := hmacSHA256([]byte("AWS4"+r.secretAccessKey), dateStamp)
	kRegion := hmacSHA256(kDate, "auto")
	kService := hmacSHA256(kRegion, "s3")
	kSigning := hmacSHA256(kService, "aws4_request")
	signature := hex.EncodeToString(hmacSHA256(kSigning, stringToSign))

	authHeader := fmt.Sprintf(
		"AWS4-HMAC-SHA256 Credential=%s/%s, SignedHeaders=%s, Signature=%s",
		r.accessKeyID, credentialScope, signedHeaders, signature,
	)
	req.Header.Set("Authorization", authHeader)
}

// Save validates proof files (<= MaxFileSize) and uploads them to Cloudflare R2.
func (r *R2Storage) Save(ctx context.Context, key string, reader io.Reader) (string, error) {
	data, err := io.ReadAll(io.LimitReader(reader, MaxFileSize+1))
	if err != nil {
		return "", fmt.Errorf("reading upload payload: %w", err)
	}
	if int64(len(data)) > MaxFileSize {
		return "", ErrFileTooLarge
	}
	mimeType, err := ValidateMagicBytes(data)
	if err != nil {
		return "", err
	}
	if err := r.SaveRaw(ctx, key, data, mimeType); err != nil {
		return "", err
	}
	return mimeType, nil
}

// SaveRaw uploads pre-validated object bytes to Cloudflare R2.
func (r *R2Storage) SaveRaw(ctx context.Context, key string, data []byte, contentType string) error {
	cleanKey, err := sanitizeR2Key(key)
	if err != nil {
		return err
	}
	targetURL, err := r.objectURL(cleanKey)
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPut, targetURL, bytes.NewReader(data))
	if err != nil {
		return err
	}
	if contentType == "" {
		contentType = "application/octet-stream"
	}
	req.Header.Set("Content-Type", contentType)
	req.ContentLength = int64(len(data))
	r.signRequest(req, data)

	resp, err := r.client.Do(req)
	if err != nil {
		return fmt.Errorf("r2 upload failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		bodySnippet, _ := io.ReadAll(io.LimitReader(resp.Body, 512))
		return fmt.Errorf("r2 upload status %d: %s", resp.StatusCode, strings.TrimSpace(string(bodySnippet)))
	}
	r.invalidateUsageCache()
	return nil
}

// Open retrieves an object stream and its MIME type from Cloudflare R2.
func (r *R2Storage) Open(ctx context.Context, key string) (io.ReadCloser, string, error) {
	cleanKey, err := sanitizeR2Key(key)
	if err != nil {
		return nil, "", err
	}
	targetURL, err := r.objectURL(cleanKey)
	if err != nil {
		return nil, "", err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, targetURL, nil)
	if err != nil {
		return nil, "", err
	}
	r.signRequest(req, nil)

	resp, err := r.client.Do(req)
	if err != nil {
		return nil, "", fmt.Errorf("r2 get failed: %w", err)
	}
	if resp.StatusCode == http.StatusNotFound {
		resp.Body.Close()
		return nil, "", ErrFileNotFound
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		resp.Body.Close()
		return nil, "", fmt.Errorf("r2 get status %d", resp.StatusCode)
	}

	mimeType := strings.TrimSpace(strings.Split(resp.Header.Get("Content-Type"), ";")[0])
	if mimeType == "" {
		mimeType = "application/octet-stream"
	}
	return resp.Body, mimeType, nil
}

// Delete removes an object from Cloudflare R2.
func (r *R2Storage) Delete(ctx context.Context, key string) error {
	cleanKey, err := sanitizeR2Key(key)
	if err != nil {
		return err
	}
	targetURL, err := r.objectURL(cleanKey)
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodDelete, targetURL, nil)
	if err != nil {
		return err
	}
	r.signRequest(req, nil)

	resp, err := r.client.Do(req)
	if err != nil {
		return fmt.Errorf("r2 delete failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusNotFound || (resp.StatusCode >= 200 && resp.StatusCode < 300) {
		r.invalidateUsageCache()
		return nil
	}
	return fmt.Errorf("r2 delete status %d", resp.StatusCode)
}

// Exists checks object presence in Cloudflare R2 via HEAD.
func (r *R2Storage) Exists(ctx context.Context, key string) (bool, error) {
	cleanKey, err := sanitizeR2Key(key)
	if err != nil {
		return false, err
	}
	targetURL, err := r.objectURL(cleanKey)
	if err != nil {
		return false, err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodHead, targetURL, nil)
	if err != nil {
		return false, err
	}
	r.signRequest(req, nil)

	resp, err := r.client.Do(req)
	if err != nil {
		return false, fmt.Errorf("r2 head failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusNotFound {
		return false, nil
	}
	if resp.StatusCode >= 200 && resp.StatusCode < 300 {
		return true, nil
	}
	return false, fmt.Errorf("r2 head status %d", resp.StatusCode)
}

type listObjectsV2Response struct {
	IsTruncated           bool `xml:"IsTruncated"`
	NextContinuationToken string `xml:"NextContinuationToken"`
	Contents              []struct {
		Size int64 `xml:"Size"`
	} `xml:"Contents"`
}

// BucketUsage queries Cloudflare R2 ListObjectsV2 API to report live bucket object count and total bytes.
// Results are cached for 60 seconds and invalidated on uploads or deletions.
func (r *R2Storage) BucketUsage(ctx context.Context) (BucketUsage, error) {
	const cacheTTL = 60 * time.Second

	r.usageMu.Lock()
	if r.cachedUsage != nil && r.now().UTC().Sub(r.cachedAt) < cacheTTL {
		cached := *r.cachedUsage
		r.usageMu.Unlock()
		return cached, nil
	}
	r.usageMu.Unlock()

	usage := BucketUsage{Provider: "cloudflare_r2"}
	continuationToken := ""

	for page := 0; page < 5; page++ {
		q := url.Values{}
		q.Set("list-type", "2")
		q.Set("max-keys", "1000")
		if continuationToken != "" {
			q.Set("continuation-token", continuationToken)
		}
		targetURL, err := r.bucketURL(q)
		if err != nil {
			return BucketUsage{}, err
		}

		req, err := http.NewRequestWithContext(ctx, http.MethodGet, targetURL, nil)
		if err != nil {
			return BucketUsage{}, err
		}
		r.signRequest(req, nil)

		resp, err := r.client.Do(req)
		if err != nil {
			return BucketUsage{}, fmt.Errorf("r2 list-objects-v2 failed: %w", err)
		}
		if resp.StatusCode < 200 || resp.StatusCode >= 300 {
			resp.Body.Close()
			return BucketUsage{}, fmt.Errorf("r2 list-objects-v2 status %d", resp.StatusCode)
		}

		var parsed listObjectsV2Response
		decodeErr := xml.NewDecoder(resp.Body).Decode(&parsed)
		resp.Body.Close()
		if decodeErr != nil {
			return BucketUsage{}, fmt.Errorf("decoding r2 list response: %w", decodeErr)
		}

		for _, obj := range parsed.Contents {
			usage.ObjectCount++
			usage.TotalBytes += obj.Size
		}

		if !parsed.IsTruncated || parsed.NextContinuationToken == "" {
			break
		}
		continuationToken = parsed.NextContinuationToken
	}

	r.usageMu.Lock()
	copyUsage := usage
	r.cachedUsage = &copyUsage
	r.cachedAt = r.now().UTC()
	r.usageMu.Unlock()

	return usage, nil
}
