# Rencana & Laporan QA: Modul Aplikasi (Maintenance & Deploy) dan Manajemen VPS

## 1. Ringkasan Ruang Lingkup
Dokumen ini mencatat rencana pengujian dan verifikasi untuk modul `maintenance` (inventaris aplikasi klien, alur pengajuan deploy dari project selesai, skor kompleksitas & penawaran paket maintenance, gerbang kesiapan produksi & tagihan, serta manajemen fleet VPS untuk engineer). Sesuai arahan, integrasi pemindai dependensi otomatis eksternal ditunda pada fase ini; pelacakan pembaruan keamanan, versi, backup, SSL/domain, dan status VPS dikelola secara terstruktur melalui log pembaruan dan inventaris.

## 2. Arah Desain & Kepatuhan Standar
- **Antislop Dials**: `ENERGY: 1 (Calm)`, `RHYTHM: 1 (Uniform/Predictable)`, `MOTION: 1 (Hover/micro-transitions only)`.
- **Tipografi & Label Tombol**: Maksimal 2 kata pada setiap tombol aksi (`Ajukan Deploy`, `Tambah Aplikasi`, `Tambah VPS`, `Kirim Penawaran`, `Setujui`, `Batalkan`, `Tolak`, `Bayar Tagihan`, `Aktifkan Live`, `Catat Update`, `Kelola`, `Tinjau`, `Lapor Masalah`, `Minta Ubah`, `Buka Situs`, `Lihat Aplikasi`, `Simpan`, `Batal`, `Edit`, `Hapus`). Tanpa karakter em dash.
- **Kejujuran Klaim**: Harga paket maintenance berlabel estimasi bulanan. Tampilan klien menampilkan jumlah pembaruan keamanan yang benar-benar tercatat pada bulan berjalan dari `mt_update_logs` tanpa istilah CVE mentah dan tanpa klaim "100% aman".

## 3. Catatan Modern Web Guidance
- **`responsive-table`**: Tabel inventaris aplikasi dan server VPS dibungkus kontainer `overflow-x-auto` dengan `tabIndex={0}`, `role="region"`, `aria-label`, `<thead>`, `<th scope="col">`, serta `<th scope="row">`.
- **`tabs`**: Navigasi sub-tampilan staf (`Inventaris`, `Pengajuan`, `Server VPS`) memakai `role="tablist"` satu baris, `aria-selected`, indikator garis bawah (`border-b-2`, bukan warna saja), dan `role="tabpanel"` dengan `hidden` pada panel tidak aktif.
- **`dialog`**: Seluruh modal memakai komponen `@/components/ui/modal` berbasis `<dialog>` (`showModal()`), `preventCloseWhenDirty` pada form, tanpa `role="dialog"` / `aria-modal` ganda.
- **`forms`**: Bilah pencarian dibungkus `<search>`, setiap input memiliki `<label htmlFor>`, field teknis (domain, URL, IP, versi) memakai `autoCorrect="off" autoCapitalize="none" spellCheck={false}`, dan tombol submit hanya dinonaktifkan saat `isLoading`.

## 4. Kasus Uji Backend & API (Go Test + Bruno)
1. **Autentikasi & Otorisasi**:
   - Akses `/api/v1/maintenance/apps` tanpa sesi mengembalikan `401 UNAUTHORIZED`.
   - Klien mengakses endpoint `/api/v1/staff/maintenance/*` mengembalikan `403 FORBIDDEN`.
2. **Alur Deploy & Maintenance End-to-End**:
   - Klien mengirim `POST /api/v1/maintenance/deploy-requests` untuk project berstatus `done`. Duplikasi pengajuan aktif untuk `request_ref` yang sama ditolak (`400`).
   - Staf menilai kompleksitas (`ComputeComplexityRecommendation`) dan mengirim penawaran via `POST /api/v1/staff/maintenance/deploy-requests/:id/quote`.
   - Pemilik organisasi menyetujui penawaran via `POST /api/v1/maintenance/deploy-requests/:id/approve`: status menjadi `approved`, tagihan dengan `invoice_kind = "maintenance"` terbit di modul `billing` melalui `core` bridge.
   - Pembayaran tagihan maintenance menandai invoice `paid` tanpa mengubah atau memperpanjang langganan engineering (`bill_subscriptions`).
   - Gerbang Aktivasi: `POST /api/v1/staff/maintenance/deploy-requests/:id/activate` gagal (`400`) bila salah satu `ready_*` bernilai `false` atau tagihan belum `paid`.
   - Setelah 4/4 checklist kesiapan terpenuhi dan invoice berstatus `paid`, aktivasi sukses membuat baris `mt_apps` dan mengubah pengajuan ke `live`.
