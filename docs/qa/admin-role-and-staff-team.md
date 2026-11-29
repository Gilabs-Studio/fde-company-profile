# Rencana Uji & Laporan QA — Pemisahan Role Admin (`staff_admin`) vs Developer (`staff_engineer`) & Manajemen Tim Developer

## 1. Tujuan & Ruang Lingkup
1. **Isolasi Notifikasi & SSE**: Menghentikan kebocoran notifikasi developer/proyek (`chat`, `request`, `asset`, `release`, `maintenance`) ke `staff_admin` di inbox in-app, email Resend/SMTP, maupun SSE `EventHub` — sekaligus memfilter notifikasi lama dari DB sesuai peran staf. Notifikasi `feedback` dan `billing` hanya ditujukan ke `staff_admin`.
2. **RBAC & Pembersihan UI Admin**: Menghapus izin `backlog:*` dan `maintenance:*` dari `staff_admin`, membersihkan sidebar/dashboard/detail klien/inbox notifikasi admin dari fitur engineering (`Pengajuan Deploy Masuk`, daftar project, Scheduler, Master Asset, Aplikasi, Workspace), serta memblokir akses langsung ke rute engineer.
3. **Manajemen Tim Developer (`/admin/developers`)**: Menyediakan API backend (`/api/v1/staff/team`) dan halaman admin untuk mendaftarkan developer baru, mengubah peran/profil/WhatsApp, mengaktifkan/menonaktifkan akun, mereset kata sandi (langsung atau email), mencabut sesi aktif, dan menghapus akun staf dengan proteksi akun sendiri serta admin aktif terakhir.

---

## 2. Catatan Panduan `modern-web-guidance`
Panduan yang diambil dan diterapkan pada implementasi UI:
- **`dialog`**:
  - Menggunakan komponen `<Modal>` berbasis native `<dialog>` dengan `showModal()`, `aria-labelledby`, `Esc` / `closedby` dismiss, `overscroll-behavior: contain`, serta menempatkan `autoFocus` pada aksi aman (`Batal`) di dialog konfirmasi destruktif (`StaffConfirmActionModal`).
  - Tidak menambahkan `role="dialog"` atau `aria-modal` manual karena sudah ditangani oleh `<dialog>` top-layer.
- **`forms`**:
  - Membungkus form dengan `<form>` semantik dan kontrol pencarian di `<search>`.
  - Memakai `<fieldset>` dan `<legend>` dengan radio button terlihat untuk pilihan 2 opsi peran (`staff_engineer` vs `staff_admin`) dan mode reset kata sandi (`set` vs `email`).
  - Menyertakan `autocomplete` (`name`, `email`, `tel`, `new-password`), `autoCorrect="off"`, `autoCapitalize="none"`, `spellCheck={false}` untuk email/identifier, serta tombol toggle tampilkan sandi dengan `aria-pressed`.
  - Validasi dilakukan dengan React Hook Form + Zod, memindahkan fokus ke field error pertama saat submit gagal, dan menonaktifkan tombol submit hanya saat `isSubmitting`.

---

## 3. Kasus Uji Backend (API & Integration)

