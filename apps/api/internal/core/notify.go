package core

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/smtp"
	"os"
	"strings"
	"time"

	"gorm.io/gorm"
)

// Notification preference keys
const (
	PrefKeyRequestStatus    = "request_status"
	PrefKeyReleasePublished = "release_published"
	PrefKeyInvoiceCreated   = "invoice_created"
	PrefKeyPaymentReviewed  = "payment_reviewed"
	PrefKeyAuthInvite       = "auth_invite"
	PrefKeyPasswordReset    = "password_reset"
)

// IsSecurityKey returns true if the notification key is a mandatory security email that cannot be disabled.
func IsSecurityKey(key string) bool {
	return key == PrefKeyAuthInvite || key == PrefKeyPasswordReset
}

// DetectPrefKey infers the notification preference key from the email subject line.
func DetectPrefKey(subject string) string {
	s := strings.ToLower(subject)
	switch {
	case strings.Contains(s, "kata sandi") || strings.Contains(s, "password"):
		return PrefKeyPasswordReset
	case strings.Contains(s, "undangan") || strings.Contains(s, "invite"):
		return PrefKeyAuthInvite
	case strings.Contains(s, "request") || strings.Contains(s, "permintaan"):
		return PrefKeyRequestStatus
	case strings.Contains(s, "rilis") || strings.Contains(s, "release"):
		return PrefKeyReleasePublished
	case strings.Contains(s, "tagihan") || strings.Contains(s, "invoice"):
		return PrefKeyInvoiceCreated
	case strings.Contains(s, "pembayaran") || strings.Contains(s, "payment"):
		return PrefKeyPaymentReviewed
	default:
		return PrefKeyRequestStatus
	}
}

// Mailer defines the contract for sending emails.
type Mailer interface {
	SendMail(ctx context.Context, to string, subject string, bodyText string, bodyHTML string) error
}

// LogMailer logs emails to the structured logger instead of sending them (used for development and testing).
type LogMailer struct {
	logger *slog.Logger
}

// NewLogMailer creates a new LogMailer.
func NewLogMailer(logger *slog.Logger) *LogMailer {
	return &LogMailer{logger: logger}
}

// SendMail logs the email content to stdout/logger.
func (m *LogMailer) SendMail(_ context.Context, to string, subject string, bodyText string, _ string) error {
	if m.logger != nil {
		m.logger.Info("📧 [MAIL DISPATCHED]",
			slog.String("to", to),
			slog.String("subject", subject),
			slog.String("body", strings.TrimSpace(bodyText)),
		)
	}
	return nil
}

// SMTPMailer sends emails via an external SMTP server.
type SMTPMailer struct {
	host     string
	port     int
	username string
	password string
	from     string
}

// NewSMTPMailer creates a new SMTPMailer.
func NewSMTPMailer(host string, port int, username, password, from string) *SMTPMailer {
	return &SMTPMailer{
		host:     host,
		port:     port,
		username: username,
		password: password,
		from:     from,
	}
}

// SendMail sends an email over SMTP.
func (m *SMTPMailer) SendMail(_ context.Context, to string, subject string, bodyText string, bodyHTML string) error {
	addr := fmt.Sprintf("%s:%d", m.host, m.port)
	auth := smtp.PlainAuth("", m.username, m.password, m.host)

	mime := "MIME-version: 1.0;\nContent-Type: text/html; charset=\"UTF-8\";\n\n"
	msg := []byte(fmt.Sprintf("To: %s\r\nFrom: %s\r\nSubject: %s\r\n%s\r\n%s", to, m.from, subject, mime, bodyHTML))
	if bodyHTML == "" {
		mime = "Content-Type: text/plain; charset=\"UTF-8\";\n\n"
		msg = []byte(fmt.Sprintf("To: %s\r\nFrom: %s\r\nSubject: %s\r\n%s\r\n%s", to, m.from, subject, mime, bodyText))
	}

	return smtp.SendMail(addr, auth, m.from, []string{to}, msg)
}

// ResendMailer sends transactional emails using the Resend REST API.
type ResendMailer struct {
	apiKey     string
	from       string
	baseURL    string
	httpClient *http.Client
	logger     *slog.Logger
}

// NewResendMailer creates a new ResendMailer targeting https://api.resend.com.
func NewResendMailer(apiKey, from string, logger *slog.Logger) *ResendMailer {
	if strings.TrimSpace(from) == "" {
		from = "GiLabs Portal <noreply@gilabs.id>"
	}
	return &ResendMailer{
		apiKey:  strings.TrimSpace(apiKey),
		from:    strings.TrimSpace(from),
		baseURL: "https://api.resend.com",
		httpClient: &http.Client{
			Timeout: 10 * time.Second,
		},
		logger: logger,
	}
}

