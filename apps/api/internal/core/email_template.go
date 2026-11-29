package core

import (
	"fmt"
	"html"
	"os"
	"strconv"
	"strings"
	"time"
)

// EmailMetaRow represents a structured numbered key-value row inside the editorial information table.
type EmailMetaRow struct {
	Label string
	Value string
	Mono  bool
}

// ExclusiveEmailSpec defines the semantic content for a concise Swiss-editorial GiLabs email.
type ExclusiveEmailSpec struct {
	Preheader       string
	CategoryBadge   string
	Eyebrow         string
	Headline        string
	HeroLine1       string
	HeroLine2       string
	HeroLine3       string
	StatusLabel     string
	WorkspaceName   string
	ReferenceCode   string
	RecipientName   string
	RecipientEmail  string
	IntroParagraphs []string
	MetaRows        []EmailMetaRow
	CalloutLabel    string
	CalloutBody     string
	CTALabel        string
	CTAURL          string
	Footnote        string
	IsSecurity      bool
	Timestamp       time.Time
}

var jakartaTZ = func() *time.Location {
	loc, err := time.LoadLocation("Asia/Jakarta")
	if err != nil {
		return time.FixedZone("WIB", 7*3600)
	}
	return loc
}()

var indonesianMonthsShort = [...]string{
	"", "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
	"Jul", "Agu", "Sep", "Okt", "Nov", "Des",
}

// FormatJakartaTimestamp formats a UTC/any timestamp into Indonesian WIB editorial format.
func FormatJakartaTimestamp(t time.Time) string {
	if t.IsZero() {
		t = time.Now().UTC()
	}
	jt := t.In(jakartaTZ)
	month := indonesianMonthsShort[int(jt.Month())]
	return fmt.Sprintf("%02d %s %d · %02d:%02d WIB", jt.Day(), month, jt.Year(), jt.Hour(), jt.Minute())
}

// FormatEditorialDate formats a timestamp into Swiss editorial date format (e.g. "2026 - 11.28").
func FormatEditorialDate(t time.Time) string {
	if t.IsZero() {
		t = time.Now().UTC()
	}
	jt := t.In(jakartaTZ)
	return fmt.Sprintf("%04d - %02d.%02d", jt.Year(), int(jt.Month()), jt.Day())
}

// FormatRupiahID formats a BIGINT Rupiah amount with dot thousand separators (e.g. Rp7.500.000) without floats.
func FormatRupiahID(amount int64) string {
	neg := amount < 0
	if neg {
		amount = -amount
	}
	raw := strconv.FormatInt(amount, 10)
	n := len(raw)
	if n <= 3 {
		if neg {
			return "-Rp" + raw
		}
		return "Rp" + raw
	}
	var b strings.Builder
	if neg {
		b.WriteString("-Rp")
	} else {
		b.WriteString("Rp")
	}
	rem := n % 3
	if rem > 0 {
		b.WriteString(raw[:rem])
		if n > rem {
			b.WriteByte('.')
		}
	}
	for i := rem; i < n; i += 3 {
		b.WriteString(raw[i : i+3])
		if i+3 < n {
			b.WriteByte('.')
		}
	}
	return b.String()
}

// ResolvePortalURL resolves a relative portal path or absolute URL safely against APP_BASE_URL.
func ResolvePortalURL(target string) string {
	base := strings.TrimRight(strings.TrimSpace(os.Getenv("APP_BASE_URL")), "/")
	if base == "" {
		base = "https://app.gilabs.id"
	}
	trimmed := strings.TrimSpace(target)
	if trimmed == "" {
		return base + "/dashboard"
	}
	lower := strings.ToLower(trimmed)
	if strings.HasPrefix(lower, "https://") || strings.HasPrefix(lower, "http://") {
		return trimmed
	}
	if strings.Contains(lower, ":") && !strings.HasPrefix(trimmed, "/") {
		return base + "/dashboard"
	}
	if !strings.HasPrefix(trimmed, "/") {
		trimmed = "/" + trimmed
	}
	return base + trimmed
}

