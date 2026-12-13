# Rencana Uji & QA — SEO Growth 100x (`gilabs.id`)

Dokumen ini mencatat rencana pengujian, target perbaikan SEO teknis, serta spesifikasi halaman baru berbasis data Google Search Console (`gilabs.id-Performance-on-Search-2026-12-13`).

## 1. Ringkasan Audit Data Search Console (3 Bulan Terakhir)
- **Baseline:** 39 klik total (27 dari kueri brand `gilabs`, 0 klik non-brand) dari 189 tayangan.
- **Temuan Kritis 1 (Kebocoran 404 URL Lama):** 19 dari 22 URL yang mendapat tayangan di GSC adalah URL lama (`/id/software-house`, `/id/sistem-informasi`, `/id/aplikasi-custom`, `/id/website-klinik`, `/id/jasa-website-*`, `/id/work-results/`, `/en/templates`, dll.) yang saat ini 404, sementara `/id` dan `/en` masih memakai redirect sementara (`permanent: false` / 307).
- **Temuan Kritis 2 (4 Peringatan Meta Description):** Rute `/`, `/cara-kerja`, `/pricing`, dan `/terms` melampaui panjang ideal 110-160 karakter.
- **Temuan Kritis 3 (Celah Intent Komersial & Utilitas):** Belum ada halaman khusus untuk kueri kategori berniat tinggi (`DaaS Indonesia`, `FDE Indonesia`) serta belum ada alat interaktif gratis (*engineering-as-marketing*) untuk kueri perbandingan biaya software di Indonesia.
- **Temuan Kritis 4 (AI SEO & Internal Linking):** Belum ada `llms.txt` / `llms-full.txt`, serta internal link footer perlu menautkan halaman pilar baru.

## 2. Panduan Modern Web Guidance yang Diterapkan
- **Accordion (`accordion`):** Menggunakan native `<details>` + `<summary>` (tanpa heading di dalam `<summary>`) dengan animasi progresif `::details-content` yang menghormati `prefers-reduced-motion`.
- **Brand-Consistent Forms (`brand-consistent-forms`):** Menggunakan kontrol HTML native (`<input type="range">`, `<input type="radio">`, `<input type="checkbox">`) bertema `accent-primary` dengan target sentuh minimal 44px (`min-h-11`), label eksplisit, dan `tabular-nums`.
- **Defer Rendering (`defer-rendering-heavy-content`):** Section di bawah fold memakai `.landing-deferred-section` (`content-visibility: auto; contain-intrinsic-size: auto none auto 38rem;`), sementara hero above-the-fold tidak ditunda.

## 3. Cakupan Implementasi
1. **Technical SEO & Redirects:**
   - Ubah `/id` dan `/en` menjadi permanent redirect (`permanent: true`) di `apps/web/next.config.ts`.
   - Petakan seluruh URL legacy dari `Halaman.csv` (`/id/software-house`, `/id/aplikasi-custom`, `/id/sistem-informasi`, `/id/website-klinik`, `/id/website-kontraktor-properti`, `/id/website-premium`, `/id/website-corporate`, `/id/work-results`, `/id/jasa-website-*`, `/id/templates`, `/en/templates`, serta catch-all `/id/:path*` & `/en/:path*`) dengan 301/308 permanent redirect ke rute tujuan paling relevan.
   - Rapikan 4 `meta description` yang kepanjangan pada `/`, `/cara-kerja`, `/pricing`, `/terms` menjadi 120-155 karakter.
   - Perbaiki typo `CRYD` -> `CRUD` pada `apps/web/src/features/landing/utils/mahasiswa.data.ts`.
   - Tambahkan `apps/web/public/llms.txt` dan `apps/web/public/llms-full.txt` (AI SEO).
   - Perbarui `apps/web/src/app/sitemap.ts` dan `apps/web/src/app/robots.ts`.
2. **Halaman Lean Baru (Pola Minimalis `/mahasiswa`: Tanpa Pill Badge, Tanpa Eyebrow):**
   - `/daas-indonesia` — Developer as a Service Indonesia (`Service` + `BreadcrumbList` + `FAQPage` JSON-LD).
   - `/fde-indonesia` — Forward Deployed Engineer Indonesia (`Service` + `BreadcrumbList` + `FAQPage` JSON-LD).
   - `/kalkulator-biaya-software` — Kalkulator interaktif gratis perbandingan biaya In-House vs Software House Proyekan vs DaaS GiLabs (`WebApplication` + `BreadcrumbList` + `FAQPage` JSON-LD).
