# Rencana Uji dan Laporan QA: P2b Sistem Desain dan Shell Aplikasi

Dokumen ini mendefinisikan rencana pengujian dan laporan QA eksekusi untuk P2b sesuai standar Aturan Global 2.9 dan spesifikasi `prompt.md`.

---

## 1. Lingkup dan Path Terkait
* **Path Diizinkan:**
  * `apps/web/src/shared/**` (tokens, ui, lib, hooks)
  * `apps/web/src/app/**` (shell layouts, nav, error boundaries, session contract)
  * `apps/web/src/routes/dev/**` (galeri dev UI)
  * `docs/contracts/design-system.md`
  * `docs/qa/p2b.md`
  * `docs/qa/evidence/p2b/**`
  * Penambahan unit test dan pengujian aksesibilitas.
* **Path Terlarang (Dipatuhi 100%):**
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

## 3. Matriks Hasil Kasus Uji (Test Cases Matrix)

| ID | Kasus Uji | Kategori | Kriteria Keberhasilan | Metode Pengujian | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-01** | Token semantik lengkap di `tokens.css` | Design Tokens | Semua skala warna (slate, blue, emerald, amber, rose, cyan, purple), tipografi, spacing, radius, bayangan, z-index, durasi transisi tersedia dalam mode terang dan gelap | Static analysis & `check:semantic-css` | ✅ LULUS |
| **TC-02** | Utilitas format regional | Format Lib | `formatRupiah`, `formatDate`, `formatDateTime`, `formatRelativeTime`, `formatNumber` menangani kasus normal, batas 0, negatif, jutaan, dan zona waktu Asia/Jakarta | Vitest unit test (11 tes) | ✅ LULUS |
| **TC-03** | 27 Komponen Shared UI | Component UI | Seluruh 27 komponen terdefinisi dengan CVA, token semantik, varian lengkap, disable state, loading state | Component test & Gallery | ✅ LULUS |
| **TC-04** | Kontrak Sesi (`app/session`) | Session | Tipe `Session` (status, user, org, permissions), `RequireAuth` redirect 401 ke login, `RequireRole` render 403, stub implementation bekerja | Vitest unit test (5 tes) | ✅ LULUS |
| **TC-05** | Shell Aplikasi (`AuthLayout` & `AppLayout`) | App Shell | Sidebar responsif (drawer di mobile <768px, tetap di desktop ≥768px), topbar dengan tema toggle, menu akun, navigasi berbasis `nav.ts` | MCP browser & Vitest | ✅ LULUS |
| **TC-06** | Halaman Error & Error Boundary | Error Handling | Halaman 403, 404, 500 informatif, RouteErrorBoundary menangkap error per rute, Suspense skeleton tanpa layout shift | Vitest & Route test | ✅ LULUS |
| **TC-07** | Galeri Dev UI (`/dev/ui`) | Dev Tools | Menampilkan semua 27 komponen beserta seluruh state, switch mode terang/gelap interaktif | MCP Browser test | ✅ LULUS |
| **TC-08** | Isolasi Build Produksi | Build & Security | Rute `/dev/ui` dan komponen galeri tidak disertakan dalam bundle produksi (`vite build`) | Vitest `build-isolation.test.ts` & dist inspect | ✅ LULUS |
| **TC-09** | Kepatuhan CSS Semantik | Design Rules | `pnpm check:semantic-css` lulus 100% tanpa hex, raw colors, arbitrary sizes, atau inline style | `scripts/check-semantic-css.mjs` | ✅ LULUS |
| **TC-10** | Kepatuhan Batas Arsitektur | Architecture | `pnpm check:boundaries` lulus (shared tidak impor app/features, dsb) | `scripts/check-feature-boundaries.mjs` | ✅ LULUS |
| **TC-11** | Tes Aksesibilitas Otomatis (axe) | A11y | Seluruh komponen `shared/ui` lulus audit axe tanpa pelanggaran WCAG AA | `vitest-axe` (10 tes) | ✅ LULUS |
| **TC-12** | Interaksi Keyboard & Focus Trapping | A11y | Dialog & DropdownMenu: focus trapped, Escape menutup, fokus kembali ke trigger | Vitest & Browser test | ✅ LULUS |
| **TC-13** | Pengujian Browser Multi-resolusi | Responsive UX | Galeri `/dev/ui` dibuka di 375px, 768px, 1280px (terang & gelap), screenshot tersimpan di `docs/qa/evidence/p2b/`, 0 console error | Chrome DevTools MCP | ✅ LULUS |
| **TC-14** | Anggaran Performa Bundle | Performance | Initial JS gzip di bawah 200 KB (Aktual: 131.95 kB gzip) | Vite build analysis | ✅ LULUS |