// HumanizeRequestStatus maps internal status slugs to clean Indonesian labels.
func HumanizeRequestStatus(status string) string {
	switch strings.ToLower(strings.TrimSpace(status)) {
	case "inbox":
		return "Kotak Masuk"
	case "planned":
		return "Terencana"
	case "active":
		return "Sedang Dikerjakan"
	case "in_review":
		return "Menunggu Tinjauan"
	case "done":
		return "Selesai"
	case "cancelled":
		return "Dibatalkan"
	default:
		return strings.TrimSpace(status)
	}
}

func escapeMultilineHTML(s string) string {
	escaped := html.EscapeString(strings.TrimSpace(s))
	escaped = strings.ReplaceAll(escaped, "\r\n", "\n")
	return strings.ReplaceAll(escaped, "\n", "<br>")
}

func defaultHeroHeader(badge, headline string) (string, string, string) {
	lowerH := strings.ToLower(headline)
	switch strings.ToUpper(strings.TrimSpace(badge)) {
	case "KONSULTASI":
		if strings.Contains(lowerH, "brief") {
			return "SIAP", "DITINJAU", "BRIEF SIAP"
		}
		if strings.Contains(lowerH, "klarifikasi") {
			return "PERLU", "KLARIFIKASI", "PERLU JAWABAN"
		}
		if strings.Contains(lowerH, "diterima") {
			return "FORMULIR", "DITERIMA", "TERKIRIM"
		}
		return "KONSULTASI", "TERTULIS", "MENUNGGU TINDAKAN"
	case "PERUBAHAN":
		return "USULAN", "PERUBAHAN", "PERLU TINJAUAN"
	case "WORKSPACE":
		return "PESAN", "BARU", "BELUM DIBACA"
	case "BERKAS":
		return "BERKAS", "BARU", "TERSEDIA"
	case "RILIS":
		return "CATATAN", "RILIS", "DITERBITKAN"
	case "TAGIHAN":
		return "TAGIHAN", "BARU", "MENUNGGU BAYAR"
	case "PEMBAYARAN":
		if strings.Contains(lowerH, "dikonfirmasi") {
			return "PEMBAYARAN", "DIKONFIRMASI", "TERKONFIRMASI"
		}
		return "VERIFIKASI", "PEMBAYARAN", "PERLU TINDAKAN"
	case "UNDANGAN":
		return "UNDANGAN", "TIM", "AKTIF 7 HARI"
	case "KEAMANAN":
		return "ATUR ULANG", "SANDI", "VERIFIKASI AKUN"
	case "MASUKAN":
		return "MASUKAN", "BARU", "DITERIMA"
	default:
		if strings.Contains(lowerH, "fitur selesai") {
			return "FITUR", "SELESAI", "SELESAI"
		}
		return "UPDATE", "PROJECT", "PEMBARUAN AKTIF"
	}
}