3. **Manajemen VPS & Log Pembaruan**:
   - Engineer membuat, memperbarui, dan menghapus VPS (`mt_servers`).
   - Penghapusan VPS ditolak (`400`) bila masih ada aplikasi aktif yang tertaut pada `server_id` tersebut.
   - Pencatatan log keamanan (`kind = "security"`) memperbarui `security_updates_month` dan `last_security_update_at`.
4. **Isolasi Tenant & Batas Modul**:
   - Organisasi B mengakses atau memodifikasi `app_id` maupun `deploy_request_id` milik Organisasi A selalu mendapat `404` (bukan `403`).
   - Respon klien tidak mengekspos `server_id`, `repo_url`, atau `notes` internal staf.
   - `go test ./...` (termasuk `TestArchitectureImportBoundaries`) dan `node scripts/verify-module-removal.mjs maintenance` lulus tanpa galat.

## 5. Daftar Periksa Visual & Responsif (Browser QA)
- Viewport: `375px` (mobile), `768px` (tablet), `1280px` (desktop).
- Tema: Terang (`light`) dan Gelap (`dark`).
- Console browser: 0 error / uncaught exception.
- Bukti screenshot disimpan di `docs/qa/evidence/maintenance-apps-and-vps/`.

## 6. Hasil Eksekusi & Bukti Verifikasi

Seluruh pemeriksaan dilakukan terhadap implementasi akhir dan menghasilkan status **LULUS**:

1. **Backend Go Tests & Batas Arsitektur**:
   - `cd apps/api && go test ./...`: Seluruh paket lulus (`internal`, `internal/core`, `internal/modules/backlog`, `internal/modules/billing`, `internal/modules/delivery`, `internal/modules/maintenance`, `internal/modules/workspace`, dan `internal/platform/*`), termasuk `TestArchitectureImportBoundaries`, `TestComplexityAssessmentScoring`, `TestMaintenanceFullLifecycleAndTenantIsolation`, dan `TestIssueMaintenanceQuoteInvoice_DoesNotMutateSubscription`.
2. **Frontend Typecheck, Unit Tests, Build & Scanners**:
   - `pnpm --filter web typecheck` (`tsc --noEmit`): Lulus (0 error).
   - `pnpm --filter web test:run` (`vitest run`): 26 file uji, 101 kasus uji lulus, termasuk `MaintenanceViews.test.tsx`.
   - `pnpm --filter web build` (`next build`): Lulus dan menghasilkan rute statis `/apps`.
   - `pnpm check:semantic-css` & `pnpm check:boundaries`: Lulus tanpa pelanggaran token semantik maupun batas fitur (`routes -> features -> shared`).
3. **Suite Pengujian API Bruno (`pnpm qa:api`)**:
   - `RESEND_API_KEY=" " pnpm qa:api`: 74 dari 74 request lulus (242/242 assertion lulus dalam 4842 ms), mencakup seluruh 19 skenario pada `tools/bruno/maintenance/` (`01_maintenance_unauthenticated.bru` hingga `18_cross_tenant_isolation_404.bru` dan `99_logout.bru`).
4. **Verifikasi Penghapusan Modul (`verify-module-removal.mjs`)**:
   - `node scripts/verify-module-removal.mjs maintenance`: Lulus (`go test ./...`, `tsc --noEmit`, `vitest run` 25 file, `next build`).
   - `node scripts/verify-module-removal.mjs billing`: Lulus (`go test ./...`, `tsc --noEmit`, `vitest run` 23 file, `next build`).
