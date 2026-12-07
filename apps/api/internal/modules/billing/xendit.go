package billing

import (
	"bytes"
	"context"
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"time"

	"gilabs.id/portal/api/internal/platform/config"
	"gilabs.id/portal/api/internal/platform/resilience"
)

var ErrXenditNotConfigured = errors.New("XENDIT_NOT_CONFIGURED")

// XenditClient handles Xendit Invoice API calls and webhook signature verification.
type XenditClient struct {
	secretKey     string
	webhookToken  string
	baseURL       string
	appBaseURL    string
	encryptionKey string
	httpClient    *http.Client
	breaker       *resilience.CircuitBreaker
}

// NewXenditClientFromEnv initializes a XenditClient from runtime environment variables.
func NewXenditClientFromEnv() *XenditClient {
	baseURL := strings.TrimRight(strings.TrimSpace(os.Getenv("XENDIT_BASE_URL")), "/")
	if baseURL == "" {
		baseURL = "https://api.xendit.co"
	}
	appBaseURL := strings.TrimRight(strings.TrimSpace(os.Getenv("APP_BASE_URL")), "/")
	if appBaseURL == "" {
		appBaseURL = "http://localhost:3000"
	}

	httpTimeout := 10 * time.Second
	cbFailThreshold := 5
	cbOpenDur := 30 * time.Second
	if cfg := config.Current(); cfg != nil {
		if cfg.XenditHTTPTimeoutSec > 0 {
			httpTimeout = time.Duration(cfg.XenditHTTPTimeoutSec) * time.Second
		}
		if cfg.CircuitBreakerFailThreshold > 0 {
			cbFailThreshold = cfg.CircuitBreakerFailThreshold
		}
		if cfg.CircuitBreakerOpenSec > 0 {
			cbOpenDur = time.Duration(cfg.CircuitBreakerOpenSec) * time.Second
		}
	}

	return &XenditClient{
		secretKey:     strings.TrimSpace(os.Getenv("XENDIT_BILLING_RECURRING_SECRET_KEY")),
		webhookToken:  strings.TrimSpace(os.Getenv("XENDIT_BILLING_WEBHOOK_TOKEN")),
		baseURL:       baseURL,
		appBaseURL:    appBaseURL,
		encryptionKey: strings.TrimSpace(os.Getenv("XENDIT_CREDENTIAL_ENCRYPTION_KEY")),
		httpClient:    resilience.NewHTTPClient(httpTimeout),
		breaker:       resilience.NewCircuitBreaker(cbFailThreshold, cbOpenDur),
	}
}

// NewXenditClient initializes a XenditClient with explicit credentials (useful for tests).
func NewXenditClient(secretKey, webhookToken, baseURL, appBaseURL, encryptionKey string) *XenditClient {
	if strings.TrimSpace(baseURL) == "" {
		baseURL = "https://api.xendit.co"
	}
	if strings.TrimSpace(appBaseURL) == "" {
		appBaseURL = "http://localhost:3000"
	}
	return &XenditClient{
		secretKey:     strings.TrimSpace(secretKey),
		webhookToken:  strings.TrimSpace(webhookToken),
		baseURL:       strings.TrimRight(strings.TrimSpace(baseURL), "/"),
		appBaseURL:    strings.TrimRight(strings.TrimSpace(appBaseURL), "/"),
		encryptionKey: strings.TrimSpace(encryptionKey),
		httpClient:    resilience.NewHTTPClient(10 * time.Second),
		breaker:       resilience.NewCircuitBreaker(5, 30*time.Second),
	}
}

// IsConfigured reports whether a Xendit secret key is present.
func (c *XenditClient) IsConfigured() bool {
	return c != nil && c.secretKey != ""
}

// XenditCreateInvoiceParams holds arguments to create a hosted Xendit invoice.
type XenditCreateInvoiceParams struct {
	ExternalID      string
	Amount          int64
	Description     string
	PayerEmail      string
	InvoiceID       string
	OrgID           string
	InvoiceDuration int
}

