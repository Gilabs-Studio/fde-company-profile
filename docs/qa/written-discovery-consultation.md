# Rencana Uji QA: Formulir Konsultasi Proyek (Discovery Tertulis) & Respons Ringkas

Dokumen ini mencatat rencana pengujian sebelum implementasi dan hasil verifikasi akhir untuk fitur Formulir Konsultasi Proyek GiLabs (Discovery Tertulis), penghapusan ketergantungan link meeting, penyederhanaan respons staf/klien, serta pembaruan email notifikasi.

---

## 1. Modern Web Guidance Checklist
Berdasarkan panduan `modern-web-guidance` yang diambil sebelum implementasi (`forms`, `validate-input-after-interaction`, `accessible-error-announcement`, `progress`, `brand-consistent-forms`):
- **`forms`**:
  - Kontrol dibungkus `<form noValidate>` dengan `<fieldset>`/`<legend>` dan `name` pada tiap kontrol.
  - Pilihan tunggal 2-5 opsi menggunakan `<input type="radio">` terlihat; 6+ opsi menggunakan `<select>`; multi-pilih menggunakan `<input type="checkbox">`.
  - Input numerik memakai `type="text" inputMode="numeric"` (menghindari spinner dan hilangnya nol di depan); URL memakai `autoCorrect="off" autoCapitalize="none" spellCheck={false}`.
  - Navigasi langkah multi-tahap (A-L) hanya merender panel langkah aktif agar langkah non-aktif tidak masuk ke urutan `Tab` / pohon aksesibilitas, dengan indikator `aria-current="step"` dan pemindahan fokus ke judul langkah saat berpindah langkah.
- **`validate-input-after-interaction` & `accessible-error-announcement`**:
  - `aria-invalid="false"` disetel sejak awal; `aria-invalid="true"` dan tautan `aria-describedby` ke pesan error hanya aktif setelah `blur` atau percobaan `submit` yang gagal.
  - Satu polite live region (`role="status"` / `aria-live="polite"`) mengumumkan error validasi tanpa mencuri fokus saat mengetik.
  - Tombol kirim tidak diblokir untuk validasi; saat gagal kirim di Langkah L, fokus langsung diarahkan ke ringkasan error / field wajib pertama yang kosong dengan lompatan langkah otomatis.
- **`progress`**:
  - Progres langkah memakai elemen semantik `<progress class="discovery-progress" max={12} value={...}>` dengan `appearance: none`, `overflow: clip`, serta rule terpisah untuk `::-webkit-progress-bar`, `::-webkit-progress-value`, dan `::-moz-progress-bar`.
- **`brand-consistent-forms`**:
  - Kontrol radio dan checkbox asli diberi warna merek melalui kelas semantik `accent-primary`, menghindari custom control yang merusak keyboard/AT.

---

## 2. Cakupan Uji Backend (Go)

