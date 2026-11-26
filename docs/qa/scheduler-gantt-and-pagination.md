# QA Plan: Server-Side Pagination, Role-Specific Dev Sidebar & Split Gantt Scheduler/Timeline

## Referensi & Modern Web Guidance
Berdasarkan evaluasi menggunakan `modern-web-guidance` (`/tmp/mwg-guide-534686-1795674679797.md`):
- **`responsive-table`**: Menggunakan semantik HTML `<table>`, `<caption>`, `<thead>`, `<tbody>`, `<th scope="col|row">`, wrapper overflow yang dapat difokus keyboard (`tabIndex={0}`, `role="region"`, `aria-labelledby`), serta kolom kiri sticky untuk membaca jadwal Gantt di desktop maupun mobile.
- **`browser-ui-theming` & `forms`**: Menggunakan kontrol `<input type="date">` bawaan browser yang mengikuti `color-scheme` gelap/terang, membungkus kontrol filter ke dalam `<search>`, serta membedakan `<label>` untuk setiap kontrol filter.
- **`navbar`**: Menggunakan atribut `aria-current="page"` pada navigasi aktif di Sidebar dan kontrol pagination (`PaginationBar`), plus `aria-expanded` pada tombol buka/tutup baris parent project di Gantt Timeline.
- **`accessibility`**: Menggunakan `min-h-[44px]` untuk target sentuh pada mobile, fokus terlihat `:focus-visible`, kontras status dengan warna + teks label (tidak mengandalkan warna saja), dan indikator progres teks persentase (`%`).

---

## Skenario Uji

### 1. Backend Backlog: Tanggal Jadwal, Milestone Proportions & Priority Dynamics
- **Migrasi `00004_add_schedule_dates_and_reordered_flag.sql`**: Menambah `target_start_date DATE`, `target_end_date DATE`, dan `client_reordered BOOLEAN NOT NULL DEFAULT FALSE`.
- **Confirm Estimate dengan Rentang Tanggal Kalender**:
  - `POST /api/v1/staff/requests/:id/confirm-estimate` dengan `target_start_date` & `target_end_date` tanpa `estimated_duration` manual harus menghasilkan ringkasan durasi otomatis (contoh: `"26 Nov – 3 Des 2026 (8 hari)"`), menandai `confirmed_at`, dan mendistribusikan tanggal ke `roadmap_items` yang belum memiliki tanggal.
  - Mengirim `target_end_date < target_start_date` harus ditolak dengan `400 VALIDATION_FAILED`.
- **Aturan Prioritas Klien (`PATCH /api/v1/requests/reorder`)**:
  - Request berstatus `active` tetap terkunci di bagian atas mendahului request `inbox`/`planned`.
  - Item non-aktif yang posisinya berubah oleh klien ditandai `client_reordered = true` agar developer melihat indikator `"Urutan diubah"`.
  - Ketika Staff mengubah `target_start_date`/`target_end_date` melalui `PATCH /api/v1/staff/requests/:id`, flag `client_reordered` dibersihkan (`false`).
- **Server-Side Pagination & Filter Backlog**:
  - `GET /api/v1/requests` & `GET /api/v1/staff/requests` mendukung `page`, `per_page`, `exclude_cancelled=true`, `scheduled=true`, `from`, `to`, `sort=schedule_asc` dan mengisi `org_name` + `meta: { page, per_page, total }`.

### 2. Backend Billing: Server-Side Pagination Klien
- `GET /api/v1/staff/billing/clients?page=1&per_page=5&status=active&q=...` mengembalikan irisan halaman yang tepat beserta `meta: { page, per_page, total }` tanpa memotong total secara statis ke 100 sebelum hitung total.