// XenditCreateInvoiceResult holds the hosted invoice ID and checkout URL.
type XenditCreateInvoiceResult struct {
	ID         string `json:"id"`
	InvoiceURL string `json:"invoice_url"`
	Status     string `json:"status"`
	Amount     int64  `json:"amount,omitempty"`
}

// GetInvoice fetches an invoice status and raw payload from Xendit GET /v2/invoices/{id}.
func (c *XenditClient) GetInvoice(ctx context.Context, xenditInvoiceID string) (*XenditCreateInvoiceResult, []byte, error) {
	if !c.IsConfigured() {
		return nil, nil, ErrXenditNotConfigured
	}
	id := strings.TrimSpace(xenditInvoiceID)
	if id == "" {
		return nil, nil, errors.New("xendit invoice id is required")
	}

	var respBytes []byte
	var statusCode int
	err := c.breaker.Execute(func() error {
		req, reqErr := http.NewRequestWithContext(ctx, http.MethodGet, c.baseURL+"/v2/invoices/"+id, nil)
		if reqErr != nil {
			return fmt.Errorf("building xendit get invoice request: %w", reqErr)
		}
		req.SetBasicAuth(c.secretKey, "")

		resp, doErr := c.httpClient.Do(req)
		if doErr != nil {
			return fmt.Errorf("calling xendit get invoice api: %w", doErr)
		}
		defer resp.Body.Close()

		statusCode = resp.StatusCode
		respBytes, _ = io.ReadAll(io.LimitReader(resp.Body, 8192))
		if resp.StatusCode >= 500 || resp.StatusCode == http.StatusTooManyRequests {
			return fmt.Errorf("xendit api error (status %d): %s", resp.StatusCode, strings.TrimSpace(string(respBytes)))
		}
		return nil
	})
	if err != nil {
		return nil, respBytes, err
	}
	if statusCode < 200 || statusCode >= 300 {
		return nil, respBytes, fmt.Errorf("xendit api error (status %d): %s", statusCode, strings.TrimSpace(string(respBytes)))
	}

	var result XenditCreateInvoiceResult
	if err := json.Unmarshal(respBytes, &result); err != nil {
		return nil, respBytes, fmt.Errorf("decoding xendit get invoice response: %w", err)
	}
	return &result, respBytes, nil
}

