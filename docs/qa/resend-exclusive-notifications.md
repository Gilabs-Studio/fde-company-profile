# Rencana & Laporan QA: Integrasi Notifikasi Resend Cerdas & Template HTML Email Eksklusif

## 1. Temuan Audit ("Ada yang Aneh")
1. **Arsitektur Notifikasi Terbelah (*Split-Brain*)**:
   - `EmitNotificationToOrgMembers` dan `EmitNotificationToStaff` di `apps/api/internal/core/notifications.go` hanya menyimpan baris di `core_notifications` dan mengirim SSE, tanpa pernah memanggil `Notifier` / `ResendMailer`.
   - Akibatnya, **engineer/staf tidak pernah menerima email sama sekali** ketika klien mengajukan project baru, sesi konsultasi, revisi/persetujuan brief, *Change Request*, unggah bukti bayar, unggah aset, masukan, maupun pesan chat.
   - Klien juga tidak menerima email pada alur baru seperti konfirmasi estimasi, penyelesaian fitur roadmap, penjadwalan konsultasi, brief siap ditinjau, hasil *Change Request*, maupun konfirmasi/penolakan pembayaran.
2. **Dead Code & Self-Emailing**:
   - `Notifier.SendPaymentReviewed` di `core/notify.go` tidak pernah dipanggil di `billing/service.go` (`ConfirmPayment` & `RejectPayment`).
   - Pada `backlog/service.go` (`TransitionStatus`), saat klien sendiri menekan revisi/selesai pada project `in_review`, sistem justru mengirim email ke klien sendiri (`req.RequestedBy`) alih-alih ke engineer, memakai HTML mentah `<p>` tanpa *HTML escaping*.
3. **Identitas Pengirim Salah di `.env`**:
   - `RESEND_FROM_EMAIL` di `apps/api/.env` berisi `Salesview <noreply@gilabs.id>`, bukan `GiLabs Portal <noreply@gilabs.id>`.
4. **Risiko Spam Chat & Bounce Akun Seed (`@example.com`)**:
   - Mengirim setiap balon chat ke Resend akan memicu puluhan email beruntun dalam hitungan menit. Solusi: gunakan *edge-triggered unread group* (kirim Resend hanya saat grup chat berubah dari `0` menjadi `1` belum dibaca, dan diam selama pesan sebelumnya belum dibuka di portal).
   - Akun seed lokal (`admin@example.com`, `engineer@example.com`, `owner@example.com`, `member@example.com`) dilindungi agar tidak ditembak ke endpoint produksi `https://api.resend.com` (mencegah penalti *bounce rate* domain `gilabs.id`).

## 2. Pedoman Modern Web Guidance & Standar HTML Email
Berdasarkan hasil pencarian & pembacaan `modern-web-guidance` (`html`, `color`, `dark-mode`) serta pedoman klien email (Gmail, Apple Mail, Outlook):
- Gunakan `<!DOCTYPE html>` dan `<html lang="id">` beserta `<meta name="viewport" content="width=device-width, initial-scale=1.0">`.
- Deklarasikan `<meta name="color-scheme" content="light dark">` dan `:root { color-scheme: light dark; }` dengan fallback `@media (prefers-color-scheme: dark)` serta inline hex eksplisit pada seluruh sel tabel (`role="presentation"`).
- Jaga kontras teks >= 4.5:1 (tinta `#101010` di atas `#FFFFFF` pada mode terang; `#F3F5F7` di atas `#161617` pada mode gelap), serta jangan mengandalkan warna semata untuk status (sertakan label teks kategori/status eksplisit).
- Escape seluruh input dinamis dengan `html.EscapeString`, format nominal uang `BIGINT` ke format Rupiah bertitik (`Rp7.500.000`), dan batasi CTA maksimal 2 kata (`Buka Portal`, `Lihat Project`, `Tinjau Brief`, `Buka Chat`, `Lihat Tagihan`, `Lihat Rilis`, `Atur Sandi`, `Terima Undangan`) dengan tinggi sentuh >= 44px.

## 3. Matriks Skenario Pengujian & Hasil Akhir
- [x] **Unit Test Template Eksklusif (`core/notify_test.go`)** - **LULUS**:
  - Struktur HTML5 valid (`<!DOCTYPE html>`, `lang="id"`, `color-scheme`, hidden preheader, tabel `role="presentation"`, kartu metadata terstruktur, CTA `<= 2` kata, tanda tangan `Salam,<br>Tim GiLabs`).
  - Anti-XSS: karakter berbahaya `<script>xss</script>` & `<img src=x onerror=alert(1)>` pada judul/catatan di-escape penuh, dan skema `javascript:` pada URL otomatis ditolak ke `/dashboard`.
  - Format Rupiah `BIGINT` (`7500000` -> `Rp7.500.000`, `125000000` -> `Rp125.000.000`).
- [x] **Integrasi Dispatch & Anti-Spam (`core/notifications_test.go`)** - **LULUS**:
  - `EmitNotificationToStaff` mengirim email Resend ke engineer saat project/konsultasi/CR masuk dengan awalan `[Nama Organisasi]`.
  - `EmitNotificationToOrgMembers` mengirim email Resend ke klien saat estimasi/brief/fitur diperbarui.
  - Burst 3 pesan chat berturut-turut pada grup belum dibaca hanya mengirim **1 email** (*edge-triggered*); setelah ditandai dibaca (`read-group`), pesan berikutnya kembali mengirim 1 email baru.
  - Menonaktifkan preferensi `workspace_chat` atau `request_status` menghentikan email kategori terkait tanpa memblokir email keamanan (`password_reset`, `auth_invite`).
  - Perlindungan domain dummy `@example.com` pada target `https://api.resend.com` tanpa mengganggu mock test server lokal.
- [x] **Regresi Penuh Backend, Frontend & Bruno API** - **LULUS**:
  - `go test -count=1 ./...` - Seluruh package (`core`, `backlog`, `billing`, `delivery`, `workspace`, `platform/*`) lulus.
  - `pnpm --filter web typecheck`, `pnpm --filter web test:run` (`25/25` file), `pnpm --filter web build` - Lulus.
  - `pnpm check:semantic-css`, `pnpm check:boundaries`, `node scripts/verify-module-removal.mjs backlog` - Lulus.
  - Koleksi Bruno API - **55/55 request lulus (183/183 assertions)**.
