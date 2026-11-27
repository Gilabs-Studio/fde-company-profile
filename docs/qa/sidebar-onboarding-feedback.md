# Rencana & Laporan QA: Sidebar Developer Bebas, Onboarding Klien, dan Fitur Masukan

Tanggal: 2026-11-27
Scope:
1. Developer/Staff AppShell Sidebar: daftar project lintas organisasi tetap tampil di seluruh rute (`Bintang`, `Semua`, `Klien`), fitur bintang persisten, dan navigasi 1-klik ke workspace project.
2. Empty state Dashboard klien (`!isStaff` dan `projects.length === 0`): tanpa blok judul visual, tanpa container luar, menggunakan wizard onboarding interaktif 4 langkah dengan screenshot aplikasi asli (`.webp`) serta CTA `Buat Project Pertama`.
3. Fitur Masukan (`/feedback`): tombol `Masukan` tepat di atas tombol akun profil pada sidebar, halaman input minimalis lean, penyimpanan `core_feedbacks`, serta menu admin `Masukan` (`/admin/feedback`) khusus `staff_admin` dengan badge belum dibaca, filter, pencarian, paginasi, dan toggle status dibaca/belum dibaca.

## 1. Checklist Scanners, API, dan Browser QA
- [x] `pnpm check:semantic-css` lulus (0 pelanggaran)
- [x] `pnpm check:boundaries` lulus (0 pelanggaran)
- [x] `pnpm --filter web typecheck` lulus
- [x] `pnpm test` (`vitest run`: 19 file, 84 tes; `go test ./...`: seluruh package termasuk `TestFeedbackLifecycleAndRBAC`) lulus
- [x] `pnpm build` (Next.js production build & Go binary build) lulus
- [x] `pnpm verify:module-removal backlog` lulus
- [x] `pnpm qa:api` (53 request Bruno termasuk `tools/bruno/feedback/`, 175 assertion) lulus
- [x] Verifikasi Chrome DevTools MCP & screenshot di viewport `375px`, `768px`, `1280px` (Mode Gelap & Mode Terang) dengan 0 console error dan `scrollWidth <= innerWidth`

## 2. Bukti Click-Through Interaktif (Chrome DevTools MCP)
- **Sidebar Masukan (`owner@example.com`):** Klik link `Masukan` tepat di atas tombol `Menu Profil` -> membuka `/feedback` tanpa console error.
- **Form Masukan & Validasi (`/feedback`):** Klik `Kirim Masukan` saat kosong -> fokus berpindah ke textarea dengan `aria-invalid="true"` dan alert `Pesan masukan minimal 5 karakter.`; pilih radio `Kendala / Bug`, isi 76 karakter, klik `Kirim Masukan` -> tampil banner konfirmasi `role="status"`, textarea reset `0/2000`, dan `Riwayat masukan Anda (1)` muncul.
- **Proteksi RBAC (`/admin/feedback`):** Akses sebagai `owner@example.com` (`client_owner`) dan `engineer@example.com` (`staff_engineer`) -> keduanya mendapat `403 - Akses Ditolak`.
- **Empty State Onboarding Wizard (klien baru tanpa project):** `/dashboard` tidak merender blok judul visual maupun `threads-container`; langkah `01` s.d. `04` berpindah melalui pill dan tombol `Langkah Berikutnya` dengan keempat gambar `.webp` termuat utuh (`naturalWidth: 1280`); klik `Buat Project Pertama` -> membuka `BillingRequiredModal` dan menutup saat klik `Nanti Saja`.
- **Sidebar Developer Lintas Halaman (`engineer@example.com`):** Pada `/dashboard` dan `/assets`, seksi `Project` tetap tampil dengan tab `Bintang`, `Semua`, `Klien`, dan pencarian; klik `Bintangi Dashboard Internal / Admin` -> beralih ke tab `Bintang 1` -> reload halaman -> status bintang tetap tersimpan; klik project dari `/assets` -> langsung membuka `/workspace?request=...&org=...`.
- **Admin Inbox Masukan (`admin@example.com`):** Pada `/dashboard`, menu `Masukan` tampil di sidebar admin dengan badge `4`; klik -> membuka `/admin/feedback`; klik `Tandai Dibaca` pada item terbaru -> tombol berubah menjadi `Tandai Belum Dibaca`, header menjadi `3 belum dibaca`, dan badge sidebar turun menjadi `3`.

## 3. Aset & Bukti Screenshot
- Screenshot Onboarding (`1280x800`, `.webp`):
  - `apps/web/public/images/onboarding/step-1-create-project.webp`
  - `apps/web/public/images/onboarding/step-2-fde-estimate.webp`
  - `apps/web/public/images/onboarding/step-3-workspace-timeline.webp`
  - `apps/web/public/images/onboarding/step-4-delivery-assets.webp`
- Bukti QA Responsif (`375px`, `768px`, `1280px`, mode gelap & terang) tersimpan di `docs/qa/evidence/sidebar-onboarding-feedback/`.

## 4. Catatan Modern Web Guidance
- `content-first-noise-reduction`: Mengurangi noise dengan menempatkan riwayat masukan di elemen `<details>` pada `/feedback` dan menjaga bar tetap ringkas tanpa popup pengganggu.
- `form-fields-automatically-fit-contents`: Menggunakan `field-sizing: content` dengan `width: 100%`, `min-block-size`, dan `max-block-size` pada textarea masukan agar tumbuh vertikal stabil tanpa pergeseran horizontal.
- `forms`: Menggunakan `<fieldset>` + `<legend>` dengan radio button terlihat untuk 4 kategori masukan dan `<select>` untuk filter daftar panjang di panel admin, disertai validasi setelah interaksi dan fokus ke field error pertama saat submit gagal.