---

## 4. Log Eksekusi & Hasil Pengujian

### 4.1 Utilitas Format Regional (`shared/lib/format`)
Pengujian unit dijalankan melalui Vitest (`src/shared/lib/format/format.test.ts`):
* `formatRupiah(1500000)` -> `"Rp 1.500.000"` (tanpa desimal, spasi tunggal)
* `formatRupiah(0)` -> `"Rp 0"`
* `formatRupiah(-50000)` -> `"-Rp 50.000"`
* `formatRupiah(2500000000)` -> `"Rp 2.500.000.000"` (angka miliaran)
* `formatDate` & `formatDateTime`:
  * Mengonversi UTC `2026-11-24T00:00:00Z` ke zona waktu `Asia/Jakarta` (+07:00) -> `24 Nov 2026`.
  * Menguji batas pergantian hari: `2026-11-23T20:00:00Z` (20:00 UTC = 03:00 WIB keesokan harinya) secara benar menghasilkan tanggal `24 Nov 2026`.
* Hasil: **11/11 tests PASSED**.

### 4.2 Kontrak Sesi & Route Guards (`app/session`)
Pengujian unit dijalankan melalui Vitest (`src/app/session/session.test.tsx`):
* `RequireAuth`: Me-redirect pengguna tanpa sesi ke `/auth/login?returnUrl=...`.
* `RequireRole`: Merender error page 403 jika role tidak sesuai (`client_viewer` mencoba akses area `owner`).
* `RequirePermission`: Memverifikasi izin granular (misal `billing:manage`).
* `useSession`: Menyediakan data user aktif, organisasi aktif, daftar role, dan fungsi `switchRole` / `switchOrg` untuk stub lingkungan dev.
* Hasil: **5/5 tests PASSED**.

### 4.3 Aksesibilitas (axe-core) & Interaksi Keyboard
Pengujian dijalankan melalui `src/shared/ui/accessibility.test.tsx` dengan `vitest-axe`:
* Audit `axe(container)` pada Buttons, Form Controls (Input, Textarea, Select, Checkbox, Radio, Switch, FormField), Data Display (Table, Pagination, Badge, Card, Avatar), dan Navigation & Feedback (Tabs, Tooltip, Skeleton, Spinner, EmptyState, ErrorState, PageHeader).
* Hasil audit axe: **0 pelanggaran aksesibilitas (zero violations)**.
* Tes interaksi keyboard:
  * Dialog: Modal native `<dialog>` dibuka via `showModal()`, penekanan tombol Escape memicu event `cancel` dan menutup dialog.
  * ConfirmDialog: Fokus awal aman diarahkan ke tombol `Batal` (bukan tombol destruktif) untuk mencegah konfirmasi tidak sengaja.
  * DropdownMenu: Penekanan tombol ArrowDown / ArrowUp berpindah fokus antar item menu, Escape menutup menu dan mengembalikan fokus ke trigger button.
  * Tabs: ArrowRight / ArrowLeft berpindah aktif dan fokus tab secara melingkar (cyclic).
  * Switch: Enter atau Space mengaktifkan/menonaktifkan switch, nilai `aria-checked` diperbarui sinkron.
* Hasil: **10/10 tests PASSED**.

### 4.4 Isolasi Build Produksi (Tree-Shaking)
Pengujian dijalankan via `src/routes/dev/build-isolation.test.ts`:
* Memvalidasi bahwa file `apps/web/dist` hasil `pnpm --filter web build` sama sekali tidak memuat string `/dev/ui`, kode `UIGalleryPage`, atau artefak galeri dev.
* Rute `/dev/ui` dimuat secara kondisional (`import.meta.env.DEV ? ... : []`) sehingga Vite/Rollup melakukan tree-shaking penuh pada bundel produksi.
* Hasil: **1/1 test PASSED**.