### 3.1 Isolasi Notifikasi In-App, Email, & SSE
| ID | Skenario | Hasil yang Diharapkan | Status |
| :--- | :--- | :--- | :--- |
| BE-NOTIF-01 | Emisi notifikasi `chat`, `request`, `asset`, `maintenance` via `EmitNotificationToStaff` | Hanya diterima oleh `staff_engineer` aktif (in-app + email); `staff_admin` tidak menerima baris in-app maupun email | PASS (`TestNotificationIsolationBetweenAdminAndEngineer`) |
| BE-NOTIF-02 | Emisi notifikasi `feedback` dan `billing` via `EmitNotificationToStaff` | Hanya diterima oleh `staff_admin` aktif; `staff_engineer` tidak menerima | PASS (`TestNotificationIsolationBetweenAdminAndEngineer`) |
| BE-NOTIF-03 | Data legacy `chat`/`request` sudah ada di `core_notifications` untuk `staff_admin` | `GET /api/v1/notifications` dan `GET /api/v1/notifications/summary` untuk `staff_admin` memfilter kategori proyek sehingga unread count & list tetap bersih | PASS (`TestNotificationIsolationBetweenAdminAndEngineer`) |
| BE-NOTIF-04 | `EventHub.PublishStaff` untuk event `request.updated` / `maintenance.updated` vs `feedback.created` / `staff.updated` | Subscriber `staff_admin` hanya menerima event admin/sistem; subscriber `staff_engineer` hanya menerima event engineer/sistem | PASS (`TestNotificationIsolationBetweenAdminAndEngineer`) |
| BE-NOTIF-05 | `GET /api/v1/account/notifications` per peran | `staff_admin` hanya melihat preferensi `feedback_received`, `invoice_created`, `payment_reviewed`, `auth_invite`, `password_reset` | PASS (`core.Service.GetNotificationPreferences`) |

### 3.2 RBAC & Manajemen Tim Developer (`/api/v1/staff/team`)
| ID | Skenario | Hasil yang Diharapkan | Status |
| :--- | :--- | :--- | :--- |
| BE-RBAC-01 | `staff_admin` memanggil endpoint backlog/maintenance/workspace/assets staf | Mendapat `403 Forbidden`; `PermissionsForRole(StaffRoleAdmin, "")` tidak memuat `backlog:*` / `maintenance:*` | PASS (`TestAdminRolePermissionsExcludeEngineeringTools`) |
| BE-RBAC-02 | `client_owner` atau `staff_engineer` memanggil `/api/v1/staff/team` | Mendapat `403 Forbidden` | PASS (`TestStaffTeamManagementLifecycleAndRBAC`) |
| BE-TEAM-01 | `staff_admin` mendaftarkan developer baru via `POST /api/v1/staff/team` | `201 Created`, user tersimpan dengan `status=active`, Argon2id hash, email duplikat -> `409`, password < 10 -> `400`, developer dapat login | PASS (`TestStaffTeamManagementLifecycleAndRBAC`) |
| BE-TEAM-02 | `staff_admin` mengedit profil, WhatsApp, peran, dan status `suspended` via `PATCH /api/v1/staff/team/:id` | Perubahan tersimpan; saat `suspended`, seluruh sesi target dicabut & login berikutnya gagal `403 AUTH_USER_SUSPENDED` | PASS (`TestStaffTeamManagementLifecycleAndRBAC`) |
| BE-TEAM-03 | `staff_admin` mereset sandi developer (`mode: "set"` & `mode: "email"`) | Mode `"set"` memperbarui password & mencabut sesi; sandi lama ditolak dan sandi baru berhasil login | PASS (`TestStaffTeamManagementLifecycleAndRBAC`) |
| BE-TEAM-04 | `staff_admin` mencabut sesi aktif target via `POST /api/v1/staff/team/:id/revoke-sessions` | Token sesi target menjadi `401 Unauthorized` | PASS (`TestStaffTeamManagementLifecycleAndRBAC`) |
| BE-TEAM-05 | Proteksi diri sendiri & admin aktif terakhir (`PATCH`/`DELETE`) | Menolak dengan `409 Conflict` saat admin mencoba menonaktifkan/menurunkan/menghapus diri sendiri atau admin aktif terakhir | PASS (`TestStaffTeamManagementLifecycleAndRBAC`) |

---

## 4. Kasus Uji Frontend & UI