// CreateInvoice creates a hosted payment invoice via Xendit POST /v2/invoices.
func (c *XenditClient) CreateInvoice(ctx context.Context, params XenditCreateInvoiceParams) (*XenditCreateInvoiceResult, error) {
	if !c.IsConfigured() {
		return nil, ErrXenditNotConfigured
	}

	duration := params.InvoiceDuration
	if duration <= 0 {
		duration = 86400
	}

	payload := map[string]any{
		"external_id":          params.ExternalID,
		"amount":               params.Amount,
		"currency":             "IDR",
		"description":          params.Description,
		"invoice_duration":     duration,
		"success_redirect_url": c.appBaseURL + "/billing?payment=success",
		"failure_redirect_url": c.appBaseURL + "/billing?payment=failed",
		"metadata": map[string]string{
			"invoice_id": params.InvoiceID,
			"org_id":     params.OrgID,
		},
	}
	if strings.TrimSpace(params.PayerEmail) != "" {
		payload["payer_email"] = strings.TrimSpace(params.PayerEmail)
	}

	bodyBytes, err := json.Marshal(payload)
	if err != nil {
		return nil, fmt.Errorf("marshaling xendit invoice payload: %w", err)
	}

	var respBytes []byte
	var statusCode int
	err = c.breaker.Execute(func() error {
		req, reqErr := http.NewRequestWithContext(ctx, http.MethodPost, c.baseURL+"/v2/invoices", bytes.NewReader(bodyBytes))
		if reqErr != nil {
			return fmt.Errorf("building xendit invoice request: %w", reqErr)
		}
		req.SetBasicAuth(c.secretKey, "")
		req.Header.Set("Content-Type", "application/json")

		resp, doErr := c.httpClient.Do(req)
		if doErr != nil {
			return fmt.Errorf("calling xendit invoice api: %w", doErr)
		}
		defer resp.Body.Close()

		statusCode = resp.StatusCode
		respBytes, _ = io.ReadAll(io.LimitReader(resp.Body, 4096))
		if resp.StatusCode >= 500 || resp.StatusCode == http.StatusTooManyRequests {
			return fmt.Errorf("xendit api error (status %d): %s", resp.StatusCode, strings.TrimSpace(string(respBytes)))
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	if statusCode < 200 || statusCode >= 300 {
		return nil, fmt.Errorf("xendit api error (status %d): %s", statusCode, strings.TrimSpace(string(respBytes)))
	}

	var result XenditCreateInvoiceResult
	if err := json.Unmarshal(respBytes, &result); err != nil {
		return nil, fmt.Errorf("decoding xendit invoice response: %w", err)
	}
	if result.ID == "" || result.InvoiceURL == "" {
		return nil, errors.New("xendit response missing id or invoice_url")
	}

	return &result, nil
}

// VerifyWebhook performs constant-time verification of the x-callback-token header.
func (c *XenditClient) VerifyWebhook(callbackToken string) bool {
	if c == nil || c.webhookToken == "" || callbackToken == "" {
		return false
	}
	return subtle.ConstantTimeCompare([]byte(callbackToken), []byte(c.webhookToken)) == 1
}

// normalizeAES256Key returns a 32-byte key: raw bytes if len == 32, otherwise SHA-256 digest.
func normalizeAES256Key(key string) ([]byte, error) {
	if strings.TrimSpace(key) == "" {
		return nil, errors.New("encryption key cannot be empty")
	}
	raw := []byte(key)
	if len(raw) == 32 {
		return raw, nil
	}
	sum := sha256.Sum256(raw)
	return sum[:], nil
}

// EncryptCredential encrypts a credential string using AES-256-GCM.
func EncryptCredential(key, plaintext string) (string, error) {
	aesKey, err := normalizeAES256Key(key)
	if err != nil {
		return "", err
	}
	block, err := aes.NewCipher(aesKey)
	if err != nil {
		return "", fmt.Errorf("creating aes cipher: %w", err)
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", fmt.Errorf("creating gcm: %w", err)
	}
	nonce := make([]byte, gcm.NonceSize())
	if _, err := io.ReadFull(rand.Reader, nonce); err != nil {
		return "", fmt.Errorf("generating nonce: %w", err)
	}
	ciphertext := gcm.Seal(nonce, nonce, []byte(plaintext), nil)
	return base64.RawURLEncoding.EncodeToString(ciphertext), nil
}

// DecryptCredential decrypts an AES-256-GCM encrypted credential string.
func DecryptCredential(key, encoded string) (string, error) {
	aesKey, err := normalizeAES256Key(key)
	if err != nil {
		return "", err
	}
	data, err := base64.RawURLEncoding.DecodeString(encoded)
	if err != nil {
		return "", fmt.Errorf("decoding encrypted credential: %w", err)
	}
	block, err := aes.NewCipher(aesKey)
	if err != nil {
		return "", fmt.Errorf("creating aes cipher: %w", err)
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", fmt.Errorf("creating gcm: %w", err)
	}
	if len(data) < gcm.NonceSize() {
		return "", errors.New("ciphertext too short")
	}
	nonce, ciphertext := data[:gcm.NonceSize()], data[gcm.NonceSize():]
	plaintext, err := gcm.Open(nil, nonce, ciphertext, nil)
	if err != nil {
		return "", fmt.Errorf("decrypting credential: %w", err)
	}
	return string(plaintext), nil
}