5. **Browser QA Langsung (`chrome-devtools-mcp` & Screenshot Responsif)**:
   - Login Staff (`staff@gilabs.id`) di `/apps`: perpindahan tab `Inventaris`, `Pengajuan`, `Server VPS` berjalan lancar; pembuatan VPS baru (`prod-sby-02`, `IDCloudHost`, `Surabaya`, `Rp 350.000`) melalui modal `Tambah VPS` langsung tampil pada tabel VPS; modal peninjauan & penawaran (`Tinjau` -> `Kirim Penawaran`) memproses skor dan memperbarui antrean; 0 console error.
   - Login Client Owner (`owner@example.com`): tombol `Ajukan Deploy` muncul pada project `Landing Page` berstatus `done` di `/dashboard`, membuka `/apps?deploy_project=...` dengan project terpilih otomatis, mengirim pengajuan `landing.devorg.id`, dan menampilkan kartu aktif `Portal CRM Dev` dengan teks ramah non-teknis (`"2 pembaruan keamanan diterapkan bulan ini"`) serta tombol aksi `Buka Situs`, `Lapor Masalah`, `Minta Ubah`; 0 console error.
   - Bukti screenshot (`375px`, `768px`, `1280px` pada tema Light dan Dark, 0 console/page error):
     - `docs/qa/evidence/maintenance-apps-and-vps/staff-apps-1280-light.png`
     - `docs/qa/evidence/maintenance-apps-and-vps/staff-apps-1280-dark.png`
     - `docs/qa/evidence/maintenance-apps-and-vps/staff-apps-768-light.png`
     - `docs/qa/evidence/maintenance-apps-and-vps/staff-apps-375-dark.png`
     - `docs/qa/evidence/maintenance-apps-and-vps/staff-vps-1280-light.png`
     - `docs/qa/evidence/maintenance-apps-and-vps/staff-vps-1280-dark.png`
     - `docs/qa/evidence/maintenance-apps-and-vps/client-apps-1280-light.png`
     - `docs/qa/evidence/maintenance-apps-and-vps/client-apps-1280-dark.png`
     - `docs/qa/evidence/maintenance-apps-and-vps/client-apps-768-dark.png`
     - `docs/qa/evidence/maintenance-apps-and-vps/client-apps-375-light.png`
     - `docs/qa/evidence/maintenance-apps-and-vps/client-apps-375-dark.png`

## 7. Pembaruan Redesign Dashboard, Notifikasi Aplikasi, & Paket Statis (Rp 1 jt/tahun)
- **Notifikasi Kategori `Aplikasi` (`maintenance`)**: Seluruh pengajuan deploy, penawaran, persetujuan, penolakan, aktivasi tayang, dan catatan pembaruan kini masuk ke `/notifications` dengan kategori khusus `Aplikasi` (`core.NotifCategoryMaintenance`), badge `APLIKASI`, serta invalidasi realtime pada event `maintenance.updated`.
- **Redesign Dashboard Seamless Multi-Kolom**:
  - **Dashboard Admin**: Diperlebar ke `max-w-6xl` dengan baris 3 kartu aksi KPI (`MRR & Klien Aktif`, `Deploy & Aplikasi`, `Pembelian (30 Hari)`), panel `Pengajuan Deploy Masuk` terintegrasi di atas tren 6 bulan, serta daftar klien aktif/belum aktif.
  - **Dashboard Engineer**: Diperlebar ke `max-w-6xl` dengan integrasi panel `Pengajuan Deploy Masuk` dan tautan cepat ke `/apps`.
  - **Dashboard Klien**: Diperlebar ke `max-w-6xl` dengan 3 kartu ringkasan aksi (`Langganan Aktif`, `Pengajuan Deploy`, `Aplikasi Dirawat`) serta tata letak asimetris 12-kolom (`Antrean Project` 8 kolom dengan tab filter status `Semua`/`Aktif`/`Antrean`/`Selesai` + panel samping 4 kolom untuk `Pengajuan Deploy`, `Aplikasi Aktif`, dan `Konsultasi`).
