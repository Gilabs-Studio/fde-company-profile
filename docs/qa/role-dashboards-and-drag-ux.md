# Rencana & Laporan QA: Dashboard Berbasis Peran & UX Drag-Only

## 1. Ruang Lingkup Perubahan
1. **Dashboard Admin (`staff_admin`)**:
   - Berfokus pada data komersial & langganan: siapa yang membeli (`Pembeli Terbaru`), tren pembelian 6 bulan terakhir (grafik batang SVG semantik tanpa library berat), ringkasan KPI (`Klien Aktif`, `MRR Aktif`, `Pembelian 30 Hari`, `Segera Berakhir`), dan daftar langganan klien aktif (`StaffClientOverviewList`).
   - Endpoint baru `GET /api/v1/staff/billing/analytics` yang dijaga permission `billing:manage` (Admin `200`, Engineer `403`).
2. **Dashboard Engineer (`staff_engineer`)**:
   - **Tidak** menampilkan data langganan / penagihan klien aktif (hook `useStaffClientOverviews` dan `useStaffBillingAnalytics` dinonaktifkan untuk `staff_engineer`).
   - Didesain sebagai kokpit TODO eksekusi teknis:
     - **Lagi Dikerjakan**: daftar fitur yang dibintangi/difokuskan engineer (disimpan di Zustand + `localStorage`).
     - **Deadline Terdekat**: daftar fitur belum selesai yang paling dekat tenggatnya / terlambat.
     - **Daftar TODO Fitur**: seluruh fitur belum selesai lintas klien dengan filter tab (`Semua TODO`, `Lagi Dikerjakan`, `Deadline Dekat`), pencarian, centang selesai cepat, tombol fokus/bintang, dan tautan ke Workspace, ditambah antrean approval `Request Baru`.
3. **UX Drag-Only Reordering (`/requests/new`, `/workspace`, `/dashboard`)**:
   - Menghapus tombol teks/panah `Naik` / `Turun` yang membuat UI padat.
   - Menggunakan drag-and-drop langsung via handle `.drag-handle-touch`, umpan balik visual item diseret & target drop, serta dukungan keyboard `ArrowUp` / `ArrowDown` pada handle drag agar tetap aksesibel WCAG AA.

## 2. Panduan Modern Web Guidance yang Diterapkan
- **`drag-and-drop`**:
  - Dedicated drag handle dengan `.drag-handle-touch` (`touch-action: none; user-select: none;`) dan `cursor-grab active:cursor-grabbing`.
  - Mengubah urutan item DOM secara nyata (bukan CSS `order`), disertai keyboard reordering (`ArrowUp` / `ArrowDown` pada handle fokus, `aria-roledescription="item dapat diurutkan"`).
- **`color`**:
  - Status deadline terlambat, fokus, lunas/aktif, dan menunggu konfirmasi selalu menggabungkan ikon + teks, tidak pernah mengandalkan warna saja.

## 3. Rencana Uji
1. **Backend Go Tests**:
   - `go test -count=1 ./...` di `apps/api`: verifikasi `GetStaffBillingAnalytics` (6 bulan tren, KPI, pembeli terbaru) serta pembatasan RBAC (`staff_admin` -> `200`, `staff_engineer` -> `403`).
2. **Frontend Static & Unit Tests**:
   - `pnpm check:semantic-css` (tidak ada hex/arbitrary class/inline style di JSX).
   - `pnpm check:boundaries` (tidak ada impor lintas feature).
   - `pnpm --filter web typecheck` & `pnpm --filter web test:run` (`AdminBillingDashboard.test.tsx`, `EngineerTodoDashboard.test.tsx`, `CreateRequestPageView.test.tsx`, `WorkspaceView.test.tsx`).
   - `node scripts/verify-module-removal.mjs billing`, `backlog`, dan `workspace`.
3. **Live Browser E2E (Chrome DevTools MCP)**:
   - Jalankan API uji di `:8086` & Web production build di `:3001` tanpa menyentuh port `:3000` / `:8085`.
   - Login sebagai `admin@example.com` (`staff_admin`): cek KPI, grafik tren 6 bulan, pembeli terbaru, dan daftar langganan aktif di 1280px, 768px, 375px (mode terang & gelap), `0` console error.
   - Login sebagai `engineer@example.com` (`staff_engineer`): pastikan tidak ada daftar langganan klien aktif, cek `Lagi Dikerjakan` (toggle bintang), `Deadline Terdekat`, dan `Daftar TODO Fitur` di 1280px & 375px, `0` console error.
   - Login sebagai `owner@example.com` (`client_owner`): cek `/requests/new` dan `/workspace` tidak lagi memiliki tombol `Naik` / `Turun` dan memiliki grip handle drag yang berfungsi.

## 4. Hasil Pengujian
- **Go Backend (`go test -count=1 ./...`)**: **LULUS** seluruh paket (`core`, `backlog`, `billing` termasuk `TestStaffGetBillingAnalytics_RoleAndData` yang memverifikasi `403` untuk `staff_engineer` dan `200` + tren 6 bulan + `MRR Aktif` + pembeli terbaru untuk `staff_admin`, `delivery`, `workspace`, dan platform packages).
- **Kepatuhan CSS & Arsitektur**:
  - `pnpm check:semantic-css`: **LULUS**.
  - `pnpm check:boundaries`: **LULUS**.
  - `pnpm --filter web typecheck`: **LULUS**.
  - `pnpm --filter web test:run`: **LULUS** (14 file uji, 66 tes lulus termasuk `AdminBillingDashboard.test.tsx`, `EngineerTodoDashboard.test.tsx`, `CreateRequestPageView.test.tsx`, dan `WorkspaceView.test.tsx`).
  - `node scripts/verify-module-removal.mjs` untuk modul `billing`, `backlog`, dan `workspace`: **LULUS** seluruhnya.
- **Live Browser E2E (Chrome DevTools MCP di port terisolasi `:8086` / `:3001`)**:
  - **Admin (`admin@example.com`)**: `/dashboard` menampilkan KPI (`Klien Aktif: 10`, `MRR Aktif: Rp 35.000.000`, `Pembelian (30h): 10 / Rp 35.000.000`, `Segera Berakhir: 0`), grafik tren 6 bulan SVG, `Pembeli Terbaru`, dan `Langganan Klien`. Konsol bersih (`0` error).
  - **Engineer (`engineer@example.com`)**: `/dashboard` menampilkan `Dashboard Engineer` tanpa data langganan/billing klien; mendukung toggle bintang `Lagi Dikerjakan` (tersimpan di `localStorage`), `Deadline Terdekat`, filter tab & pencarian `Daftar TODO Fitur`. Konsol bersih (`0` error).
  - **Client (`owner@example.com`)**: `/requests/new` dan `/workspace` bebas dari tombol teks `Naik`/`Turun`/`Naikkan`/`Turunkan`, dilengkapi grip handle `.drag-handle-touch` dan keyboard reorder (`ArrowUp`/`ArrowDown`). Konsol bersih (`0` error).