| ID | Skenario | Hasil yang Diharapkan | Status |
| :--- | :--- | :--- | :--- |
| FE-ADMIN-01 | Sidebar & navigasi `staff_admin` | Hanya menampilkan `Dashboard`, `Notifikasi`, `Klien`, `Masukan`, `Tim Developer`; tanpa daftar Project, `Scheduler`, `Master Asset`, `Aplikasi`, maupun `+` Project Baru | PASS (Verifikasi kode & build Next.js) |
| FE-ADMIN-02 | Dashboard Admin (`HomePage` + `AdminBillingDashboard`) | Tidak ada "Pengajuan Deploy Masuk" maupun tiket aplikasi; tersedia ringkasan bisnis, kartu `Masukan & Keluhan`, kartu `Tim Developer`, dan `Langganan Klien` | PASS (`AdminBillingDashboard.test.tsx` + `typecheck` + `next build`) |
| FE-ADMIN-03 | Detail Klien untuk `staff_admin` (`/clients/[id]`) | Tidak memuat/menampilkan panel `Workspace Project` atau `Asset Klien`; hanya menampilkan `Anggota Tim Klien` dan `Detail Organisasi & Langganan` | PASS (`StaffClientsView.test.tsx` + `typecheck` + `next build`) |
| FE-ADMIN-04 | Inbox Notifikasi untuk `staff_admin` (`/notifications`) | Filter kategori hanya `Semua Kategori`, `Masukan`, `Tagihan`, `Sistem` | PASS (`NotificationsInboxView.test.tsx` 5/5) |
| FE-ADMIN-05 | Akses langsung rute engineer (`/schedule`, `/apps`, `/assets`, `/workspace`) sebagai `staff_admin` | Diblokir oleh `RequireRole` dengan pesan jelas & tombol kembali ke `/dashboard` | PASS (`next build` + `typecheck`) |
| FE-TEAM-01 | Halaman `/admin/developers` (`StaffTeamManagementView`) | Menangani 4 state async (skeleton, error + Coba Lagi, empty + CTA, success), filter peran/status/search, serta aksi modal daftar/edit/reset sandi/cabut sesi/nonaktifkan/hapus | PASS (`StaffTeamManagementView.test.tsx` 4/4 + `staffTeam.schema.test.ts` 2/2) |
| FE-SCAN-01 | Kepatuhan desain & arsitektur | `pnpm check:semantic-css` dan `pnpm check:boundaries` lulus 0 pelanggaran | PASS |

---

## 5. Hasil Eksekusi Verifikasi
- `cd apps/api && go test ./... && go build -o bin/server cmd/server/main.go`: **PASS** (`internal`, `internal/core`, `modules/backlog`, `modules/billing`, `modules/maintenance`, `modules/workspace`, serta build biner server sukses).
- `pnpm check:semantic-css`: **PASS** (0 pelanggaran desain semantik).
- `pnpm check:boundaries`: **PASS** (0 pelanggaran batas `routes -> features -> shared` dan batas antar-fitur).
- `pnpm --filter web test:run`: **PASS** (27 file uji, 104 test lulus termasuk `StaffTeamManagementView.test.tsx`, `staffTeam.schema.test.ts`, `NotificationsInboxView.test.tsx`, `AdminBillingDashboard.test.tsx`, dan `StaffClientsView.test.tsx`).
- `pnpm --filter web typecheck`: **PASS** (`tsc --noEmit` 0 error).
- `pnpm --filter web build`: **PASS** (28/28 rute termasuk `/admin/developers` berhasil di-build).
- Catatan temuan pra-eksis di luar cakupan perubahan:
  - `node scripts/verify-module-removal.mjs backlog`: lulus pada seluruh tes Go backend di salinan terisolasi, namun gagal di `typecheck` salinan sementara karena stub `EngineerTodoDashboard` di dalam `scripts/verify-module-removal.mjs` belum menyertakan prop `deploySlot` (sudah ada sebelum perubahan ini).
  - `pnpm --filter web lint`: `next lint` pada Next.js 16 tidak lagi didukung sebagai subcommand CLI dan direktori `apps/web` belum memiliki `eslint.config.*`.
  - Verifikasi visual browser pada instance server lokal yang sudah berjalan sebelumnya belum dijalankan terhadap binary/build baru karena port `:3000` dan `:8085` masih ditempati proses dev yang sedang berjalan milik workspace.
