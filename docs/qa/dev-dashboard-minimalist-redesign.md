# Rencana & Hasil Uji: Redesign Minimalis Dashboard Dev (Staff)

Dokumen ini mencatat rencana pengujian dan verifikasi untuk redesign UI Developer/Staff (`/dashboard`) agar minimalis: menampilkan notifikasi approval di awal, daftar klien berbayar prioritas berurutan menurut sisa waktu langganan, serta progress bar 5 bagian.

## Modern Web Guidance yang Diterapkan
* `progress`: Menggunakan semantik `role="progressbar"` dengan `aria-valuemin="0"`, `aria-valuemax="5"`, `aria-valuenow`, dan `aria-valuetext` yang jelas untuk progress bar 5 segmen, tanpa `tabindex` pada elemen non-interaktif dan menjaga kontras segmen aktif/kosong.
* `content-first-noise-reduction`: Meminimalkan elemen pengganggu pada layar awal Staff dengan mengganti dropdown panjang 50 organisasi di sidebar menjadi daftar klien terurut dan membungkus organisasi yang belum aktif di dalam disclosure native `<details>`.
* `accessibility`: Mengaitkan input catatan penolakan inline dengan `<label>` tersembunyi (`sr-only`), memastikan seluruh target sentuh minimal 44px pada perangkat mobile, serta memakai daftar terurut `<ol>` untuk prioritas klien aktif.

## Skenario Uji

### 1. Backend (`apps/api/internal/modules/billing`)
* `ComputeSubscriptionProgress`: Menghitung `days_remaining`, `total_days`, `progress_segments` (1..5 untuk status `active`), `expired` (0 segmen) jika melewati `current_period_end`, serta `0` segmen untuk `pending` dan `none`.
* `GET /api/v1/staff/billing/clients`: Mengurutkan organisasi aktif berbayar terlebih dahulu berdasarkan sisa waktu tersingkat (`current_period_end ASC`, tie-break `price_idr DESC`), diikuti status `pending` (untuk blok approval), lalu `expired`/`none`.
* `POST /api/v1/staff/orgs/:id/subscription/approve`: Menyetujui pembayaran tertunda jika ada atau mengaktifkan langganan `pending` beserta invoice `sent` menjadi `paid` dan menyetel `active_slot_limit`.
* `POST /api/v1/staff/orgs/:id/subscription/reject`: Mewajibkan `review_note`, menolak pembayaran tertunda atau membatalkan langganan `pending` beserta invoice terkait.
* `TestConfirmPayment_Idempotent` & `pnpm qa:api`: Tetap lulus tanpa regresi.

### 2. Frontend (`apps/web`)
* Unit test `subscriptionProgress.test.ts`: Memverifikasi pemetaan sisa durasi langganan ke segmen `0..5` dan tone status (`normal`, `warning`, `danger`, `muted`).
* Batas arsitektur & CSS semantik: `pnpm check:semantic-css`, `pnpm check:boundaries`, `pnpm --filter web typecheck`, `pnpm --filter web test:run`, dan `scripts/verify-module-removal.mjs` (`billing`, `workspace`, `backlog`).
* Verifikasi browser (`chrome-devtools-mcp`):
  * Login Staff `admin@example.com` -> `/dashboard` menampilkan blok `Perlu Approve`, `Klien Aktif` dengan progress bar 5 segmen terurut sisa waktu tersingkat, dan `<details>` `Belum aktif`.
  * Klik `Setujui` pada salah satu klien `pending` -> endpoint approve mengembalikan `200`, klien berpindah ke `Klien Aktif` dengan `5/5` segmen.
  * Klik baris klien -> navigasi ke `/dashboard?org=<id>`, menampilkan `← Semua Klien`, bar 5 segmen, dan daftar `Urutan Prioritas Project` klien tersebut.
  * Viewport `1280x800`, `768x1024`, dan `375x812` pada mode terang & gelap tanpa horizontal overflow dan `0` console error/warning.

## Hasil Eksekusi
* `go test ./...`: lulus (termasuk `TestComputeSubscriptionProgress`, `TestApproveOrgSubscription_ActivatesPending`, dan `TestGetClientSubscription_AutoSyncsPaidXenditInvoice`).
* `check:semantic-css`, `check:boundaries`, `typecheck`: lulus; `vitest`: 8 berkas / 50 test lulus.
* `verify-module-removal` untuk `billing`, `workspace`, `backlog`: lulus seluruhnya.
* **Sinkronisasi Otomatis Billing & `/requests/new`**:
  * `GetClientSubscription`, `ClientListInvoices`, `ClientGetInvoice`, dan `StaffListClientOverviews` menyinkronkan invoice Xendit yang sudah `PAID` secara otomatis; `UploadPaymentProof` otomatis mengonfirmasi langganan `pending`.
  * Klien `owner@example.com` (`GiLabs Dev Org`) berhasil membuka `/requests/new` dari Sidebar `+` dan mengirim `"Landing Page Company"` (`201 Created`) tanpa blokir modal stale cache.
* **Approval Request Click-to-Expand di Dev Dashboard (`/dashboard`)**:
  * Blok atas `Request Baru` menggantikan antrean approval billing dan menampilkan request yang belum dikonfirmasi FDE.
  * Mengklik `"Landing Page Company"` melakukan expand inline yang menampilkan `Request & Milestone`, `Konfirmasi Perkiraan FDE` (`Perkiraan Waktu`, `Catatan Scope FDE`), serta `Approve Request` (`POST /api/v1/staff/requests/:id/confirm-estimate` -> `200 OK`), dan item langsung masuk daftar project klien di `/dashboard?org=<id>`.
* Responsif: `scrollWidth <= innerWidth` pada `1280x800` dan `375x812` dengan `0` console error/warning.
