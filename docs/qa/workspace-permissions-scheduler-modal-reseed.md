# QA Plan: Workspace Permissions, Dynamic Scheduler Width, Minimalist Feature Modal, & `.env` Fresh Reseed

## Referensi & Modern Web Guidance
Panduan resmi `modern-web-guidance` dari `/tmp/mwg-guide-914409-1795688372398.md`:
- **`dialog` (Rule 1 — Native Modal)**: Menggunakan elemen HTML `<dialog>` asli dengan `showModal()` (serta fallback `open` attribute di environment tes DOM), `aria-labelledby` menunjuk ke `<h1 id={titleId}>`, `closedby="any"` + fallback bounding-rect luar dialog (`pointerdown`/`pointerup`), dan mencegah scroll halaman di belakang modal lewat CSS `dialog:modal { overscroll-behavior: contain; }` & `dialog::backdrop { overflow: hidden; overscroll-behavior: contain; }` tanpa menambahkan `role="dialog"`, `aria-modal`, atau mengunci `body` dengan `overflow: hidden`.
- **`css-layout` (Container Queries)**: Menggunakan `container-type: inline-size` pada container scroll horizontal tabel Gantt (`.gantt-scroll-container`) dan `inline-size: 100cqi; position: sticky; inset-inline-start: 0;` pada panel editor (`.gantt-inline-panel`) sehingga form `Atur Jadwal` menyesuaikan lebar area terlihat secara dinamis tanpa mengharuskan pengguna menggulir tabel Gantt terlebih dahulu.

---

## Skenario Uji

### 1. Permissions & Alur Approval-Only Developer di Workspace
- **Backend RBAC (`core` + `backlog`)**:
  - Developer/Staff memiliki `backlog:read`, `backlog:approve`, dan `backlog:schedule`; ditolak (`403 Forbidden` / `ErrStaffScopeMutationForbidden`) jika mencoba membuat request klien, menambah item fitur, menghapus item, atau mengurutkan ulang prioritas request/fitur milik klien.
  - Klien memiliki `backlog:read`, `backlog:create`, `backlog:prioritize`, dan `backlog:review`.
  - Transisi `inbox -> planned` oleh Staff otomatis mengisi `ConfirmedAt` & `ConfirmedByName` sehingga item langsung lolos dari antrean konfirmasi tanpa perlu form `"Konfirmasi Perkiraan FDE"` terpisah.
- **Frontend Workspace (`WorkspaceView.tsx`)**:
  - Untuk Dev (`isStaff`): form `"Konfirmasi Perkiraan FDE"`, tombol `+ Project Baru`, tombol `+ Tambah Fitur`, serta kontrol `Naik`/`Turun`/`Hapus` dihilangkan sepenuhnya; digantikan status jadwal per fitur (`Selesai`, `Terjadwal MM-DD–MM-DD`, `Belum Dijadwalkan`) dan bar aksi approval (`Approve Request`, `Mulai Kerjakan`, `Kirim Review`).
  - Saat Dev membuka detail fitur, `Kategori` dan `Deskripsi` bersifat baca-saja, sementara hanya `Mulai Fitur`, `Selesai Fitur`, dan `Simpan Jadwal` yang dapat diubah.

### 2. Scheduler Dynamic Width (`GanttTimeline.tsx`)
- Klik tombol **Atur Jadwal** pada mode `14 Hari` dan `28 Hari` di viewport `1280px`, `768px`, dan `375px`: tombol **Simpan Jadwal** & **Batal** langsung terlihat utuh di dalam viewport yang terlihat tanpa perlu scroll horizontal ke kanan Gantt.

### 3. Minimalist `+ Tambah Fitur` & Native `<dialog>` Modal
- Pada Workspace Klien dan Studio `/requests/new`: tombol ringkas `+ Tambah Fitur` membuka `<dialog>` modal bersih dengan `Nama Fitur` (`autofocus`), `Kategori`, `Deskripsi Singkat`, dan `Simpan Fitur`. Menekan `Esc` atau klik di luar modal menutup dialog dengan aman.

### 4. Backend `.env` Flag `DB_RESET_AND_RESEED` (`true` / `false`)
- Konfigurasi `.env` / `config.Load`: `DB_RESET_AND_RESEED=false` default, ditolak jika `DB_RESET_AND_RESEED=true` pada `ENV=production`, dan saat `true` di `development` menghapus seluruh tabel schema `public`, menjalankan ulang migrasi core & modul, menjalankan `Seed` modul (billing plans Starter/Growth/Scale), serta menyinkronkan ulang akun dev dari `.env`.

---

## Hasil Verifikasi Akhir
- **Go Tests (`apps/api`)**: `go test -count=1 ./...` — **LULUS** (termasuk `config_test.go`, `migrator_test.go` `TestResetAllTablesInSchema`, dan `backlog_test.go` `TestRolePermissionsAndApprovalFlow`).
- **Uji `DB_RESET_AND_RESEED=true` Terisolasi (`gilabs_reset_check`)**: Menghapus tabel lama (`0` tersisa), menjalankan migrasi seluruh modul, me-seed 3 paket `bill_plans`, dan menghapus kembali database sementara — **LULUS**.
- **Semantic CSS & Boundaries**: `pnpm check:semantic-css` dan `pnpm check:boundaries` — **LULUS**.
- **Typecheck & Vitest (`pnpm --filter web test:run`)**: **12/12 file test, 60/60 test LULUS** (termasuk `WorkspaceView.test.tsx`, `CreateRequestPageView.test.tsx`, dan `GanttTimeline.test.tsx`).
- **Production Build**: `pnpm --filter web build` — **LULUS**.
- **Verifikasi Penghapusan Modul (`verify-module-removal.mjs`)**: `backlog`, `billing`, dan `workspace` — **LULUS**.
- **Browser E2E (`chrome-devtools-mcp`)**:
  - Scheduler (`admin@example.com`, mode `28 Hari`): klik `Atur Jadwal`, `.gantt-inline-panel` menyesuaikan lebar dinamis container tanpa perlu scroll horizontal di `1280px`, `768px`, dan `375px` (`fitsInViewportWithoutScroll: true`), `0` console error.
  - Workspace Staff (`admin@example.com`): tanpa `"Konfirmasi Perkiraan FDE"`, `+ Project Baru`, `+ Tambah Fitur`, maupun tombol `Naik`/`Turun`/`Hapus`; menampilkan status `Terjadwal` / `Belum Dijadwalkan` serta aksi `Approve Request` (`inbox -> planned`), `0` console error.
  - Workspace Klien (`owner@example.com`): tombol minimalis `+ Tambah Fitur` membuka native `<dialog>` modal, menambah fitur `"3. Notifikasi Invoice Email"`, dan mengembalikan fokus otomatis ke tombol pemicu, `0` console error.
  - Setelah temuan visual lebar `<dialog>` di screenshot, aturan `dialog:modal` dipindahkan ke `@layer base` di `base.css` agar `max-w-lg` berlaku dan build/test dijalankan ulang.
