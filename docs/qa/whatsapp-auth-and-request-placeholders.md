# Laporan QA: Nomor WhatsApp pada Sign In / Sign Up & Animasi Placeholder di `/requests/new`

## 1. Ringkasan Implementasi
1. **Data Nomor WhatsApp untuk Dihubungi (`core_users.whatsapp` + Form Autentikasi, Checkout, Profil & Detail Klien)**:
   - **Database & Backend ([00004_add_user_whatsapp.sql](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/api/internal/core/migrations/00004_add_user_whatsapp.sql), [domain.go](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/api/internal/core/domain.go), [service.go](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/api/internal/core/service.go), [handler.go](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/api/internal/core/handler.go), [routes.go](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/api/internal/core/routes.go))**:
     - Menambahkan kolom `whatsapp` pada `core_users` beserta helper `NormalizeWhatsApp` (`0812...` / `812...` / `62812...` dinormalisasi ke `+62812...`).
     - `POST /api/v1/auth/register`: mewajibkan nomor WhatsApp valid saat pendaftaran akun baru.
     - `POST /api/v1/auth/login`: menerima `whatsapp` opsional untuk menyimpan/memperbarui kontak WhatsApp pengguna saat sign in tanpa memblokir akun lama maupun akun staf.
     - `POST /api/v1/auth/invites/:token/accept` & `PATCH /api/v1/auth/profile`: mendukung penyimpanan dan pembaruan nomor WhatsApp.
   - **Frontend ([SignUpForm.tsx](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/web/src/features/auth/components/SignUpForm.tsx), [LoginForm.tsx](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/web/src/features/auth/components/LoginForm.tsx), [AcceptInviteForm.tsx](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/web/src/features/auth/components/AcceptInviteForm.tsx), [CheckoutView.tsx](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/web/src/features/landing/components/CheckoutView.tsx), [ProfileSettings.tsx](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/web/src/features/account/components/ProfileSettings.tsx), [StaffClientDetailView.tsx](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/web/src/features/clients/components/StaffClientDetailView.tsx))**:
     - Field `Nomor WhatsApp` (`type="tel"`, `inputMode="tel"`, `autoComplete="tel"`) ditambahkan pada Sign Up (wajib), Sign In (opsional pembaruan kontak), Checkout Tamu (wajib), Terima Undangan (wajib), dan Pengaturan Profil.
     - Halaman staf `/clients/[id]` menampilkan kontak WhatsApp klien lengkap dengan tautan langsung `https://wa.me/...`.
2. **Animasi Ketik Placeholder Deskripsi & Contoh Sederhana Judul Fitur di `/requests/new`**:
   - Komponen [typing-placeholder.tsx](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/web/src/shared/ui/typing-placeholder.tsx) menampilkan animasi ketik halus (`TypingPlaceholderOverlay`) beserta tombol kontrol jeda/putar (`TypingMotionToggle` tanpa `aria-pressed` sesuai WCAG 2.2.2) dan fallback statis untuk `prefers-reduced-motion: reduce`.
   - Di [CreateRequestPageView.tsx](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/web/src/features/requests/components/CreateRequestPageView.tsx):
     - Placeholder `Deskripsi Project` mengetik contoh konkret (*landing page dengan isi katalog produk, daftar harga, testimoni pelanggan, dan tombol pesan langsung ke WhatsApp*, *aplikasi kasir toko*, *sistem pembukuan usaha*).
     - Placeholder `Nama Fitur` pada modal `Tambah Fitur Baru` mengetik contoh sederhana (*Buku Besar*, *Kasir*, *Katalog Produk*, *Stok Barang*, *Laporan Harian*) disertai keterangan tujuan pemecahan fitur agar mudah dipahami klien non-teknis.

## 2. Hasil Verifikasi
| Pemeriksaan | Cakupan | Hasil |
| --- | --- | --- |
| `cd apps/api && go test -count=1 ./...` | Seluruh package Go termasuk `TestRegisterCreatesOrgAndSession` (WhatsApp normalize, login update, profile update) | Lulus |
| `pnpm --filter web typecheck` | Pemeriksaan ketat TypeScript (`tsc --noEmit`) | Lulus |
| `pnpm --filter web test:run` | 17 file Vitest, 75 unit test (termasuk `AuthWhatsappForms.test.tsx` & `CreateRequestPageView.test.tsx`) | Lulus (75/75) |
| `node scripts/check-semantic-css.mjs` | Kepatuhan token CSS semantik di `apps/web/src` | Lulus |
| `node scripts/check-feature-boundaries.mjs` | Batas arsitektur `routes -> features -> shared` & komponen presentasional | Lulus |
| `pnpm --filter web build` | Build produksi Next.js seluruh rute | Lulus |
| `node scripts/verify-module-removal.mjs backlog` | Verifikasi penghapusan bersih modul `backlog` | Lulus |
| `node scripts/verify-module-removal.mjs workspace` | Verifikasi penghapusan bersih modul `workspace` | Lulus |
| `pnpm qa:api` | Koleksi Bruno API (45 request, 150 assertion) + uji langsung `POST /auth/register` & `POST /auth/login` dengan `whatsapp` | Lulus (150/150) |
| Chrome DevTools MCP (`/signup` & `/login`) | Verifikasi atribut DOM (`type="tel"`, `autocomplete="tel"`, `autocomplete="username"`) dan console bebas error runtime | Lulus |
| Graphify (`graphify-out/graph.json`) | Pembaruan graf AST inkremental (`2330 nodes, 7163 edges, 117 communities`) | Lulus |