- **Redesign `/apps` Klien & Paket `Statis` (`Rp 1.000.000 / tahun`)**:
  - Ditambahkan tier terendah `Statis` (`static`, `billing_cycle: "yearly"`, `Rp 1.000.000 / tahun`, khusus website statis) di backend (`domain.go`, `service.go`) dan frontend (`pricing.ts`, `ClientMaintenanceView.tsx`, `StaffMaintenanceView.tsx`).
  - `/apps` klien menggunakan 3 kartu ringkasan aksi di atas kontainer tab (`Aplikasi`, `Pengajuan`, `Paket`), tabel katalog responsif dengan pencarian + filter status, serta grid kartu paket bergaya `/billing`.
- **Bukti Screenshot Tambahan (0 console/page error)**:
  - `docs/qa/evidence/maintenance-apps-and-vps/admin-dashboard-1280-dark.png`
  - `docs/qa/evidence/maintenance-apps-and-vps/admin-dashboard-1280-light.png`
  - `docs/qa/evidence/maintenance-apps-and-vps/admin-dashboard-768-dark.png`
  - `docs/qa/evidence/maintenance-apps-and-vps/staff-notifications-1280-dark.png`
  - `docs/qa/evidence/maintenance-apps-and-vps/client-dashboard-1280-dark.png`
  - `docs/qa/evidence/maintenance-apps-and-vps/client-dashboard-1280-light.png`
  - `docs/qa/evidence/maintenance-apps-and-vps/client-dashboard-375-dark.png`
  - `docs/qa/evidence/maintenance-apps-and-vps/client-apps-v2-1280-dark.png`
  - `docs/qa/evidence/maintenance-apps-and-vps/client-apps-v2-1280-light.png`
  - `docs/qa/evidence/maintenance-apps-and-vps/client-apps-v2-375-dark.png`
  - `docs/qa/evidence/maintenance-apps-and-vps/client-apps-plans-1280-dark.png`
  - `docs/qa/evidence/maintenance-apps-and-vps/client-apps-plans-1280-light.png`

## 8. Pembaruan UI Lean Klien, Pricing Tier 0..4, NumericInput, & Halaman Detail `/apps/[id]`
- **Komponen Boilerplate `NumericInput`** (`apps/web/src/components/ui/numeric-input.tsx`):
  - Digunakan pada input nominal Rupiah di `StaffQuoteDeployModal.tsx`, `StaffAppFormModal.tsx`, dan `StaffVpsModal.tsx` dengan format pemisah ribuan titik (`Intl.NumberFormat('id-ID')`, contoh `1.500.000` dan `8.500.000`) serta emit integer bersih via `onValueChange`.
- **Pricing 5 Tier Baru (`Tier 0` s/d `Tier 4`) & Pilihan Paket/Spek Klien**:
  - `Tier 0` (`static`): `Static / Perpanjangan Tahunan`, `Rp 450.000 - Rp 1.500.000 / tahun` (`Khusus Static`).
  - `Tier 1` (`basic`): `Web Dinamis UMKM`, `Rp 275.000 - Rp 1.000.000 / bulan`.
  - `Tier 2` (`standard`): `Aplikasi Bisnis Menengah`, `Rp 1.500.000 - Rp 5.000.000 / bulan` (`Populer`).
  - `Tier 3` (`business`): `Sistem Operasional Aktif`, `Rp 5.000.000 - Rp 12.000.000 / bulan`.
  - `Tier 4` (`critical`): `Enterprise & Mission-Critical`, `Rp 12.000.000 - Rp 25.000.000+ / bulan`.
  - `RequestDeployModal` memungkinkan klien memilih `requested_tier` dan `requested_spec` (`Static / Ringan`, `VPS Ringan 2vCPU/4GB`, `VPS Menengah 4vCPU/8GB`, `VPS Bisnis 8vCPU/16GB`, `Cluster / Enterprise`, `Server Milik Klien / Custom`), tersimpan di tabel `mt_deploy_requests` (migrasi `00002_deploy_requested_spec.sql`) dan tampil pada modal `StaffQuoteDeployModal`.
- **Perbaikan Bug Navigasi `Lapor Masalah` & `Minta Ubah`**:
  - Tombol diubah menjadi `<Link>` deklaratif ke `/requests/new?mode=self&kind=bug&title=...&draft=...` dan `/requests/new?mode=self&kind=improvement&title=...&draft=...`.
  - `CreateRequestPageView.tsx` & `RequestsPage.tsx` membaca `initialTitle` dan `initialKind` sehingga judul serta draf deskripsi langsung terisi otomatis saat berpindah ke `/requests/new` tanpa tertinggal di `/apps`.
