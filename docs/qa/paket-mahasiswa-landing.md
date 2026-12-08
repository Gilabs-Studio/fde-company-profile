# Rencana & Laporan QA: Halaman Paket Mahasiswa (`/mahasiswa`)

Dokumen ini mencatat rencana pengujian dan hasil verifikasi aktual untuk halaman pemasaran khusus **Paket Mahasiswa** (`/mahasiswa`) milik GiLabs (**PT Griya Innovations Labs**).

---

## 1. Lingkup & Arsitektur
- **Rute Publik Khusus:** `/mahasiswa` (terpisah dari navigasi B2B utama `LANDING_NAV_LINKS` agar persepsi nilai layanan korporasi tetap terjaga).
- **Tautan Silang Halus:**
  - Callout ringkas di bawah catatan `Tugas*` pada `PricingSection.tsx` menuju `/mahasiswa`.
  - Tautan `Paket Mahasiswa` pada footer `LandingView.tsx` dan `PricingView.tsx`.
  - Terdaftar pada `sitemap.ts`, `robots.ts`, dan `LANDING_EXACT_ROUTES`.
- **Desain Minimalis & Copywriting Gen-Z:**
  - Latar gradient semantik halus (`.mahasiswa-ambient-bg` menggunakan `var(--color-info)`, `var(--color-accent-blue)`, dan `var(--color-warning)` yang beradaptasi otomatis pada mode terang & gelap).
  - Tata letak vertikal ringkas (`Hero dengan CTA langsung Chat WhatsApp` -> `Scope Rp300rb` -> `Form Brief WA` -> `Mini FAQ`), tanpa input field di hero, tanpa sidebar pojok kiri atas, tanpa portofolio, tanpa tab switcher, dan maksimal 2 gaya font per section dengan sorotan warna semantik (`.mahasiswa-text-highlight`, tanpa font latin/serif).
  - Kontainer memakai boilerplate `threads-container` dan `threads-container-raised`.
- **Positioning & Batasan Paket:**
  - Harga tetap **Rp300.000 / project (sekali bayar)** vs langganan AI Rp367.520/bulan.
  - Batasan ketat: 1 project web CRUD sederhana atau landing dinamis (maks. 5-7 halaman, 1-2 role + login standar, 3-4 modul CRUD + 1 dashboard), selesai 1-3 hari kerja + 2x revisi minor, full source code + README, verifikasi KTM / `.ac.id`, kuota **10 slot/bulan**, bukan joki skripsi/makalah.
  - Add-on opsional: *Code Walkthrough 30 Menit* (`+Rp100.000`) dan *Tambah 1 Modul CRUD* (`+Rp150.000`).
- **Alur Transaksi:** 100% via WhatsApp (`https://wa.me/<nomor>?text=<encoded>`) menggunakan generator brief tervalidasi Zod menuju `NEXT_PUBLIC_WHATSAPP_NUMBER`.

---

## 2. Hasil Verifikasi

### A. Unit & Component Tests
- **Suite Baru Paket Mahasiswa (`mahasiswa.data.test.ts` & `MahasiswaView.test.tsx`):** **PASS** (2 file, 6 test lulus: normalisasi nomor WA, kalkulator estimasi mulai Rp300.000 + add-on, generator tautan `wa.me`, validasi Zod Bahasa Indonesia, sinkronisasi input hero -> textarea brief, fokus otomatis ke error pertama, nihil tablist/sidebar/portofolio/font latin, serta 4 FAQ `<details>`/`<summary>`).
- **Suite Landing Relevan (`CaraKerjaView.test.tsx`, `IndustryView.test.tsx`, `landingTransition.utils.test.ts`, `checkout.schema.test.ts`, `mahasiswa.data.test.ts`, `MahasiswaView.test.tsx`):** **PASS** (6 file, 27 test lulus).

### B. Validasi Statis, Batas Arsitektur & Build
- **Typecheck (`pnpm --filter web typecheck`):** **PASS** (`0` error TypeScript).
- **CSS Semantik (`pnpm check:semantic-css`):** **PASS** (`0` pelanggaran di seluruh `apps/web/src`).
- **Batas Arsitektur (`pnpm check:boundaries`):** **PASS** (`0` pelanggaran batas `routes -> features -> shared`).
- **Production Build (`pnpm --filter web build`):** **PASS** — Next.js 16.4.6 (Turbopack) selesai tanpa error; rute `○ /mahasiswa` ter-prerender statis (42/42 halaman).

### C. Inspeksi Browser Langsung, Responsivitas & Core Web Vitals (Chrome DevTools MCP)
- **Lingkungan Uji:** Server produksi lokal `pnpm --filter web start -p 3099` (`http://127.0.0.1:3099/mahasiswa`).
- **Responsivitas & Overflow (`scrollWidth <= innerWidth`):**
  - `1280x900` Light (`headerSurface: "light"`): `scrollWidth: 1274`, `innerWidth: 1280` (**0 horizontal overflow**).
  - `1280x900` Dark: `scrollWidth: 1274`, `innerWidth: 1280` (**0 horizontal overflow**).
  - `768x1024` Dark: `scrollWidth: 762`, `innerWidth: 768` (**0 horizontal overflow**).
  - `375x812` Mobile Touch Light: `scrollWidth: 375`, `innerWidth: 375` (**0 horizontal overflow**), target sentuh terukur `44px` (input/button) dan `60px` (FAQ summary).
- **Lighthouse Audit (`http://127.0.0.1:3099/mahasiswa` — Desktop & Mobile):**
  - **Accessibility:** **100**
  - **SEO:** **100**
  - **Agentic Browsing:** **100**
  - **Best Practices:** **96** *(1 temuan `errors-in-console` berasal dari pemeriksaan sesi `/api/v1/auth/me` saat server backend Go tidak dijalankan dalam pengujian frontend terisolasi).*
- **Performance Trace (Cold Load, `ignoreCache: true`):**
  - **LCP:** **183 ms** (TTFB `18 ms`, Render delay `164 ms`) — jauh di bawah ambang `2.500 ms`.
  - **CLS:** **0.00**.

### D. Pembaruan Knowledge Graph (`/graphify`)
- **Pembaruan Inkremental (`graphify update .`):** **PASS** — Graf diperbarui menjadi `4.312` node, `14.800` edge, dan `153` community pada `graphify-out/graph.json`, `graphify-out/graph.html`, dan `graphify-out/GRAPH_REPORT.md`.
- **Verifikasi Query (`graphify query "MahasiswaView"`):** Simbol `MahasiswaView()`, `MahasiswaViewProps`, `MahasiswaPage()`, dan `MahasiswaView.test.tsx` terindeks aktif di graf.