### 3. Frontend Sidebar Role-Based & Halaman `/schedule`
- **Dev Sidebar (`isStaff === true`)**: Menampilkan navigasi `Dashboard` (dengan badge jumlah `Request Baru`), `Scheduler` (`/schedule`), dan `Workspace` (`/workspace`). Daftar `Prioritas Project` per-org disembunyikan saat di overview agar tampilan tetap ringkas, dan hanya muncul saat melihat detail klien tertentu.
- **Client Sidebar (`isStaff === false`)**: Menampilkan `Dashboard`, `Timeline` (`/schedule`), tombol `+` (`Project Baru`), dan daftar `Prioritas Project`.
- **Split Gantt Timeline (`/schedule`)**:
  - Toolbar: tombol `Hari Ini`, `<`, `>`, label rentang aktif, filter status, filter klien (khusus Dev), pemilih zoom `14 Hari` / `28 Hari`.
  - Baris Parent (`Project`): expand/collapse (`aria-expanded`), status dot+label, tenggat sisa hari, bar durasi dengan progres `%`.
  - Baris Child (`Milestone`): tampil saat parent di-expand, checklist toggle (khusus Dev), step connector visual, bar tanggal per milestone.
  - Garis penanda `Hari Ini` & `Batas Siklus Langganan`.
  - Inline schedule editor (khusus Dev) untuk mengatur `Mulai` & `Selesai`, transisi status, dan menyimpan langsung.
  - PaginationBar server-side di bagian bawah seluruh list & Gantt.

### 4. Browser E2E & Responsiveness
- Verifikasi alur Staff (`admin@example.com`) dan Klien (`owner@example.com`) pada `1280px`, `768px`, dan `375px` (mode gelap dan terang) dengan 0 console error.

---

## Hasil Verifikasi Akhir
* **Backend (`go test -count=1 ./...`)**: Lulus 100% di seluruh paket (`internal`, `core`, `backlog`, `billing`, `delivery`, `workspace`, `platform/*`), termasuk `TestScheduleDatesPriorityFlagAndPagination` dan `TestStaffListClientOverviewsPaginated`. Migrasi `00004_add_schedule_dates_and_reordered_flag.sql` terpasang ke versi `4`.
* **Arsitektur & CSS (`check:semantic-css`, `check:boundaries`)**: 0 pelanggaran CSS semantik, 0 pelanggaran batas lapisan modul.
* **Frontend (`typecheck`, `vitest`, `next build`)**: `tsc --noEmit` 0 error; Vitest `9/9` file (`54/54` unit test) termasuk `GanttTimeline.test.tsx`; Next.js production build (`18/18` halaman termasuk `/schedule`) sukses.
* **Module Removal (`verify-module-removal.mjs`)**: Verifikasi penghapusan bersih modul `backlog`, `billing`, dan `workspace` seluruhnya `EXIT 0`.
* **Live Browser E2E (`chrome-devtools-mcp`)**:
  * **Staff (`admin@example.com`)**: Sidebar Dev menampilkan `Dashboard` (badge `22`), `Scheduler`, dan `Workspace`. Pagination server-side pada `Request Baru` (`1–5` -> `6–10 dari 22 request`) dan `Klien Aktif` (`1–5` -> `6–10 dari 17 klien`) berpindah halaman langsung; baris expand menampilkan picker kalender `Mulai Pengerjaan` & `Target Selesai`. Halaman `/schedule` menampilkan Split Gantt Timeline, filter klien/status, zoom `14 Hari` / `28 Hari`, editor inline `Atur Jadwal` -> `Simpan Jadwal` (`7h lagi` + bar `Hero & Form Lead`).
  * **Client (`owner@example.com`)**: Sidebar Klien menampilkan `Dashboard`, `Timeline`, `+ Project Baru`, dan `Prioritas Project`. Halaman `/schedule` (`Timeline Project`) menampilkan project klien beserta milestone `1. Hero & Form Lead`, garis `Hari Ini`, dan penanda `Batas Siklus Langganan (2026-12-26)`. Pada `375x812` & `768x1024`, `scrollWidth === innerWidth` (`375 === 375`) dan 0 console error.