- **UI Klien Super Lean & Halaman Detail `/apps/[id]` Berbasis Release Changelog Timeline**:
  - `ClientMaintenanceView.tsx` disederhanakan: tidak ada kartu KPI metrik di atas halaman, tidak ada kotak pencarian, dan tidak ada filter status. Hanya tajuk, tab (`Aplikasi`, `Pengajuan`, `Paket`), daftar baris aplikasi ringkas, dan kartu paket `Tier 0..4`.
  - Halaman `/apps/[id]` (`AppDetailPage.tsx` + `AppDetailView.tsx`) menampilkan ringkasan aplikasi dan linimasa vertikal `Riwayat Pemeliharaan & Rilis` (tanggal di kiri, garis vertikal + titik, versi & judul, deskripsi, serta pil kategori berwarna).
  - Staf masuk dari `Kelola` di `StaffMaintenanceView` atau `Detail` di `/apps/[id]` dengan akses tombol `Edit` dan `Catat Update`. Klien hanya memiliki akses baca-saja dengan tombol `Buka Situs`, `Lapor Masalah`, dan `Minta Ubah`.
- **Verifikasi Ulang Penuh**:
  - `go test ./internal ./internal/core ./internal/modules/maintenance ./internal/modules/billing`: lulus (exit 0).
  - `pnpm --filter web typecheck`: lulus.
  - `pnpm --filter web test:run`: 26 file uji, 102 tes lulus (`MaintenanceViews.test.tsx` memverifikasi tampilan lean klien, link `Detail`/`Lapor Masalah`/`Minta Ubah`, Tier 0..4, `NumericInput` `1.500.000`, dan read-only `AppDetailView`).
  - `pnpm --filter web build`, `pnpm check:semantic-css`, `pnpm check:boundaries`, `node scripts/verify-module-removal.mjs maintenance`: seluruhnya lulus.
  - `pnpm qa:api`: 74/74 request, 242/242 assertion lulus terhadap API Go + PostgreSQL lokal.
  - Browser QA live (`chrome-devtools-mcp` & Puppeteer): verified 0 console error, `Lapor Masalah` -> `/requests/new?mode=self&kind=bug...` (prefilled), `Minta Ubah` -> `/requests/new?mode=self&kind=improvement...` (prefilled), Staf `Kelola` -> `/apps/[id]`, `NumericInput` live formatting `1.500.000`, serta 0 horizontal overflow di semua viewport.
  - **Bukti Screenshot Terbaru (v3, 375px / 768px / 1280px, Light & Dark)**:
    - `docs/qa/evidence/maintenance-apps-and-vps/client-apps-v3-1280-dark.png`
    - `docs/qa/evidence/maintenance-apps-and-vps/client-apps-v3-1280-light.png`
    - `docs/qa/evidence/maintenance-apps-and-vps/client-apps-v3-375-dark.png`
    - `docs/qa/evidence/maintenance-apps-and-vps/client-apps-v3-plans-1280-dark.png`
    - `docs/qa/evidence/maintenance-apps-and-vps/client-apps-v3-plans-1280-light.png`
    - `docs/qa/evidence/maintenance-apps-and-vps/app-detail-client-1280-dark.png`
    - `docs/qa/evidence/maintenance-apps-and-vps/app-detail-client-1280-light.png`
    - `docs/qa/evidence/maintenance-apps-and-vps/app-detail-375-dark.png`
    - `docs/qa/evidence/maintenance-apps-and-vps/staff-apps-v3-1280-dark.png`
    - `docs/qa/evidence/maintenance-apps-and-vps/app-detail-staff-1280-dark.png`
    - `docs/qa/evidence/maintenance-apps-and-vps/app-detail-staff-768-light.png`