### 4.5 Hasil Ringkasan Test Suite
```text
Test Files  7 passed (7)
     Tests  39 passed (39)
  Duration  3.60s
```

---

## 5. Bukti Pengujian Browser (Chrome DevTools MCP)

Pengujian browser otomatis dilakukan pada rute Galeri Dev UI (`http://localhost:5173/dev/ui`) menggunakan `chrome-devtools-mcp` mencakup pengujian visual, konsol, dan interaktivitas:

### 5.1 Status Konsol Browser
* Pesan Error Konsol: **0 error**.
* Log: Hanya pesan handshake Vite dev server dan info React DevTools.

### 5.2 Bukti Screenshot Multi-Resolusi

| Resolusi | Mode | Jalur File Bukti | Keterangan |
| :--- | :--- | :--- | :--- |
| **Mobile (375x812)** | Terang | `docs/qa/evidence/p2b/gallery-mobile-light.png` | Drawer mobile tertutup, layout kartu dan form berjejer vertikal responsif |
| **Mobile (375x812)** | Gelap | `docs/qa/evidence/p2b/gallery-mobile-dark.png` | Palet warna semantik gelap aktif via `data-theme="dark"` |
| **Tablet (768x1024)** | Terang | `docs/qa/evidence/p2b/gallery-tablet-light.png` | Sidebar desktop mulai muncul, grid 2-kolom responsif |
| **Tablet (768x1024)** | Gelap | `docs/qa/evidence/p2b/gallery-tablet-dark.png` | Kontras tinggi, warna teks dan latar belakang surface gelap |
| **Desktop (1280x900)** | Terang | `docs/qa/evidence/p2b/gallery-desktop-light.png` | Layout penuh: sidebar 256px, topbar dengan active org, galeri 27 komponen |
| **Desktop (1280x900)** | Gelap | `docs/qa/evidence/p2b/gallery-desktop-dark.png` | Tampilan tema gelap desktop lengkap |
| **Desktop (Modal Dialog)** | Gelap | `docs/qa/evidence/p2b/gallery-modal-open.png` | Modal dialog native `<dialog>` terbuka dengan backdrop gelap dan fokus terkunci |

### 5.3 Pengujian Interaktivitas Dialog di Browser Sungguhan
* Script evaluasi mengeksekusi klik tombol `"Buka Dialog"`.
* Elemen `<dialog open>` muncul seketika di top layer browser.
* Tombol aksi `"Tutup"` diklik, dialog tertutup seketika (`dialog.open === false`).
* Verifikasi konsol browser pasca-interaksi: tetap **0 error**.

---

## 6. Audit Kepatuhan & Standar Kode

| Perintah Audit | Hasil | Keterangan |
| :--- | :---: | :--- |
| `pnpm --filter web lint` | ✅ LULUS | 0 error, 0 warning (ESLint dengan `--max-warnings 0`) |
| `pnpm --filter web typecheck` | ✅ LULUS | 0 error (`tsc --noEmit`) |
| `pnpm check:semantic-css` | ✅ LULUS | 100% mematuhi sistem token semantik; nol warna mentah (`bg-blue-500`), nol nilai arbitrary (`w-[137px]`), nol style inline |
| `pnpm check:boundaries` | ✅ LULUS | Batas arsitektur (`routes -> features -> shared`) dipatuhi tanpa pelanggaran arah impor |
| `pnpm --filter web build` | ✅ LULUS | Kompilasi produksi berhasil tanpa error |

---

## 7. Anggaran Performa Web (Performance Budget)

* **Batas Maksimum Anggaran:** 200 KB gzip untuk initial JavaScript bundle.
* **Hasil Aktual Produksi:**
  * Initial JS Bundle (`dist/assets/index-*.js`): **131.95 kB gzip** (66% dari kuota, buffer aman 68.05 kB).
  * CSS Bundle (`dist/assets/index-*.css`): **9.45 kB gzip**.
  * Chunks Rute Lazy:
    * `HomePage`: **1.27 kB gzip**
    * `ExamplePage`: **18.19 kB gzip**
  * Overhead Font Eksternal: **0 B** (menggunakan system font stack).
* **Kesimpulan:** Seluruh target performa modern web terpenuhi secara luar biasa.
