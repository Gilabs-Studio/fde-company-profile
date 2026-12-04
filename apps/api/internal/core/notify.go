package core

import (
	"bytes"
	"context"
	"crypto/tls"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net"
	"net/http"
	"net/smtp"
	"os"
	"strings"
	"sync"
	"time"

	"gilabs.id/portal/api/internal/platform/resilience"
	"gorm.io/gorm"
)

// Notification preference keys
const (
	PrefKeyRequestStatus   = "request_status"
	PrefKeyWorkspaceChat   = "workspace_chat"
	PrefKeyInvoiceCreated  = "invoice_created"
	PrefKeyPaymentReviewed = "payment_reviewed"
	PrefKeyFeedback        = "feedback_received"
	PrefKeyAuthInvite      = "auth_invite"
	PrefKeyPasswordReset   = "password_reset"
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
	case strings.Contains(s, "chat") || strings.Contains(s, "balasan") || strings.Contains(s, "asset") || strings.Contains(s, "berkas"):
		return PrefKeyWorkspaceChat
	case strings.Contains(s, "pembayaran") || strings.Contains(s, "payment"):
		return PrefKeyPaymentReviewed
	case strings.Contains(s, "tagihan") || strings.Contains(s, "invoice"):
		return PrefKeyInvoiceCreated
	case strings.Contains(s, "request") || strings.Contains(s, "permintaan") || strings.Contains(s, "konsultasi") || strings.Contains(s, "brief") || strings.Contains(s, "project"):
		return PrefKeyRequestStatus
	default:
		return PrefKeyRequestStatus
	}
}

// PrefKeyForNotification maps an InAppNotification category/title to the corresponding user preference key.
func PrefKeyForNotification(category, title string) string {
	switch normalizeNotificationCategory(category) {
	case NotifCategoryChat, NotifCategoryAsset:
		return PrefKeyWorkspaceChat
	case NotifCategoryBilling:
		lower := strings.ToLower(title)
		if strings.Contains(lower, "pembayaran") || strings.Contains(lower, "bukti") {
			return PrefKeyPaymentReviewed
		}
		return PrefKeyInvoiceCreated
	case NotifCategoryFeedback:
		return PrefKeyFeedback
	default:
		return PrefKeyRequestStatus
	}
}

