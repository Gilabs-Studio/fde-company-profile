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