| ID | Kasus Uji | Target | Status |
| :--- | :--- | :--- | :--- |
| BE-01 | Upload PDF (`%PDF-`) diterima saat `allowArchive=false` untuk `client_reference`, sedangkan `.zip`/`.html`/`.svg` tetap ditolak | `apps/api/internal/platform/storage/storage_test.go` (`TestInspectAndSanitizeUpload_AllowsPDFWithoutArchive`) | PASS |
| BE-02 | Pembuatan & autosave draf konsultasi (`status='draft'`) tidak mengonsumsi kuota bulanan dan tidak mengirim notifikasi ke staf | `apps/api/internal/modules/backlog/backlog_test.go` (`TestWrittenDiscoveryDraftSubmitClarifyAndConvert`) | PASS |
| BE-03 | Pengiriman formulir discovery (`POST /consultations/:id/submit`) memvalidasi 10 field wajib, menyinkronkan ringkasan masalah, mengunci kuota per slot aktif, dan mengirim email konfirmasi ke klien + notifikasi staf | `apps/api/internal/modules/backlog/backlog_test.go` (`TestWrittenDiscoveryDraftSubmitClarifyAndConvert`) | PASS |
| BE-04 | Putaran klarifikasi tertulis (`POST /staff/consultations/:id/clarify` & `POST /consultations/:id/clarify`) dibatasi maksimal 2 putaran (`ErrConsultationMaxClarifications`) | `apps/api/internal/modules/backlog/backlog_test.go` (`TestWrittenDiscoveryDraftSubmitClarifyAndConvert`) | PASS |
| BE-05 | Penyusunan brief ringkas (`SubmitBrief`) & persetujuan klien mengonversi konsultasi menjadi project `planned` (`origin='consultation'`) dengan konteks formulir asli tetap tersimpan | `apps/api/internal/modules/backlog/backlog_test.go` (`TestWrittenDiscoveryDraftSubmitClarifyAndConvert`) | PASS |
| BE-06 | Isolasi tenant mengembalikan 404 (`ErrConsultationNotFound`) untuk akses lintas organisasi | `apps/api/internal/modules/backlog/backlog_test.go` (`TestWrittenDiscoveryDraftSubmitClarifyAndConvert`) | PASS |
| BE-07 | Template email konfirmasi konsultasi, klarifikasi, dan brief siap bersifat singkat, jelas, bebas tautan meeting, dan lolos sanitasi HTML | `apps/api/internal/core/notify_test.go` (`TestConsultationEmails_ConciseWithoutMeetLinks`) | PASS |

---

## 3. Cakupan Uji Frontend, Live API, & Visual

| ID | Kasus Uji | Target | Status |
| :--- | :--- | :--- | :--- |
| FE-01 | Formulir Discovery 12 langkah (A-L): peringatan keamanan di awal, navigasi bebas antar langkah, opsi "Belum tahu", batas maks 5 proses di Langkah D, modul industri kondisional di akhir Langkah D, lompatan ke field wajib saat submit | `apps/web/src/features/requests/components/__tests__/DiscoveryConsultationForm.test.tsx` | PASS (1/1) |
| FE-02 | Penyederhanaan `StaffInboxHub`: tanpa field jadwal/link meeting, ringkasan jawaban discovery, 2 tab respons (`Susun Brief` ringkas & `Tanya Klarifikasi` maks 2 putaran) | `apps/web/src/features/requests/components/__tests__/StaffInboxHub.test.tsx` | PASS (1/1) |
| FE-03 | Typecheck, Vitest full run, dan Next.js production build | `pnpm --filter web typecheck`, `test:run`, `build` | PASS (`tsc --noEmit` 0 error; 28/28 file, 105/105 test; 29/29 route) |
| QA-01 | Pemindai batas arsitektur & CSS semantik serta verifikasi penghapusan modul `backlog` | `pnpm check:semantic-css`, `check:boundaries`, `verify:module-removal backlog` | PASS (0 pelanggaran; modul `backlog` bersih dihapus -> Go all ok, Vitest 20/20 file 77/77 test, Next build 25/25 route) |
| QA-02 | Pengujian API langsung end-to-end pada biner Go terbaru (`18086`) + Bruno suite | `POST /assets` (PDF), `/consultations/draft`, `/submit`, `/staff/consultations/:id/clarify`, `/consultations/:id/clarify`, `/brief`, `/approve` | PASS (E2E penuh lulus; catatan: `pnpm qa:api` gagal di koleksi pra-eksis `backlog`/`maintenance` 403 karena akun seed `staff@gilabs.id` ber-role `staff_admin` sejak pemisahan peran commit `50659a3`) |
| QA-03 | Verifikasi visual Chrome DevTools MCP (`375px`, `768px`, `1280px` mode terang & gelap) + 0 console/page error | `/consultations/new` & `/dashboard` (client + `staff_engineer`) | PASS (0 console errors/warnings; `overflowX: false` di `375px`, `768px`, `1280px`; bukti visual: `docs/qa/evidence/written-discovery/consult-new-1280-light.jpg`, `docs/qa/evidence/written-discovery/consult-new-375-dark.jpg`) |