// isReservedDummyEmail returns true for RFC 2606 example/reserved domains used by local dev seeds
// so live Resend API calls never bounce against @example.com addresses.
func isReservedDummyEmail(addr string) bool {
	lower := strings.ToLower(strings.TrimSpace(addr))
	at := strings.LastIndex(lower, "@")
	if at <= 0 || at == len(lower)-1 {
		return true
	}
	domain := lower[at+1:]
	switch domain {
	case "example.com", "example.org", "example.net", "localhost":
		return true
	}
	return strings.HasSuffix(domain, ".example") ||
		strings.HasSuffix(domain, ".invalid") ||
		strings.HasSuffix(domain, ".local") ||
		strings.HasSuffix(domain, ".test")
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

// SendMail sends an email over SMTP with explicit dial and socket deadlines.
func (m *SMTPMailer) SendMail(ctx context.Context, to string, subject string, bodyText string, bodyHTML string) error {
	addr := fmt.Sprintf("%s:%d", m.host, m.port)
	if ctx == nil {
		ctx = context.Background()
	}

	dialer := &net.Dialer{Timeout: 10 * time.Second}
	conn, err := dialer.DialContext(ctx, "tcp", addr)
	if err != nil {
		return fmt.Errorf("dialing smtp %s: %w", addr, err)
	}
	defer conn.Close()

	deadline := time.Now().Add(15 * time.Second)
	if ctxDeadline, ok := ctx.Deadline(); ok && ctxDeadline.Before(deadline) {
		deadline = ctxDeadline
	}
	_ = conn.SetDeadline(deadline)

	client, err := smtp.NewClient(conn, m.host)
	if err != nil {
		return fmt.Errorf("creating smtp client: %w", err)
	}
	defer func() { _ = client.Close() }()

	if ok, _ := client.Extension("STARTTLS"); ok {
		if err := client.StartTLS(&tls.Config{ServerName: m.host, MinVersion: tls.VersionTLS12}); err != nil {
			return fmt.Errorf("starting tls: %w", err)
		}
	}

	if m.username != "" {
		auth := smtp.PlainAuth("", m.username, m.password, m.host)
		if err := client.Auth(auth); err != nil {
			return fmt.Errorf("smtp auth: %w", err)
		}
	}
	if err := client.Mail(m.from); err != nil {
		return fmt.Errorf("smtp mail from: %w", err)
	}
	if err := client.Rcpt(to); err != nil {
		return fmt.Errorf("smtp rcpt to: %w", err)
	}
	wc, err := client.Data()
	if err != nil {
		return fmt.Errorf("smtp data: %w", err)
	}

	mime := "MIME-version: 1.0;\nContent-Type: text/html; charset=\"UTF-8\";\n\n"
	msg := []byte(fmt.Sprintf("To: %s\r\nFrom: %s\r\nSubject: %s\r\n%s\r\n%s", to, m.from, subject, mime, bodyHTML))
	if bodyHTML == "" {
		mime = "Content-Type: text/plain; charset=\"UTF-8\";\n\n"
		msg = []byte(fmt.Sprintf("To: %s\r\nFrom: %s\r\nSubject: %s\r\n%s\r\n%s", to, m.from, subject, mime, bodyText))
	}

	if _, err := wc.Write(msg); err != nil {
		_ = wc.Close()
		return fmt.Errorf("smtp write: %w", err)
	}
	if err := wc.Close(); err != nil {
		return fmt.Errorf("smtp close data: %w", err)
	}
	return client.Quit()
}

const defaultResendBaseURL = "https://api.resend.com"

// ResendMailer sends transactional emails using the Resend REST API.
type ResendMailer struct {
	apiKey     string
	from       string
	baseURL    string
	httpClient *http.Client
	breaker    *resilience.CircuitBreaker
	logger     *slog.Logger
}

// NewResendMailer creates a new ResendMailer targeting https://api.resend.com.
func NewResendMailer(apiKey, from string, logger *slog.Logger) *ResendMailer {
	if strings.TrimSpace(from) == "" {
		from = "GiLabs Portal <noreply@gilabs.id>"
	}
	return &ResendMailer{
		apiKey:     strings.TrimSpace(apiKey),
		from:       strings.TrimSpace(from),
		baseURL:    defaultResendBaseURL,
		httpClient: resilience.NewHTTPClient(10 * time.Second),
		breaker:    resilience.NewCircuitBreaker(5, 30*time.Second),
		logger:     logger,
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
	if m.baseURL == defaultResendBaseURL && isReservedDummyEmail(to) {
		if m.logger != nil {
			m.logger.Info("Resend email skipped for reserved dummy/seed address",
				slog.String("to", to),
				slog.String("subject", subject),
			)
		}
		return nil
	}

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

	var statusCode int
	var errRespBody string
	execErr := m.breaker.Execute(func() error {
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

		statusCode = resp.StatusCode
		if resp.StatusCode < 200 || resp.StatusCode >= 300 {
			respBody, _ := io.ReadAll(io.LimitReader(resp.Body, 1024))
			errRespBody = strings.TrimSpace(string(respBody))
			if resp.StatusCode >= 500 || resp.StatusCode == http.StatusTooManyRequests {
				return fmt.Errorf("resend API error (status %d): %s", resp.StatusCode, errRespBody)
			}
			return nil
		}
		_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, 4096))
		return nil
	})
	if execErr != nil {
		return execErr
	}
	if statusCode < 200 || statusCode >= 300 {
		return fmt.Errorf("resend API error (status %d): %s", statusCode, errRespBody)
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

// NotifierConfig configures the bounded asynchronous email dispatch pool.
type NotifierConfig struct {
	Workers     int
	QueueSize   int
	SendTimeout time.Duration
}

type emailJob struct {
	to       string
	prefKey  string
	subject  string
	bodyText string
	bodyHTML string
}

// Notifier safely dispatches email notifications via a bounded worker pool while respecting user preferences.
type Notifier struct {
	mailer      Mailer
	logger      *slog.Logger
	prefChecker PreferencesChecker
	auditLogger EmailAuditLogger

	poolMu      sync.Mutex
	workers     int
	queueSize   int
	sendTimeout time.Duration
	jobs        chan emailJob
	started     bool
	closed      bool
	wg          sync.WaitGroup
}

var (
	defaultNotifierMu sync.RWMutex
	defaultNotifier   *Notifier
)

// SetDefaultNotifier registers the process-wide Notifier used by EmitNotificationToOrgMembers and EmitNotificationToStaff.
func SetDefaultNotifier(n *Notifier) {
	defaultNotifierMu.Lock()
	defer defaultNotifierMu.Unlock()
	defaultNotifier = n
}

// GetDefaultNotifier returns the registered Notifier or lazily constructs one backed by gormDB.
func GetDefaultNotifier(gormDB *gorm.DB) *Notifier {
	defaultNotifierMu.RLock()
	n := defaultNotifier
	defaultNotifierMu.RUnlock()
	if n != nil {
		return n
	}
	if gormDB == nil {
		return nil
	}
	defaultNotifierMu.Lock()
	defer defaultNotifierMu.Unlock()
	if defaultNotifier != nil {
		return defaultNotifier
	}
	l := slog.Default()
	built := NewNotifier(NewMailerFromEnv(l), l)
	built.SetPreferencesChecker(NewRepository(gormDB))
	built.SetAuditLogger(NewAuditRecorder(gormDB, l))
	defaultNotifier = built
	return defaultNotifier
}

// NewNotifier creates a new Notifier with default bounded worker pool configuration.
func NewNotifier(mailer Mailer, logger *slog.Logger) *Notifier {
	return NewNotifierWithConfig(mailer, logger, NotifierConfig{
		Workers:     2,
		QueueSize:   256,
		SendTimeout: 15 * time.Second,
	})
}

// NewNotifierWithConfig creates a new Notifier with explicit worker pool bounds.
func NewNotifierWithConfig(mailer Mailer, logger *slog.Logger, cfg NotifierConfig) *Notifier {
	workers := cfg.Workers
	if workers < 1 {
		workers = 2
	}
	qSize := cfg.QueueSize
	if qSize < 8 {
		qSize = 256
	}
	sendTimeout := cfg.SendTimeout
	if sendTimeout <= 0 {
		sendTimeout = 15 * time.Second
	}
	return &Notifier{
		mailer:      mailer,
		logger:      logger,
		workers:     workers,
		queueSize:   qSize,
		sendTimeout: sendTimeout,
	}
}

// ConfigurePool updates worker pool bounds before the worker pool starts.
func (n *Notifier) ConfigurePool(cfg NotifierConfig) {
	if n == nil {
		return
	}
	n.poolMu.Lock()
	defer n.poolMu.Unlock()
	if n.started {
		return
	}
	if cfg.Workers > 0 {
		n.workers = cfg.Workers
	}
	if cfg.QueueSize > 0 {
		n.queueSize = cfg.QueueSize
	}
	if cfg.SendTimeout > 0 {
		n.sendTimeout = cfg.SendTimeout
	}
}

func (n *Notifier) enqueue(job emailJob) {
	n.poolMu.Lock()
	if n.closed {
		n.poolMu.Unlock()
		return
	}
	if !n.started {
		n.jobs = make(chan emailJob, n.queueSize)
		n.started = true
		for i := 0; i < n.workers; i++ {
			n.wg.Add(1)
			go n.workerLoop(n.jobs)
		}
	}
	jobsCh := n.jobs
	n.poolMu.Unlock()

	select {
	case jobsCh <- job:
	default:
		if n.logger != nil {
			n.logger.Warn("Email worker queue full; dropping notification email to preserve backpressure",
				slog.String("to", job.to),
				slog.String("key", job.prefKey),
			)
		}
	}
}

func (n *Notifier) workerLoop(jobsCh <-chan emailJob) {
	defer n.wg.Done()
	for job := range jobsCh {
		n.processEmailJob(job)
	}
}

func (n *Notifier) processEmailJob(job emailJob) {
	ctx, cancel := context.WithTimeout(context.Background(), n.sendTimeout)
	defer cancel()

	if err := n.mailer.SendMail(ctx, job.to, job.subject, job.bodyText, job.bodyHTML); err != nil {
		if n.logger != nil {
			n.logger.Error("Failed to deliver notification email",
				slog.String("to", job.to),
				slog.String("subject", job.subject),
				slog.String("key", job.prefKey),
				slog.Any("error", err),
			)
		}
		return
	}

	if n.auditLogger != nil {
		details := map[string]string{
			"to":      job.to,
			"subject": job.subject,
			"key":     job.prefKey,
		}
		_ = n.auditLogger.Log(ctx, nil, nil, nil, "EMAIL_DISPATCHED", "notification", job.prefKey, details, "system", "mailer")
	}
}

// Shutdown drains pending notification email jobs until workers exit or ctx expires.
func (n *Notifier) Shutdown(ctx context.Context) {
	if n == nil {
		return
	}
	n.poolMu.Lock()
	if n.closed {
		n.poolMu.Unlock()
		return
	}
	n.closed = true
	started := n.started
	if started && n.jobs != nil {
		close(n.jobs)
	}
	n.poolMu.Unlock()

	if !started {
		return
	}
	done := make(chan struct{})
	go func() {
		n.wg.Wait()
		close(done)
	}()
	select {
	case <-done:
	case <-ctx.Done():
	}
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
	if n == nil || n.mailer == nil || strings.TrimSpace(to) == "" {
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

	// 2. Enqueue email on bounded worker pool to avoid blocking caller transactions or leaking goroutines
	n.enqueue(emailJob{
		to:       to,
		prefKey:  prefKey,
		subject:  subject,
		bodyText: bodyText,
		bodyHTML: bodyHTML,
	})
}

// --- Standardized Exclusive Email Dispatchers ---

// SendPasswordReset sends a password reset email in Indonesian (Security Email: cannot be disabled).
func (n *Notifier) SendPasswordReset(ctx context.Context, to string, name string, resetURL string) {
	subject := "Atur Ulang Kata Sandi GiLabs Portal"
	text, htmlBody := RenderExclusiveEmail(ExclusiveEmailSpec{
		Preheader:      "Permintaan pengaturan ulang kata sandi akun GiLabs Portal Anda.",
		CategoryBadge:  "KEAMANAN",
		Eyebrow:        "Keamanan Akun · GiLabs Portal",
		Headline:       "Atur Ulang Kata Sandi",
		RecipientName:  name,
		RecipientEmail: to,
		IntroParagraphs: []string{
			"Kami menerima permintaan untuk mengatur ulang kata sandi akun GiLabs Portal Anda. Gunakan tombol di bawah ini untuk membuat kata sandi baru.",
		},
		MetaRows: []EmailMetaRow{
			{Label: "Akun", Value: to, Mono: true},
			{Label: "Masa Berlaku", Value: "1 Jam"},
		},
		CTALabel:   "Atur Sandi",
		CTAURL:     resetURL,
		Footnote:   "Tautan ini hanya berlaku selama 1 jam. Jika Anda tidak meminta pengaturan ulang ini, abaikan email ini dan kata sandi Anda tetap aman.",
		IsSecurity: true,
	})
	n.SendWithKey(ctx, to, PrefKeyPasswordReset, subject, text, htmlBody)
}

// SendInvite sends an organization invitation email in Indonesian (Security Email: cannot be disabled).
func (n *Notifier) SendInvite(ctx context.Context, to string, orgName string, role string, inviteURL string) {
	roleLabel := "Anggota"
	if role == RoleClientOwner {
		roleLabel = "Pemilik"
	}

	subject := fmt.Sprintf("Undangan Bergabung ke %s di GiLabs Portal", orgName)
	text, htmlBody := RenderExclusiveEmail(ExclusiveEmailSpec{
		Preheader:      fmt.Sprintf("Anda diundang bergabung ke %s sebagai %s di GiLabs Portal.", orgName, roleLabel),
		CategoryBadge:  "UNDANGAN",
		Eyebrow:        orgName + " · GiLabs Portal",
		Headline:       "Undangan Bergabung ke " + orgName,
		RecipientEmail: to,
		IntroParagraphs: []string{
			fmt.Sprintf("Anda telah diundang untuk berkolaborasi bersama ruang kerja organisasi %s sebagai %s di GiLabs Portal.", orgName, roleLabel),
		},
		MetaRows: []EmailMetaRow{
			{Label: "Organisasi", Value: orgName},
			{Label: "Peran Akses", Value: roleLabel},
			{Label: "Masa Berlaku", Value: "7 Hari"},
		},
		CTALabel:   "Terima Undangan",
		CTAURL:     inviteURL,
		Footnote:   "Tautan undangan ini berlaku selama 7 hari sejak diterbitkan.",
		IsSecurity: true,
	})
	n.SendWithKey(ctx, to, PrefKeyAuthInvite, subject, text, htmlBody)
}

// SendStaffWelcomeEmail sends an onboarding notification email to a newly registered internal staff/developer account
// without embedding plaintext passwords.
func (n *Notifier) SendStaffWelcomeEmail(ctx context.Context, to string, name string, staffRole string, loginURL string) {
	roleLabel := "Engineer / Developer"
	if staffRole == StaffRoleAdmin {
		roleLabel = "Administrator Sistem"
	}
	if strings.TrimSpace(loginURL) == "" {
		loginURL = "/login"
	}

	subject := "Akun Tim Internal GiLabs Portal Telah Dibuat"
	text, htmlBody := RenderExclusiveEmail(ExclusiveEmailSpec{
		Preheader:      fmt.Sprintf("Akun %s Anda di GiLabs Portal telah aktif.", roleLabel),
		CategoryBadge:  "AKUN STAF",
		Eyebrow:        "Tim Internal · GiLabs Portal",
		Headline:       "Selamat Bergabung di Tim GiLabs",
		RecipientName:  name,
		RecipientEmail: to,
		IntroParagraphs: []string{
			fmt.Sprintf("Administrator telah mendaftarkan akun internal Anda di GiLabs Portal dengan peran %s. Gunakan email Anda dan kata sandi yang diberikan secara terpisah untuk masuk.", roleLabel),
		},
		MetaRows: []EmailMetaRow{
			{Label: "Email Akun", Value: to, Mono: true},
			{Label: "Peran", Value: roleLabel},
		},
		CTALabel:   "Masuk ke Portal",
		CTAURL:     loginURL,
		Footnote:   "Demi keamanan, segera ubah kata sandi Anda melalui menu Pengaturan setelah berhasil masuk.",
		IsSecurity: true,
	})
	n.SendWithKey(ctx, to, PrefKeyAuthInvite, subject, text, htmlBody)
}

// SendRequestStatusUpdate notifies a recipient of a project/request status transition.
func (n *Notifier) SendRequestStatusUpdate(ctx context.Context, to string, name string, reqNumber int, title, fromStatus, toStatus, actorName, notes string) {
	subject := fmt.Sprintf("Pembaruan Status Request #%d: %s", reqNumber, title)
	meta := []EmailMetaRow{
		{Label: "Referensi", Value: fmt.Sprintf("#%d - %s", reqNumber, title), Mono: false},
		{Label: "Perubahan Status", Value: fmt.Sprintf("%s → %s", HumanizeRequestStatus(fromStatus), HumanizeRequestStatus(toStatus))},
	}
	if strings.TrimSpace(actorName) != "" {
		meta = append(meta, EmailMetaRow{Label: "Diperbarui Oleh", Value: actorName})
	}

	text, htmlBody := RenderExclusiveEmail(ExclusiveEmailSpec{
		Preheader:      fmt.Sprintf("Request #%d (%s) beralih ke %s.", reqNumber, title, HumanizeRequestStatus(toStatus)),
		CategoryBadge:  "PROJECT",
		Eyebrow:        fmt.Sprintf("Request #%d · GiLabs Portal", reqNumber),
		Headline:       title,
		RecipientName:  name,
		RecipientEmail: to,
		IntroParagraphs: []string{
			fmt.Sprintf("Status project \"%s\" (#%d) telah diperbarui dari %s menjadi %s oleh %s.", title, reqNumber, HumanizeRequestStatus(fromStatus), HumanizeRequestStatus(toStatus), actorName),
		},
		MetaRows:     meta,
		CalloutLabel: "Catatan Pembaruan",
		CalloutBody:  notes,
		CTALabel:     "Lihat Project",
		CTAURL:       "/requests",
	})
	n.SendWithKey(ctx, to, PrefKeyRequestStatus, subject, text, htmlBody)
}

// SendInvoiceCreated notifies client owners when a new subscription invoice is issued.
func (n *Notifier) SendInvoiceCreated(ctx context.Context, to string, name string, invoiceNumber string, total int64, periodStr string) {
	formattedTotal := FormatRupiahID(total)
	subject := fmt.Sprintf("Tagihan Baru Diterbitkan: %s", invoiceNumber)
	text, htmlBody := RenderExclusiveEmail(ExclusiveEmailSpec{
		Preheader:      fmt.Sprintf("Tagihan %s sebesar %s untuk periode %s telah diterbitkan.", invoiceNumber, formattedTotal, periodStr),
		CategoryBadge:  "TAGIHAN",
		Eyebrow:        "Billing & Langganan · GiLabs",
		Headline:       "Tagihan " + invoiceNumber,
		WorkspaceName:  "Tagihan Langganan",
		ReferenceCode:  invoiceNumber,
		RecipientName:  name,
		RecipientEmail: to,
		IntroParagraphs: []string{
			fmt.Sprintf("Tagihan langganan %s sebesar %s untuk periode %s telah diterbitkan dan siap ditinjau di portal.", invoiceNumber, formattedTotal, periodStr),
		},
		MetaRows: []EmailMetaRow{
			{Label: "Nomor Faktur", Value: invoiceNumber, Mono: true},
			{Label: "Periode", Value: periodStr},
			{Label: "Total Tagihan", Value: formattedTotal, Mono: true},
		},
		CTALabel: "Lihat Tagihan",
		CTAURL:   "/billing",
	})
	n.SendWithKey(ctx, to, PrefKeyInvoiceCreated, subject, text, htmlBody)
}

// SendPaymentReviewed notifies client owner when a payment is confirmed or rejected.
func (n *Notifier) SendPaymentReviewed(ctx context.Context, to string, name string, invoiceNumber string, confirmed bool, note string) {
	var subject, headline, intro, statusLabel, calloutLabel, calloutBody string
	if confirmed {
		subject = fmt.Sprintf("Pembayaran Tagihan Dikonfirmasi: %s", invoiceNumber)
		headline = "Pembayaran Dikonfirmasi"
		statusLabel = "Terkonfirmasi · Aktif"
		intro = fmt.Sprintf("Pembayaran untuk tagihan %s telah diverifikasi oleh tim keuangan GiLabs. Periode langganan organisasi Anda telah diperpanjang.", invoiceNumber)
	} else {
		subject = fmt.Sprintf("Pembayaran Tagihan Ditolak: %s", invoiceNumber)
		headline = "Verifikasi Pembayaran Memerlukan Tindak Lanjut"
		statusLabel = "Perlu Unggah Ulang"
		intro = fmt.Sprintf("Bukti pembayaran untuk tagihan %s belum dapat dikonfirmasi. Silakan unggah kembali bukti pembayaran yang sesuai melalui portal.", invoiceNumber)
		calloutLabel = "Catatan Tim Keuangan"
		calloutBody = note
	}

	text, htmlBody := RenderExclusiveEmail(ExclusiveEmailSpec{
		Preheader:       intro,
		CategoryBadge:   "PEMBAYARAN",
		Eyebrow:         "Verifikasi Pembayaran · GiLabs",
		Headline:        headline,
		RecipientName:   name,
		RecipientEmail:  to,
		IntroParagraphs: []string{intro},
		MetaRows: []EmailMetaRow{
			{Label: "Nomor Faktur", Value: invoiceNumber, Mono: true},
			{Label: "Status Verifikasi", Value: statusLabel},
		},
		CalloutLabel: calloutLabel,
		CalloutBody:  calloutBody,
		CTALabel:     "Lihat Tagihan",
		CTAURL:       "/billing",
	})
	n.SendWithKey(ctx, to, PrefKeyPaymentReviewed, subject, text, htmlBody)
}

// SendConsultationSubmitted sends a concise written-discovery receipt email to the client.
func (n *Notifier) SendConsultationSubmitted(ctx context.Context, to, recipientName, orgName, formattedNumber, businessName, consultationID string) {
	if n == nil || strings.TrimSpace(to) == "" {
		return
	}
	biz := strings.TrimSpace(businessName)
	if biz == "" {
		biz = strings.TrimSpace(orgName)
	}
	if biz == "" {
		biz = "-"
	}
	numLabel := strings.TrimSpace(formattedNumber)
	if numLabel == "" {
		numLabel = "KONSULTASI"
	}
	target := "/dashboard"
	if strings.TrimSpace(consultationID) != "" {
		target = "/consultations/" + strings.TrimSpace(consultationID)
	}

	subject := fmt.Sprintf("Formulir Konsultasi Diterima: %s", numLabel)
	text, htmlBody := RenderExclusiveEmail(ExclusiveEmailSpec{
		Preheader:      fmt.Sprintf("Formulir konsultasi %s (%s) sudah kami terima.", numLabel, biz),
		CategoryBadge:  "KONSULTASI",
		Eyebrow:        "Konsultasi Tertulis · GiLabs",
		Headline:       "Formulir Konsultasi Diterima",
		WorkspaceName:  orgName,
		ReferenceCode:  numLabel,
		RecipientName:  recipientName,
		RecipientEmail: to,
		IntroParagraphs: []string{
			"Formulir konsultasi Anda sudah kami terima. Tim akan mempelajari jawaban Anda, mengirim pertanyaan tertulis bila diperlukan, lalu menyiapkan brief untuk Anda setujui.",
		},
		MetaRows: []EmailMetaRow{
			{Label: "Nomor", Value: numLabel, Mono: true},
			{Label: "Usaha", Value: biz},
			{Label: "Langkah Berikutnya", Value: "Penyusunan Brief Tertulis"},
		},
		CTALabel: "Lihat Status",
		CTAURL:   target,
	})
	n.SendWithKey(ctx, to, PrefKeyRequestStatus, subject, text, htmlBody)
}

// SendPortalNotificationEmail renders and dispatches an exclusive email for an InAppNotification
// so both clients and engineers stay synchronized across every portal milestone.
func (n *Notifier) SendPortalNotificationEmail(ctx context.Context, recipient User, notif *InAppNotification) {
	if n == nil || notif == nil || strings.TrimSpace(recipient.Email) == "" {
		return
	}

	cat := normalizeNotificationCategory(notif.Category)
	prefKey := PrefKeyForNotification(cat, notif.Title)

	badge := "PORTAL"
	ctaLabel := "Buka Portal"
	intro := "Terdapat pembaruan baru yang memerlukan perhatian Anda di ruang kerja GiLabs Portal."

	switch cat {
	case NotifCategoryChat:
		badge = "WORKSPACE"
		ctaLabel = "Buka Chat"
		intro = "Ada pesan diskusi baru di ruang kerja project Anda."
	case NotifCategoryAsset:
		badge = "BERKAS"
		ctaLabel = "Lihat Berkas"
		intro = "Berkas atau deliverable project baru telah diunggah ke ruang kerja."
	case NotifCategoryRelease:
		badge = "RILIS"
		ctaLabel = "Lihat Rilis"
		intro = "Catatan rilis terbaru telah diterbitkan untuk organisasi Anda."
	case NotifCategoryBilling:
		badge = "TAGIHAN"
		ctaLabel = "Lihat Tagihan"
		intro = "Terdapat pembaruan status tagihan atau pembayaran langganan."
	case NotifCategoryFeedback:
		badge = "MASUKAN"
		ctaLabel = "Buka Masukan"
		intro = "Masukan pengguna baru telah diterima melalui portal."
	case NotifCategoryMaintenance:
		badge = "APLIKASI"
		ctaLabel = "Buka Aplikasi"
		intro = "Terdapat pembaruan pada pengajuan deploy atau pemeliharaan aplikasi Anda."
	case NotifCategoryRequest:
		lowerTitle := strings.ToLower(notif.Title)
		switch {
		case strings.Contains(lowerTitle, "klarifikasi"):
			badge = "KONSULTASI"
			if strings.Contains(lowerTitle, "jawaban") {
				ctaLabel = "Lihat Jawaban"
				intro = "Klien telah menjawab pertanyaan klarifikasi konsultasi."
			} else {
				ctaLabel = "Jawab Klarifikasi"
				intro = "Tim butuh beberapa detail tambahan tertulis untuk menyusun brief Anda."
			}
		case strings.Contains(lowerTitle, "brief"):
			if strings.Contains(lowerTitle, "disetujui") {
				badge = "PROJECT"
				ctaLabel = "Buka Workspace"
				intro = "Brief disetujui dan project otomatis masuk antrean."
			} else if strings.Contains(lowerTitle, "revisi") {
				badge = "KONSULTASI"
				ctaLabel = "Perbarui Brief"
				intro = "Klien meminta penyesuaian singkat pada brief."
			} else {
				badge = "KONSULTASI"
				ctaLabel = "Tinjau Brief"
				intro = "Brief proyek siap ditinjau. Setujui untuk langsung masuk antrean."
			}
		case strings.Contains(lowerTitle, "konsultasi"):
			badge = "KONSULTASI"
			ctaLabel = "Buka Konsultasi"
			intro = "Formulir konsultasi tertulis baru telah dikirim dan siap dipelajari."
		case strings.Contains(lowerTitle, "perubahan") || strings.Contains(lowerTitle, "change"):
			badge = "PERUBAHAN"
			ctaLabel = "Tinjau Perubahan"
			intro = "Terdapat pembaruan pengajuan perubahan lingkup project (Change Request)."
		default:
			badge = "PROJECT"
			ctaLabel = "Lihat Project"
			intro = "Terdapat pembaruan progres atau jadwal pengerjaan project."
		}
	}

	eyebrow := "GiLabs Portal"
	if strings.TrimSpace(notif.OrgNameSnapshot) != "" {
		eyebrow = notif.OrgNameSnapshot + " · GiLabs Portal"
	}

	var meta []EmailMetaRow
	if strings.TrimSpace(notif.OrgNameSnapshot) != "" {
		meta = append(meta, EmailMetaRow{Label: "Organisasi", Value: notif.OrgNameSnapshot})
	}
	if strings.TrimSpace(notif.ActorName) != "" {
		meta = append(meta, EmailMetaRow{Label: "Oleh", Value: notif.ActorName})
	}

	subject := notif.Title
	if strings.TrimSpace(notif.OrgNameSnapshot) != "" && strings.TrimSpace(recipient.StaffRole) != "" && !strings.Contains(subject, notif.OrgNameSnapshot) {
		subject = fmt.Sprintf("[%s] %s", notif.OrgNameSnapshot, notif.Title)
	}

	text, htmlBody := RenderExclusiveEmail(ExclusiveEmailSpec{
		Preheader:       truncateRunes(notif.BodyPreview, 120),
		CategoryBadge:   badge,
		Eyebrow:         eyebrow,
		Headline:        notif.Title,
		WorkspaceName:   notif.OrgNameSnapshot,
		ReferenceCode:   strings.ToUpper(badge),
		RecipientName:   recipient.Name,
		RecipientEmail:  recipient.Email,
		IntroParagraphs: []string{intro},
		MetaRows:        meta,
		CalloutLabel:    "Rincian",
		CalloutBody:     notif.BodyPreview,
		CTALabel:        ctaLabel,
		CTAURL:          notif.TargetURL,
		Timestamp:       notif.UpdatedAt,
	})

	n.SendWithKey(ctx, recipient.Email, prefKey, subject, text, htmlBody)
}
