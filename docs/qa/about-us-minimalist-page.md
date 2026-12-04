# Rencana & Laporan QA: Halaman Tentang Kami German Modernist (`/about-us`)

Dokumen ini mencatat rencana pengujian dan hasil verifikasi aktual untuk halaman publik `/about-us` (**Tentang Kami**) milik GiLabs (**PT Griya Innovations Labs**).

---

## 1. Desain & Arsitektur yang Diterapkan
* **100% Bahasa Indonesia (termasuk Navbar & Footer):**
  * Label navigasi global pada `LandingHeader.tsx`: `Cara Kerja`, `Industri`, `Tentang Kami` (desktop, drawer seluler, dan `LANDING_NAV_LINKS`).
  * Metadata halaman `/about-us`: `title: "Tentang Kami"`, deskripsi Bahasa Indonesia penuh, tanpa em-dash (`—`).
* **Navbar Transparan Khusus `/about-us`:**
  * `useAboutUsPage.ts` mempertahankan `headerSurface: "hero"` secara permanen sehingga navbar tetap transparan tanpa latar belakang (`rgba(0, 0, 0, 0)`) di seluruh posisi scroll.
* **Tipografi Besar German Modernist & Grid Asimetris 2-Kolom (Y-Offset):**
  * `.about-display-hero` (`clamp(2.85rem, 6.6vw, 6rem)`, `font-weight: 700`), `.about-display-beat` (`clamp(2.5rem, 5.4vw, 5rem)`), dan `.about-display-cta` (`clamp(2.25rem, 4.6vw, 4.25rem)`).
  * Hero (`.about-hero-grid`), 3 beat cerita (`left-high` → `right-high` → `left-high`), serta section penutup (`.about-cta-grid`) memakai tata letak 2 kolom dengan posisi Y berseberangan (*top-left vs bottom-right* dan *bottom-left vs top-right*) disertai garis tipis struktural `.about-beat-copy-inner`.
  * Setiap section dan beat tetap mematuhi batas ketat **≤ 3 elemen font**.
* **Animasi Expanding Full-Window Image & Story Fade Beats:**
  * Gambar berbingkai (`hero-craft.webp`, 1600×900, 25 KB, `fetchPriority="high"`) membesar memenuhi 100% jendela (`inset: 0%`, `radius: 0px`) dan menjadi latar belakang gelap untuk 3 beat cerita yang melakukan *fade-in* / *fade-out* bergantian, lengkap dengan fallback `prefers-reduced-motion: reduce`.

---

## 2. Hasil Verifikasi
* **Unit & Component Tests (`pnpm --filter web exec vitest run src/features/landing/`):** **PASS** — 7 file test, 30 test lulus (`AboutUsView.test.tsx`, `LandingHero.test.tsx`, `CaraKerjaView.test.tsx`, `IndustryView.test.tsx`, dan unit test utils/schemas).
* **Typecheck (`pnpm --filter web typecheck`):** **PASS** — 0 error TypeScript (`tsc --noEmit`).
* **CSS Semantik (`pnpm check:semantic-css`):** **PASS** — 0 pelanggaran.
* **Batas Arsitektur (`pnpm check:boundaries`):** **PASS** — 0 pelanggaran (`routes -> features -> shared`).
* **Build (`pnpm --filter web build`):** **PASS** — Next.js 16.4.6 (Turbopack) selesai tanpa error; `/about-us` ter-prerender statis (`○ /about-us`).
* **Inspeksi Visual (`http://localhost:3000/about-us`):**
  * **1280px, 768px, 375px:** 0 horizontal overflow (`scrollWidth === innerWidth`), navbar transparan (`rgba(0, 0, 0, 0)`) tetap terjaga di seluruh posisi scroll, tipografi asimetris bergantian (`alasan` `left-high` → `tim` `right-high` → `kepemilikan` `left-high`) tampil tajam dan terbaca di atas latar foto penuh.