3. **Internal Linking & Anti-Kanibalisasi:**
   - Tambah tautan footer pada `LandingView`, `MahasiswaView`, dan halaman lean baru ke `/daas-indonesia`, `/fde-indonesia`, dan `/kalkulator-biaya-software`.
   - Daftarkan 3 URL baru ke registri anti-kanibalisasi `docs/content-strategy.md` §5 dan catat ADR-026 di `docs/DECISIONS.md`.

## 4. Rencana Verifikasi & Hasil Akhir (LULUS)
- [x] `pnpm check:seo` — **LULUS** (18 rute publik, `robots.ts`, `sitemap.ts`, dan komponen gambar lulus standar SEO dengan **0 error dan 0 warning**; 4 warning panjang deskripsi sebelumnya telah teratasi).
- [x] `pnpm check:semantic-css` — **LULUS** (0 pelanggaran warna mentah, hex/rgb, arbitrary value, maupun inline style).
- [x] `pnpm check:boundaries` — **LULUS** (0 pelanggaran batas `routes -> features -> shared`).
- [x] `pnpm check:humanizer apps/web/src/content --strict` — **LULUS** (9/9 studi kasus skor 100/100).
- [x] `pnpm --filter web typecheck` (`tsc --noEmit`) — **LULUS** (0 error).
- [x] `pnpm --filter web test:run src/features/landing src/shared` — **LULUS** (22 file uji, 79/79 tes lulus termasuk `seoLandingPages.data.test.ts` 3/3 dan `softwareCalculator.data.test.ts` 6/6).
- [x] `pnpm --filter web build` — **LULUS** (Next.js 16.4.6 Turbopack; `/daas-indonesia`, `/fde-indonesia`, dan `/kalkulator-biaya-software` ter-prerender statis `○`).
- [x] Verifikasi HTTP server produksi lokal (`127.0.0.1:3100`):
  - Seluruh 18 URL warisan Search Console (`/id`, `/en`, `/id/software-house`, `/id/aplikasi-custom`, `/id/sistem-informasi`, `/id/website-klinik`, `/id/website-kontraktor-properti`, `/id/website-premium`, `/id/website-corporate`, `/id/work-results`, `/id/templates`, `/en/templates`, `/id/jasa-website-semarang`, `/id/jasa-website-bali`, `/id/jasa-website-medan`, `/id/jasa-website-surabaya`, `/id/jasa-website-malang`, `/id/jasa-website-solo`) mengembalikan **HTTP 308 Permanent Redirect** ke tujuan relevan.
  - `/llms.txt`, `/llms-full.txt`, `/sitemap.xml`, `/robots.txt`, `/daas-indonesia`, `/fde-indonesia`, dan `/kalkulator-biaya-software` mengembalikan **HTTP 200**.
- [x] Verifikasi visual & interaksi Chrome DevTools MCP:
  - `/daas-indonesia`: 1280px dark & 375px light tanpa horizontal overflow (`scrollWidth === innerWidth`), 5 FAQ `<details>` dapat dibuka-tutup, JSON-LD `BreadcrumbList` + `Service` + `FAQPage` ter-render di DOM, 0 JS/React error.
  - `/fde-indonesia`: 768px dark tanpa horizontal overflow, 5 FAQ `<details>` dapat dibuka-tutup, 0 JS/React error.
  - `/kalkulator-biaya-software`: 1280px dark & 375px light tanpa horizontal overflow; uji klik langsung `ERP/POS` + `12 bulan` + `Jalur prioritas FDE` memperbarui rekomendasi dari `Paket Starter (Rp 4.500.000/bln, Rp 27.000.000)` ke `Paket Scale (Rp 14.000.000/bln, Rp 168.000.000)`; tombol `Reset ke default` mengembalikan ke `Paket Starter`; 5 FAQ `<details>` dapat dibuka-tutup; 0 JS/React error.
  - *(Catatan: satu log HTTP 500 berasal dari `/api/v1/auth/me` saat backend Go tidak dijalankan secara lokal untuk pengecekan frontend statis.)*