// RenderExclusiveEmail produces a crisp, concise Swiss-editorial monochrome HTML email
// with clear typography (>= 12px minimum) and plain-text fallback.
func RenderExclusiveEmail(spec ExclusiveEmailSpec) (string, string) {
	badge := strings.ToUpper(strings.TrimSpace(spec.CategoryBadge))
	if badge == "" {
		badge = "PORTAL"
	}
	headline := strings.TrimSpace(spec.Headline)
	if headline == "" {
		headline = "Pembaruan GiLabs Portal"
	}
	preheader := strings.TrimSpace(spec.Preheader)
	if preheader == "" {
		if len(spec.IntroParagraphs) > 0 {
			preheader = truncateRunes(spec.IntroParagraphs[0], 120)
		} else {
			preheader = headline
		}
	}

	h1, h2, defStatus := defaultHeroHeader(badge, headline)
	if strings.TrimSpace(spec.HeroLine1) != "" {
		h1 = strings.ToUpper(strings.TrimSpace(spec.HeroLine1))
	}
	if strings.TrimSpace(spec.HeroLine2) != "" {
		h2 = strings.ToUpper(strings.TrimSpace(spec.HeroLine2))
	}
	statusLabel := strings.ToUpper(strings.TrimSpace(spec.StatusLabel))
	if statusLabel == "" {
		statusLabel = defStatus
	}

	ctaLabel := strings.TrimSpace(spec.CTALabel)
	ctaURL := ""
	if ctaLabel != "" {
		ctaURL = ResolvePortalURL(spec.CTAURL)
	}
	accountPrefsURL := ResolvePortalURL("/account")
	ts := spec.Timestamp
	if ts.IsZero() {
		ts = time.Now().UTC()
	}
	timestampLabel := FormatJakartaTimestamp(ts)
	editorialDate := FormatEditorialDate(ts)
	yearStr := strconv.Itoa(ts.In(jakartaTZ).Year())

	var validMeta []EmailMetaRow
	for _, r := range spec.MetaRows {
		if strings.TrimSpace(r.Label) != "" && strings.TrimSpace(r.Value) != "" {
			validMeta = append(validMeta, EmailMetaRow{
				Label: strings.TrimSpace(r.Label),
				Value: strings.TrimSpace(r.Value),
				Mono:  r.Mono,
			})
		}
	}
	if strings.TrimSpace(spec.CalloutBody) != "" {
		label := strings.TrimSpace(spec.CalloutLabel)
		if label == "" {
			label = "Rincian"
		}
		validMeta = append(validMeta, EmailMetaRow{
			Label: label,
			Value: strings.TrimSpace(spec.CalloutBody),
			Mono:  false,
		})
	}

	// 1. Plain-text fallback
	var txt strings.Builder
	nameTrimmed := strings.TrimSpace(spec.RecipientName)
	if nameTrimmed != "" {
		fmt.Fprintf(&txt, "Halo %s,\n\n", nameTrimmed)
	} else {
		txt.WriteString("Halo,\n\n")
	}
	fmt.Fprintf(&txt, "[%s] %s\n\n", badge, headline)

	for _, p := range spec.IntroParagraphs {
		trimmed := strings.TrimSpace(p)
		if trimmed != "" {
			txt.WriteString(trimmed)
			txt.WriteString("\n\n")
		}
	}

	if len(validMeta) > 0 {
		for i, r := range validMeta {
			fmt.Fprintf(&txt, "%02d. %s: %s\n", i+1, r.Label, r.Value)
		}
		txt.WriteString("\n")
	}

	if ctaLabel != "" && ctaURL != "" {
		fmt.Fprintf(&txt, "%s: %s\n\n", ctaLabel, ctaURL)
	}

	if strings.TrimSpace(spec.Footnote) != "" {
		txt.WriteString(strings.TrimSpace(spec.Footnote))
		txt.WriteString("\n\n")
	}

	txt.WriteString("Salam,\nTim GiLabs\n\n---\n")
	fmt.Fprintf(&txt, "GiLabs · %s\n", timestampLabel)
	if !spec.IsSecurity {
		fmt.Fprintf(&txt, "Pengaturan Notifikasi: %s\n", accountPrefsURL)
	}

	// 2. Concise Swiss-Editorial HTML (all typography >= 12px, bold legible numbering, zero fluff)
	var hb strings.Builder
	hb.WriteString(`<!DOCTYPE html>
<html lang="id" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>`)
	hb.WriteString(html.EscapeString(headline))
	hb.WriteString(` | GiLabs</title>
<style>
:root { color-scheme: light dark; supported-color-schemes: light dark; }
p { margin: 0 0 12px 0; }
@media only screen and (max-width: 620px) {
  .gi-outer { padding: 16px 8px !important; }
  .gi-px { padding-left: 20px !important; padding-right: 20px !important; }
  .gi-hero-title { font-size: 34px !important; letter-spacing: -1.5px !important; }
}
</style>
</head>
<body style="margin:0;padding:0;background:#eaeaea;font-family:Arial,Helvetica,sans-serif;color:#111111;-webkit-font-smoothing:antialiased;">

<div style="display:none;font-size:1px;color:#eaeaea;line-height:1px;max-height:0;overflow:hidden;mso-hide:all;">`)
	hb.WriteString(html.EscapeString(preheader))
	hb.WriteString(`&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>

<table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation" style="background:#eaeaea;">
<tr>
<td align="center" class="gi-outer" style="padding:36px 12px;">

<table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation" style="max-width:600px;background:#ffffff;">

<!-- TOP BAR -->
<tr>
<td class="gi-px" style="padding:24px 34px;border-bottom:1px solid #e5e5e5;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation">
<tr>
<td align="left" valign="middle">
<span style="font-size:22px;font-weight:900;letter-spacing:-1.4px;color:#111111;">GiLabs</span>
</td>
<td align="right" valign="middle">
<span style="font-size:12px;letter-spacing:1.4px;font-weight:700;color:#555555;text-transform:uppercase;">`)
	hb.WriteString(html.EscapeString(badge))
	hb.WriteString(`</span>
</td>
</tr>
</table>
</td>
</tr>

<!-- COMPACT EDITORIAL HERO -->
<tr>
<td class="gi-px" style="padding:30px 34px 0;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation">
<tr>
<td align="left">
<span style="font-size:12px;letter-spacing:1px;font-weight:700;color:#555555;text-transform:uppercase;">&#9679; `)
	hb.WriteString(html.EscapeString(statusLabel))
	hb.WriteString(`</span>
</td>
<td align="right">
<span style="font-size:12px;letter-spacing:0.6px;color:#666666;">`)
	hb.WriteString(html.EscapeString(editorialDate))
	hb.WriteString(`</span>
</td>
</tr>
</table>

<h1 class="gi-hero-title" style="margin:18px 0 18px;font-size:44px;line-height:0.98;letter-spacing:-2px;font-weight:900;color:#111111;">`)
	hb.WriteString(html.EscapeString(h1))
	hb.WriteString(` <span style="color:#9a9a9a;">`)
	hb.WriteString(html.EscapeString(h2))
	hb.WriteString(`</span>.</h1>

<table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation">
<tr>
<td width="72%" height="3" bgcolor="#111111" style="background:#111111;"></td>
<td width="28%" height="3" bgcolor="#e5e5e5" style="background:#e5e5e5;"></td>
</tr>
</table>
</td>
</tr>

<!-- CONCISE MESSAGE -->
<tr>
<td class="gi-px" style="padding:26px 34px 20px;">
<h2 style="margin:0 0 10px;font-size:20px;line-height:1.3;letter-spacing:-0.4px;color:#111111;font-weight:700;">`)
	hb.WriteString(html.EscapeString(headline))
	hb.WriteString(`</h2>

<div style="font-size:14px;line-height:22px;color:#444444;">`)
	if nameTrimmed != "" {
		hb.WriteString("<p>Halo <strong>")
		hb.WriteString(html.EscapeString(nameTrimmed))
		hb.WriteString("</strong>,</p>")
	} else {
		hb.WriteString("<p>Halo,</p>")
	}
	for _, p := range spec.IntroParagraphs {
		if strings.TrimSpace(p) == "" {
			continue
		}
		hb.WriteString("<p>")
		hb.WriteString(escapeMultilineHTML(p))
		hb.WriteString("</p>")
	}
	hb.WriteString(`</div>
</td>
</tr>`)

	// NUMBERED INFORMATION TABLE (Clear 14px bold numbers + 12px labels + 15px values)
	if len(validMeta) > 0 {
		hb.WriteString(`
<tr>
<td class="gi-px" style="padding:4px 34px 0;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-top:2px solid #111111;">`)
		for i, r := range validMeta {
			valFont := ""
			if r.Mono {
				valFont = "font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;"
			}
			hb.WriteString(`
<tr>
<td width="44" valign="top" style="padding:14px 0;border-bottom:1px solid #e8e8e8;">
<span style="font-size:14px;font-weight:800;letter-spacing:0.4px;color:#111111;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;">`)
			hb.WriteString(fmt.Sprintf("%02d", i+1))
			hb.WriteString(`</span>
</td>
<td valign="top" style="padding:14px 0;border-bottom:1px solid #e8e8e8;">
<div style="font-size:12px;font-weight:700;letter-spacing:0.8px;color:#555555;text-transform:uppercase;">`)
			hb.WriteString(html.EscapeString(r.Label))
			hb.WriteString(`</div>
<div style="margin-top:4px;font-size:15px;line-height:22px;font-weight:600;color:#111111;`)
			hb.WriteString(valFont)
			hb.WriteString(`">`)
			hb.WriteString(escapeMultilineHTML(r.Value))
			hb.WriteString(`</div>
</td>
</tr>`)
		}
		hb.WriteString(`
</table>
</td>
</tr>`)
	}

	// DIRECT CTA BUTTON
	if ctaLabel != "" && ctaURL != "" {
		escapedURL := html.EscapeString(ctaURL)
		hb.WriteString(`
<tr>
<td class="gi-px" style="padding:26px 34px 8px;">
<table cellpadding="0" cellspacing="0" border="0" role="presentation">
<tr>
<td bgcolor="#111111" style="background:#111111;">
<a href="`)
		hb.WriteString(escapedURL)
		hb.WriteString(`" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 24px;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;">`)
		hb.WriteString(html.EscapeString(ctaLabel))
		hb.WriteString(` &nbsp;&#8599;</a>
</td>
</tr>
</table>`)
		if strings.TrimSpace(spec.Footnote) != "" {
			hb.WriteString(`<p style="margin:14px 0 0;font-size:12px;line-height:20px;color:#666666;">`)
			hb.WriteString(escapeMultilineHTML(spec.Footnote))
			hb.WriteString(`</p>`)
		}
		hb.WriteString(`
</td>
</tr>`)
	} else if strings.TrimSpace(spec.Footnote) != "" {
		hb.WriteString(`
<tr>
<td class="gi-px" style="padding:16px 34px 8px;">
<p style="margin:0;font-size:12px;line-height:20px;color:#666666;">`)
		hb.WriteString(escapeMultilineHTML(spec.Footnote))
		hb.WriteString(`</p>
</td>
</tr>`)
	}

	// COMPACT SIGNATURE
	hb.WriteString(`
<tr>
<td class="gi-px" style="padding:22px 34px 28px;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation">
<tr>
<td valign="bottom" style="font-size:14px;line-height:22px;color:#111111;font-weight:700;">
<p style="margin:0;">Salam,<br>Tim GiLabs</p>
</td>
<td align="right" valign="bottom">
<span style="font-size:26px;font-weight:900;letter-spacing:-1.6px;color:#e5e5e5;">GL.</span>
</td>
</tr>
</table>
</td>
</tr>

<!-- COMPACT BLACK FOOTER -->
<tr>
<td class="gi-px" style="background:#111111;padding:24px 34px;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation">
<tr>
<td valign="middle">
<span style="font-size:17px;font-weight:900;letter-spacing:-1px;color:#ffffff;">GiLabs</span>
</td>
<td align="right" valign="middle">
<span style="font-size:12px;color:#aaaaaa;">`)
	hb.WriteString(html.EscapeString(timestampLabel))
	hb.WriteString(`</span>
</td>
</tr>
</table>

<div style="margin-top:14px;padding-top:14px;border-top:1px solid #2e2e2e;font-size:12px;line-height:20px;color:#aaaaaa;">`)
	if strings.TrimSpace(spec.RecipientEmail) != "" {
		hb.WriteString(html.EscapeString(strings.TrimSpace(spec.RecipientEmail)))
		hb.WriteString(` &nbsp;&middot;&nbsp; `)
	}
	if spec.IsSecurity {
		hb.WriteString(`Notifikasi keamanan akun wajib`)
	} else {
		hb.WriteString(`<a href="`)
		hb.WriteString(html.EscapeString(accountPrefsURL))
		hb.WriteString(`" target="_blank" rel="noopener noreferrer" style="color:#ffffff;text-decoration:underline;">Pengaturan Notifikasi</a>`)
	}
	hb.WriteString(`
</div>
<div style="margin-top:10px;font-size:12px;color:#777777;">&copy; `)
	hb.WriteString(html.EscapeString(yearStr))
	hb.WriteString(` GiLabs</div>
</td>
</tr>

</table>
</td>
</tr>
</table>
</body>
</html>`)

	return strings.TrimSpace(txt.String()), hb.String()
}