## 9. Pembaruan Opsi Update Fitur, Halaman Lapor/Minta Ubah Mandiri + Media, Inbox Engineer -> Timeline, & Infinite Loading
- **Opsi Update Fitur di `Catat Update` (`StaffLogUpdateModal` & Backend `maintenance`)**:
  - Jenis log diperluas menjadi 8 kategori: `feature` (`Fitur Baru`), `improvement` (`Peningkatan`), `bugfix` (`Perbaikan Bug`), `security` (`Keamanan`), `version` (`Rilis Versi`), `backup` (`Backup`), `ssl` (`SSL & Domain`), dan `incident` (`Insiden`).
- **Halaman Mandiri Minimalis `/apps/[id]/report` + Upload Media Format Asset**:
  - Aksi `Lapor Masalah` (`/apps/[id]/report?kind=bug`) dan `Minta Ubah` (`/apps/[id]/report?kind=improvement`) kini menuju halaman form minimalis khusus tanpa panel preview (`ClientAppReportView.tsx` + `AppReportPage.tsx`).
  - Mendukung unggah lampiran media (`PNG, JPG, WebP, PDF`, maks. 5 berkas) menggunakan pipeline kompresi WebP HD (`compressImageToHDWebP`) dan endpoint `POST /api/v1/assets` (`category: client_reference`) tanpa melanggar batas fitur.
  - Tabel baru `mt_app_tickets` (migrasi `00003_app_tickets.sql`) menyimpan tiket aplikasi beserta `attachments_json` dengan isolasi tenant penuh (`TenantScope`).
- **Alur Seamless Inbox Dashboard Engineer -> Tombol `Selesaikan` -> Timeline**:
  - Tiket klien otomatis muncul pada komponen `StaffAppTicketsInbox` di Dashboard Engineer (serta Dashboard Admin dan `/apps/[id]` staf) lengkap dengan tautan lampiran media.
  - Tombol `Selesaikan` membuka `StaffResolveTicketModal` (kategori timeline, label versi, catatan selesai). Saat disubmit (`POST /api/v1/staff/maintenance/tickets/:id/resolve`), sistem secara atomik menandai tiket selesai, membuat entri baru pada `mt_update_logs`, memperbarui `current_version`, serta mengirim notifikasi ke klien.
- **Server-Side Infinite Loading pada Timeline `/apps/[id]`**:
  - Endpoint terpaginasi `GET /api/v1/maintenance/apps/:id/updates?page=&per_page=` dan `GET /api/v1/staff/maintenance/apps/:id/updates?page=&per_page=` terhubung ke `useAppUpdatesInfinite` (`useInfiniteQuery`) + `IntersectionObserver` + tombol `Muat Lagi` di `AppDetailView.tsx`.
- **Verifikasi Akhir (Tanpa Commit)**:
  - `go test ./internal ./internal/modules/maintenance`: lulus (termasuk tes pembuatan tiket + lampiran, resolve -> timeline otomatis, paginasi timeline, dan isolasi lintas tenant 404).
  - `pnpm --filter web typecheck`, `pnpm --filter web test:run` (26 file / 102 tes), `pnpm --filter web build`, `pnpm check:semantic-css`, `pnpm check:boundaries`, `node scripts/verify-module-removal.mjs maintenance`: seluruhnya lulus.
  - `pnpm qa:api`: 74/74 request, 242/242 assertion lulus.
  - Browser QA Live (`chrome-devtools-mcp` & Puppeteer): verified 0 console error, alur penuh Klien `/apps/[id]/report?kind=bug` -> `Laporan Sedang Diproses` -> Inbox `Dashboard Engineer` -> klik `Selesaikan` -> otomatis muncul di `Riwayat Pemeliharaan & Rilis` (`v2.4.2 Perbaikan Bug`), serta 0 horizontal overflow.
  - **Bukti Screenshot v4**:
    - `docs/qa/evidence/maintenance-apps-and-vps/client-app-report-1280-dark.png`
    - `docs/qa/evidence/maintenance-apps-and-vps/client-app-report-1280-light.png`
    - `docs/qa/evidence/maintenance-apps-and-vps/client-app-report-375-dark.png`
    - `docs/qa/evidence/maintenance-apps-and-vps/engineer-dashboard-tickets-1280-dark.png`
    - `docs/qa/evidence/maintenance-apps-and-vps/engineer-dashboard-tickets-1280-light.png`