// NewResendMailerWithBaseURL creates a ResendMailer with a custom API base URL (for testing).
func NewResendMailerWithBaseURL(apiKey, from, baseURL string, logger *slog.Logger) *ResendMailer {
	m := NewResendMailer(apiKey, from, logger)
	if strings.TrimSpace(baseURL) != "" {
		m.baseURL = strings.TrimRight(strings.TrimSpace(baseURL), "/")
	}
	return m
}

// SendMail dispatches an email via Resend POST /emails.
func (m *ResendMailer) SendMail(ctx context.Context, to string, subject string, bodyText string, bodyHTML string) error {
	payload := map[string]any{
		"from":    m.from,
		"to":      []string{to},
		"subject": subject,
		"text":    bodyText,
		"html":    bodyHTML,
	}
	bodyBytes, err := json.Marshal(payload)
	if err != nil {
		return fmt.Errorf("marshaling resend payload: %w", err)
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, m.baseURL+"/emails", bytes.NewReader(bodyBytes))
	if err != nil {
		return fmt.Errorf("building resend request: %w", err)
	}
	req.Header.Set("Authorization", "Bearer "+m.apiKey)
	req.Header.Set("Content-Type", "application/json")

	resp, err := m.httpClient.Do(req)
	if err != nil {
		return fmt.Errorf("sending resend request: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		respBody, _ := io.ReadAll(io.LimitReader(resp.Body, 1024))
		return fmt.Errorf("resend API error (status %d): %s", resp.StatusCode, strings.TrimSpace(string(respBody)))
	}

	if m.logger != nil {
		m.logger.Info("Resend email dispatched", slog.String("to", to), slog.String("subject", subject))
	}
	return nil
}

// NewMailerFromEnv selects ResendMailer when RESEND_API_KEY is configured, otherwise falls back to LogMailer.
func NewMailerFromEnv(logger *slog.Logger) Mailer {
	apiKey := strings.TrimSpace(os.Getenv("RESEND_API_KEY"))
	from := strings.TrimSpace(os.Getenv("RESEND_FROM_EMAIL"))
	if from == "" {
		from = "GiLabs Portal <noreply@gilabs.id>"
	}

	if apiKey != "" && apiKey != "re_your_api_key_here" && !strings.HasPrefix(apiKey, "CHANGE_ME") {
		if logger != nil {
			logger.Info("Resend mailer configured", slog.String("from", from))
		}
		return NewResendMailer(apiKey, from, logger)
	}

	return NewLogMailer(logger)
}

// PreferencesChecker verifies if a recipient has opted out of a notification category.
type PreferencesChecker interface {
	IsNotificationEnabled(ctx context.Context, emailOrUserID, key string) (bool, error)
}

// EmailAuditLogger logs email dispatch events.
type EmailAuditLogger interface {
	Log(ctx context.Context, tx *gorm.DB, orgID *string, userID *string, action, targetType, targetID string, details any, ipAddress, userAgent string) error
}

// Notifier safely dispatches email notifications while respecting user preferences.
type Notifier struct {
	mailer      Mailer
	logger      *slog.Logger
	prefChecker PreferencesChecker
	auditLogger EmailAuditLogger
}

// NewNotifier creates a new Notifier.
func NewNotifier(mailer Mailer, logger *slog.Logger) *Notifier {
	return &Notifier{mailer: mailer, logger: logger}
}

// SetPreferencesChecker attaches a preference validator.
func (n *Notifier) SetPreferencesChecker(checker PreferencesChecker) {
	n.prefChecker = checker
}

// SetAuditLogger attaches an audit logger.
func (n *Notifier) SetAuditLogger(audit EmailAuditLogger) {
	n.auditLogger = audit
}

// Send dispatches an email notification safely with auto-detected category key.
func (n *Notifier) Send(ctx context.Context, to string, subject string, bodyText string, bodyHTML string) {
	key := DetectPrefKey(subject)
	n.SendWithKey(ctx, to, key, subject, bodyText, bodyHTML)
}

// SendWithKey dispatches an email notification while respecting user preferences for the specified key.
func (n *Notifier) SendWithKey(ctx context.Context, to string, prefKey string, subject string, bodyText string, bodyHTML string) {
	if n.mailer == nil {
		return
	}

	// 1. Honor user preferences if not a mandatory security email
	if !IsSecurityKey(prefKey) && n.prefChecker != nil {
		enabled, err := n.prefChecker.IsNotificationEnabled(ctx, to, prefKey)
		if err == nil && !enabled {
			if n.logger != nil {
				n.logger.Info("📧 [NOTIFICATION SUPPRESSED BY USER PREFERENCE]",
					slog.String("to", to),
					slog.String("key", prefKey),
					slog.String("subject", subject),
				)
			}
			return
		}
	}

	// 2. Dispatch email asynchronously to avoid blocking caller transactions
	go func() {
		bgCtx := context.Background()
		if err := n.mailer.SendMail(bgCtx, to, subject, bodyText, bodyHTML); err != nil {
			if n.logger != nil {
				n.logger.Error("Failed to deliver notification email",
					slog.String("to", to),
					slog.String("subject", subject),
					slog.String("key", prefKey),
					slog.Any("error", err),
				)
			}
			return
		}

		// 3. Audit email dispatch
		if n.auditLogger != nil {
			details := map[string]string{
				"to":      to,
				"subject": subject,
				"key":     prefKey,
			}
			_ = n.auditLogger.Log(bgCtx, nil, nil, nil, "EMAIL_DISPATCHED", "notification", prefKey, details, "system", "mailer")
		}
	}()
}

// --- Standardized Email Dispatchers (Unified Tone & Format) ---

// SendPasswordReset sends a password reset email in Indonesian (Security Email: cannot be disabled).
func (n *Notifier) SendPasswordReset(ctx context.Context, to string, name string, resetURL string) {
	subject := "Atur Ulang Kata Sandi GiLabs Portal"
	text := fmt.Sprintf(
		"Halo %s,\n\nKami menerima permintaan untuk mengatur ulang kata sandi akun GiLabs Portal Anda. Silakan klik tautan di bawah ini untuk melanjutkan:\n\n%s\n\nTautan ini hanya berlaku selama 1 jam. Jika Anda tidak meminta pengaturan ulang ini, abaikan email ini.\n\nSalam,\nTim GiLabs",
		name, resetURL,
	)
	html := fmt.Sprintf(
		"<p>Halo <strong>%s</strong>,</p><p>Kami menerima permintaan untuk mengatur ulang kata sandi akun GiLabs Portal Anda. Silakan klik tautan berikut untuk melanjutkan:</p><p><a href=\"%s\">Atur Ulang Kata Sandi</a></p><p>Tautan ini hanya berlaku selama 1 jam. Jika Anda tidak meminta pengaturan ulang ini, abaikan email ini.</p><p>Salam,<br>Tim GiLabs</p>",
		name, resetURL,
	)
	n.SendWithKey(ctx, to, PrefKeyPasswordReset, subject, text, html)
}

// SendInvite sends an organization invitation email in Indonesian (Security Email: cannot be disabled).
func (n *Notifier) SendInvite(ctx context.Context, to string, orgName string, role string, inviteURL string) {
	roleLabel := "Anggota"
	if role == RoleClientOwner {
		roleLabel = "Pemilik"
	}

	subject := fmt.Sprintf("Undangan Bergabung ke %s di GiLabs Portal", orgName)
	text := fmt.Sprintf(
		"Halo,\n\nAnda telah diundang untuk bergabung ke organisasi %s sebagai %s di GiLabs Portal.\n\nSilakan klik tautan berikut untuk menerima undangan:\n\n%s\n\nTautan ini berlaku selama 7 hari.\n\nSalam,\nTim GiLabs",
		orgName, roleLabel, inviteURL,
	)
	html := fmt.Sprintf(
		"<p>Halo,</p><p>Anda telah diundang untuk bergabung ke organisasi <strong>%s</strong> sebagai <strong>%s</strong> di GiLabs Portal.</p><p><a href=\"%s\">Terima Undangan</a></p><p>Tautan ini berlaku selama 7 hari.</p><p>Salam,<br>Tim GiLabs</p>",
		orgName, roleLabel, inviteURL,
	)
	n.SendWithKey(ctx, to, PrefKeyAuthInvite, subject, text, html)
}

// SendRequestStatusUpdate notifies request creator of status transition.
func (n *Notifier) SendRequestStatusUpdate(ctx context.Context, to string, name string, reqNumber int, title, fromStatus, toStatus, actorName, notes string) {
	subject := fmt.Sprintf("Pembaruan Status Request #%d: %s", reqNumber, title)
	text := fmt.Sprintf(
		"Halo %s,\n\nStatus request Anda \"%s\" (#%d) telah diperbarui dari %s menjadi %s oleh %s.\nCatatan: %s\n\nSalam,\nTim GiLabs",
		name, title, reqNumber, fromStatus, toStatus, actorName, notes,
	)
	html := fmt.Sprintf(
		"<p>Halo <strong>%s</strong>,</p><p>Status request Anda <strong>\"%s\" (#%d)</strong> telah diperbarui dari <code>%s</code> menjadi <code>%s</code> oleh %s.</p><p><strong>Catatan:</strong> %s</p><p>Salam,<br>Tim GiLabs</p>",
		name, title, reqNumber, fromStatus, toStatus, actorName, notes,
	)
	n.SendWithKey(ctx, to, PrefKeyRequestStatus, subject, text, html)
}

// SendReleasePublished notifies org owners when a weekly release is published.
func (n *Notifier) SendReleasePublished(ctx context.Context, to string, name string, releaseTitle, periodStr, summary string) {
	subject := fmt.Sprintf("Catatan Rilis Baru: %s", releaseTitle)
	text := fmt.Sprintf(
		"Halo %s,\n\nCatatan rilis baru \"%s\" untuk periode %s telah diterbitkan oleh tim rekayasa GiLabs.\n\nRingkasan Rilis:\n%s\n\nSilakan masuk ke portal GiLabs (app.gilabs.id) untuk melihat rincian item pekerjaan yang telah dirilis.\n\nSalam,\nTim GiLabs",
		name, releaseTitle, periodStr, summary,
	)
	html := fmt.Sprintf(
		"<p>Halo <strong>%s</strong>,</p><p>Catatan rilis baru <strong>%s</strong> untuk periode %s telah diterbitkan oleh tim rekayasa GiLabs.</p><blockquote>%s</blockquote><p>Silakan masuk ke portal GiLabs untuk melihat rincian item pekerjaan yang telah dirilis.</p><p>Salam,<br>Tim GiLabs</p>",
		name, releaseTitle, periodStr, summary,
	)
	n.SendWithKey(ctx, to, PrefKeyReleasePublished, subject, text, html)
}

// SendInvoiceCreated notifies client owners when a new subscription invoice is issued.
func (n *Notifier) SendInvoiceCreated(ctx context.Context, to string, name string, invoiceNumber string, total int64, periodStr string) {
	subject := fmt.Sprintf("Tagihan Baru Diterbitkan: %s", invoiceNumber)
	text := fmt.Sprintf(
		"Halo %s,\n\nTagihan %s untuk periode %s sebesar Rp%d telah diterbitkan. Silakan masuk ke GiLabs Portal untuk memeriksa rincian tagihan dan melakukan pembayaran.\n\nSalam,\nTim GiLabs",
		name, invoiceNumber, periodStr, total,
	)
	html := fmt.Sprintf(
		"<p>Halo <strong>%s</strong>,</p><p>Tagihan <strong>%s</strong> sebesar <strong>Rp%d</strong> untuk periode %s telah diterbitkan.</p><p>Silakan masuk ke GiLabs Portal untuk memeriksa rincian tagihan Anda.</p><p>Salam,<br>Tim GiLabs</p>",
		name, invoiceNumber, total, periodStr,
	)
	n.SendWithKey(ctx, to, PrefKeyInvoiceCreated, subject, text, html)
}

// SendPaymentReviewed notifies client owner when a payment is confirmed or rejected.
func (n *Notifier) SendPaymentReviewed(ctx context.Context, to string, name string, invoiceNumber string, confirmed bool, note string) {
	var subject, statusText, actionText string
	if confirmed {
		subject = fmt.Sprintf("Pembayaran Tagihan Dikonfirmasi: %s", invoiceNumber)
		statusText = "telah dikonfirmasi oleh tim keuangan GiLabs"
		actionText = "Periode langganan Anda telah berhasil diperpanjang."
	} else {
		subject = fmt.Sprintf("Pembayaran Tagihan Ditolak: %s", invoiceNumber)
		statusText = "ditolak oleh tim keuangan GiLabs"
		actionText = fmt.Sprintf("Alasan: %s\nSilakan unggah kembali bukti pembayaran yang valid melalui GiLabs Portal.", note)
	}

	text := fmt.Sprintf(
		"Halo %s,\n\nPembayaran untuk tagihan %s %s.\n%s\n\nSalam,\nTim GiLabs",
		name, invoiceNumber, statusText, actionText,
	)
	html := fmt.Sprintf(
		"<p>Halo <strong>%s</strong>,</p><p>Pembayaran untuk tagihan <strong>%s</strong> %s.</p><p>%s</p><p>Salam,<br>Tim GiLabs</p>",
		name, invoiceNumber, statusText, strings.ReplaceAll(actionText, "\n", "<br>"),
	)
	n.SendWithKey(ctx, to, PrefKeyPaymentReviewed, subject, text, html)
}
