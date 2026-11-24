# Rencana Uji dan Laporan QA: P2b Sistem Desain dan Shell Aplikasi

Dokumen ini mendefinisikan rencana pengujian awal dan laporan QA eksekusi untuk P2b sesuai standar Aturan Global 2.9 dan spesifikasi `prompt.md`.

---

## 1. Lingkup dan Path Terkait
* **Path Diizinkan:**
  * `apps/web/src/shared/**` (tokens, ui, lib, hooks)
  * `apps/web/src/app/**` (shell layouts, nav, error boundaries, session contract)
  * `apps/web/src/routes/dev/**` (galeri dev UI)
  * `docs/contracts/design-system.md`
  * `docs/qa/p2b.md`
  * Penambahan unit test dan pengujian aksesibilitas.
* **Path Terlarang:**
  * `apps/api/**` (milik P2a)
  * `apps/web/src/features/**` (milik modul fitur)

---

## 2. Panduan Performa Diterapkan (Modern Web Guidance)
Sebelum pengerjaan kode, tool `modern-web-guidance` dijalankan dengan query terkait arsitektur dialog, aksesibilitas, formulir, responsive table, dan drawer:
1. **Dialog & Overlays (`dialog`):**
   * Menggunakan elemen native `<dialog>` untuk modal interupsi dengan `showModal()`.
   * Penanganan browser-native untuk focus trap, top layer, backdrop, dan penekanan tombol `Esc`.
   * Menerapkan CSS `overscroll-behavior: contain` pada `:modal` dan `::backdrop` untuk mencegah scroll chaining ke dokumen utama.
   * Tidak menambahkan atribut redundan seperti `role="dialog"` atau `aria-modal` pada elemen native `<dialog>`.
2. **Aksesibilitas (`accessibility`):**
   * Target sentuh interaktif minimum 44x44px.
   * Asosiasi eksplisit label form dengan kontrol (`htmlFor` dan `id`, `aria-describedby` untuk error dan help text).
   * Dukungan `prefers-reduced-motion` untuk menghormati preferensi pengguna sensitif animasi.
   * Rasio kontras teks minimum WCAG AA 4.5:1 untuk teks normal dan 3:1 untuk kontrol.
3. **Responsive Table (`responsive-table`):**
   * Wadah tabel memiliki scrollbar horizontal mandiri (`overflow-x: auto`) yang tidak memicu scrollbar horizontal pada keseluruhan halaman/layar.
4. **Font Optimization:**
   * Memakai system font stack yang elegan tanpa unduhan web font eksternal, menghasilkan 0 byte overhead font payload dan LCP instan tanpa flash of unstyled text.

---

## 3. Matriks Kasus Uji (Test Cases Matrix)

| ID | Kasus Uji | Kategori | Kriteria Keberhasilan | Metode Pengujian | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-01** | Token semantik lengkap di `tokens.css` | Design Tokens | Semua skala warna (slate, blue, emerald, amber, rose, cyan, purple), tipografi, spacing, radius, bayangan, z-index, durasi transisi tersedia dalam mode terang dan gelap | Static analysis & `check:semantic-css` | ⏳ Terencana |
| **TC-02** | Utilitas format regional | Format Lib | `formatRupiah`, `formatDate`, `formatDateTime`, `formatRelativeTime`, `formatNumber` menangani kasus normal, batas 0, negatif, jutaan, dan zona waktu Asia/Jakarta | Vitest unit test | ⏳ Terencana |
| **TC-03** | 27 Komponen Shared UI | Component UI | Seluruh 27 komponen terdefinisi dengan CVA, token semantik, varian lengkap, disable state, loading state | Component test & Gallery | ⏳ Terencana |
| **TC-04** | Kontrak Sesi (`app/session`) | Session | Tipe `Session` (status, user, org, permissions), `RequireAuth` redirect 401 ke login, `RequireRole` render 403, stub implementation bekerja | Vitest unit test | ⏳ Terencana |
| **TC-05** | Shell Aplikasi (`AuthLayout` & `AppLayout`) | App Shell | Sidebar responsif (drawer di mobile <768px, tetap di desktop ≥768px), topbar dengan tema toggle, menu akun, navigasi berbasis `nav.ts` | MCP browser & Vitest | ⏳ Terencana |
| **TC-06** | Halaman Error & Error Boundary | Error Handling | Halaman 403, 404, 500 informatif, RouteErrorBoundary menangkap error per rute, Suspense skeleton tanpa layout shift | Vitest & Route test | ⏳ Terencana |
| **TC-07** | Galeri Dev UI (`/dev/ui`) | Dev Tools | Menampilkan semua 27 komponen beserta seluruh state, switch mode terang/gelap interaktif | MCP Browser test | ⏳ Terencana |
| **TC-08** | Isolasi Build Produksi | Build & Security | Rute `/dev/ui` dan komponen galeri tidak disertakan dalam bundle produksi (`vite build`) | Vite build inspection test | ⏳ Terencana |
| **TC-09** | Kepatuhan CSS Semantik | Design Rules | `pnpm check:semantic-css` lulus 100% tanpa hex, raw colors, arbitrary sizes, atau inline style | `scripts/check-semantic-css.mjs` | ⏳ Terencana |
| **TC-10** | Kepatuhan Batas Arsitektur | Architecture | `pnpm check:boundaries` lulus (shared tidak impor app/features, dsb) | `scripts/check-feature-boundaries.mjs` | ⏳ Terencana |
| **TC-11** | Tes Aksesibilitas Otomatis (axe) | A11y | Seluruh komponen `shared/ui` lulus audit axe tanpa pelanggaran WCAG AA | `vitest-axe` | ⏳ Terencana |
| **TC-12** | Interaksi Keyboard & Focus Trapping | A11y | Dialog & DropdownMenu: focus trapped, Escape menutup, fokus kembali ke trigger | Vitest & Browser test | ⏳ Terencana |
| **TC-13** | Pengujian Browser Multi-resolusi | Responsive UX | Galeri `/dev/ui` dibuka di 375px, 768px, 1280px (terang & gelap), screenshot tersimpan di `docs/qa/evidence/p2b/`, 0 console error | Chrome DevTools MCP | ⏳ Terencana |
| **TC-14** | Anggaran Performa Bundle | Performance | Initial JS gzip di bawah 200 KB | Vite build analysis | ⏳ Terencana |

---

## 4. Log Eksekusi & Bukti
*(Bagian ini akan diperbarui secara progresif seiring langkah eksekusi berlangsung)*
