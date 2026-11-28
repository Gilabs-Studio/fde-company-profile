# Rencana Uji QA: Alur Dua Jalur Project (Konsultasi vs Mandiri), Status Granular Fitur, & Change Request

Dokumen ini mencatat rencana pengujian sebelum implementasi dan hasil verifikasi akhir untuk fitur dua jalur pembuatan project, mekanisme edit/pembatalan berbasis Change Request, pengamanan slot aktif, serta Developer Inbox Hub.

## 1. Cakupan & Kriteria Penerimaan

1. **Dua Jalur Pembuatan Project (`NewProjectChoiceModal` & `/requests/new`)**:
   - Pilihan pertama: *"Ceritakan masalahnya"* (ditandai `Disarankan` untuk project pertama klien) dengan tampilan kuota sesi per project aktif (`Sisa X/Y sesi · termasuk kapasitas paket`) dan tombol `Mulai Konsultasi`.
   - Pilihan kedua: *"Saya sudah tahu yang dibutuhkan"* dengan tombol `Buat Mandiri`.
   - Dialog pilihan hanya muncul saat membuat project baru, tidak muncul saat menambah fitur pada project berjalan.
   - Form mandiri menampilkan saran lembut non-memaksa (*soft nudge*) jika judul/deskripsi mengandung kata `ERP`, `sistem`, `integrasi`, `marketplace` atau fitur >5, dengan tombol `Konsultasi Dulu`.
2. **Alur Konsultasi & Kuota per Project Aktif**:
   - Kuota konsultasi mengikuti `core_orgs.active_slot_limit` (tanpa impor lintas modul ke `billing`).
   - Siklus status: `requested` -> `scheduled` -> `brief_ready` -> `converted` (atau `cancelled`).
   - Pembatalan saat `requested` mengembalikan kuota (`quota_consumed = false`); pembatalan setelah `scheduled`/`brief_ready` tidak mengembalikan kuota (`quota_consumed = true`).
   - Persetujuan brief klien (`Setujui Brief`) membentuk project baru berstatus `planned` dengan `origin = "consultation"`, `original_problem_text` tetap tersimpan, `preliminary_estimate` ditandai belum final, dan daftar fitur terurai.
3. **Edit Langsung di Inbox vs Wajib Change Request & Immutability**:
   - Status `inbox`: klien boleh edit langsung judul/deskripsi/brief project (`PATCH /api/v1/requests/:id`), edit langsung fitur belum selesai (`PATCH /api/v1/requests/:id/roadmap/:itemId`), hapus fitur belum selesai (`DELETE /api/v1/requests/:id/roadmap/:itemId`), dan batalkan project.
   - Status `planned`/`active`/`in_review`: edit/hapus langsung oleh klien ditolak (`400`); wajib melalui Change Request (`POST /api/v1/requests/:id/change-requests`) dengan alasan minimal 5 karakter.
   - Fitur selesai (`done == true` / `status == "done"`) serta project berstatus `done`/`cancelled` bersifat immutable permanen (ditolak baik edit langsung maupun Change Request).
   - Maksimal 1 Change Request `pending` per target; klien dapat menarik usulan `pending` (`DELETE /api/v1/requests/:id/change-requests/:crId`).
   - Penambahan fitur (`AddRoadmapItem`) pada project `done` memeriksa `LockOrgForUpdate` + `CountActiveRequests` terhadap `active_slot_limit` agar tidak mem-bypass kuota slot aktif.
4. **Minimalist Developer Inbox Hub & Aturan UI**:
   - `StaffInboxHub` menyediakan 3 tab (`Project`, `Konsultasi`, `Perubahan`), pencarian, filter klien, dan paginasi 5 item/halaman.
   - Seluruh tombol teks maksimal 2 kata atau ikon-only dengan `aria-label` dan target sentuh memadai.
   - Modern Web Guidance: native `<dialog>` dengan `closedby="none"` saat form *dirty* dan `autofocus` pada aksi aman (`Kembali` / `Lanjut Isi`), `overscroll-behavior: contain`, validasi saat `blur`/`submit` dengan fokus ke field invalid pertama dan sinkronisasi `aria-invalid`.

## 2. Kasus Uji Otomatis & Hasil Verifikasi

| ID | Pengujian | Target | Status |
| :--- | :--- | :--- | :--- |
| BE-01 | `TestConsultationFlowAndQuotaPerActiveSlot` | `apps/api/internal/modules/backlog/backlog_test.go` | PASS |
| BE-02 | `TestEditInInboxAndMandatoryChangeRequestFlow` | `apps/api/internal/modules/backlog/backlog_test.go` | PASS |
| BE-03 | `TestCompletedFeatureImmutableAndDoneReopenSlotGuard` | `apps/api/internal/modules/backlog/backlog_test.go` | PASS |
| FE-01 | `NewProjectChoiceModal` (badge Disarankan, kuota, tombol <=2 kata) | `apps/web/src/features/requests/components/__tests__/NewProjectChoiceModal.test.tsx` | PASS (2/2) |
| FE-02 | `StaffInboxHub` (tab Project/Konsultasi/Perubahan, filter, aksi cepat) | `apps/web/src/features/requests/components/__tests__/StaffInboxHub.test.tsx` | PASS (1/1) |
| FE-03 | `WorkspaceView` (lock fitur selesai, edit inbox vs ajukan ubah) | `apps/web/src/features/workspace/components/__tests__/ChangeRequestAndLocks.test.tsx` | PASS (2/2) |
| QA-01 | `go test ./...`, `pnpm --filter web typecheck`, `test:run`, `build` | Monorepo | PASS (Go seluruh paket; 25/25 file Vitest, 99/99 test; 27/27 Next.js routes) |
| QA-02 | `check:semantic-css`, `check:boundaries`, `verify:module-removal backlog` | Scripts | PASS (0 pelanggaran; modul `backlog` bersih dihapus -> 18/18 Vitest, 24/24 build) |
| QA-03 | Bruno API suite (termasuk `06_staff_list_consultations.bru` & `07_staff_list_change_requests.bru`) | `tools/bruno/` | PASS (55/55 request, 183/183 assertion pada binary Go terbaru port 18085) |
