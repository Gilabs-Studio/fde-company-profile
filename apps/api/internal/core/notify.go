package core

import (
	"context"
	"fmt"
	"log/slog"
	"net/smtp"
	"strings"
)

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
	m.logger.Info("📧 [MAIL DISPATCHED]",
		slog.String("to", to),
		slog.String("subject", subject),
		slog.String("body", strings.TrimSpace(bodyText)),
	)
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

// Notifier safely dispatches email notifications. Errors are logged and do not fail caller transactions.
type Notifier struct {
	mailer Mailer
	logger *slog.Logger
}

// NewNotifier creates a new Notifier.
func NewNotifier(mailer Mailer, logger *slog.Logger) *Notifier {
	return &Notifier{mailer: mailer, logger: logger}
}

// Send dispatches an email notification safely.
func (n *Notifier) Send(ctx context.Context, to string, subject string, bodyText string, bodyHTML string) {
	if n.mailer == nil {
		return
	}

	go func() {
		if err := n.mailer.SendMail(context.Background(), to, subject, bodyText, bodyHTML); err != nil {
			if n.logger != nil {
				n.logger.Error("Failed to deliver notification email",
					slog.String("to", to),
					slog.String("subject", subject),
					slog.Any("error", err),
				)
			}
		}
	}()
}

// SendPasswordReset sends a password reset email in Indonesian.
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
	n.Send(ctx, to, subject, text, html)
}

// SendInvite sends an organization invitation email in Indonesian.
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
	n.Send(ctx, to, subject, text, html)
}
