# Rencana Uji & Laporan QA: Pengalaman Industri, Parallax Showcase, & Menu Hover Navbar

**ID Prompt:** `industry-experience-and-nav`  
**Tanggal:** 2026-12-03  
**Target:**
1. Inner-image scroll-driven parallax di `IndustriesShowcaseSection` (`overflow: clip` pada placeholder kartu, gambar bagian dalam diperbesar `128%` dan bergerak halus saat scroll).
2. Klik masing-masing industri pada landing showcase menavigasi ke `/industry/<slug>` dan `/industry`.
3. Hover pada `Industry` di navbar menampilkan container melayang 2-grid: grid kiri berisi copywriting ringkas berbasis kejelasan masalah, grid kanan berisi daftar URL 7 industri.
4. Halaman `/industry` dan `/industry/[slug]` mengikuti konsep narasi dan animasi `refrence2.html` dengan sistem desain GiLabs (`tokens.css` & `base.css`), gambar bebas lisensi Unsplash yang dioptimasi lokal menjadi WebP, dan copywriting persuasif Bahasa Indonesia yang jelas, fokus pada masalah operasional pembaca, dan didukung bukti nyata tanpa klaim berlebihan.

---

## 1. Arah Desain & Kesesuaian Sistem Desain GiLabs

- **Tema & Permukaan:** Mengikuti pola halaman landing dan `/cara-kerja` GiLabs: kanvas gelap (`#101010` / `--landing-dark-bg`) untuk hero pembuka, FAQ, penjelajah industri lain, dan CTA penutup; serta permukaan putih editorial (`#fafafa` / `.landing-surface-white`) untuk bagian pendekatan 3 pilar, skenario interaktif, dan kapabilitas tambahan.
- **Tipografi & Warna Semantik:** Seluruh warna, batas, dan radius menggunakan token semantik di `tokens.css` dan kelas terpusat di `base.css` (nol warna hex/rgb/inline style di file komponen JSX agar lulus `check-semantic-css.mjs`). Overlay kartu gelap (`.ind-case-card`, `.ind-peek-card`, `.ind-pin-tag`) melakukan override token `--color-foreground`, `--color-muted-foreground`, dan `--color-border` ke nilai `--landing-dark-*` agar tetap kontras di atas `.landing-surface-white`.
- **Standar Copywriting Web:** Mengutamakan kejelasan sejak kalimat pertama, menerjemahkan kendala operasional nyata tiap sektor menjadi solusi sistem terukur, menghindari janji hasil mutlak, serta bebas karakter em-dash (`\u2014`).

---

## 2. Panduan Performa & Aksesibilitas (`Modern Web Guidance`)

- **`parallax-scroll-effects` & `scroll-entry-exit-effects`:** Menggunakan CSS Scroll-Driven Animations (`view-timeline`, `animation-timeline: view()`, `animation-range`) yang digated dengan `@supports ((animation-timeline: view()) and (animation-range: entry))`, hanya menganimasikan properti compositor (`transform`, `opacity`), disertai fallback JS `IntersectionObserver` + `requestAnimationFrame` bagi browser tanpa dukungan native, serta nonaktif otomatis pada `prefers-reduced-motion: reduce`.
- **`navbar`, `viewport-aware-dropdowns`, & `hovercard`:** Panel melayang `Industry` menggunakan struktur HTML semantik `<nav>` dengan `<Link>` + `<button aria-expanded aria-controls>` + native `popover="auto"`, jembatan hover `::before`, CSS Anchor Positioning (`position-area`, `position-try-fallbacks`) dalam `@supports`, serta fallback perhitungan posisi terclamp viewport (`getBoundingClientRect()`) dan penutupan via `Escape`, klik luar, atau `focusout`.
- **Aksesibilitas:** Target sentuh minimal `44px`, indikator fokus `:focus-visible` kontras tinggi, status `[aria-current="page"]` tidak mengandalkan warna saja, `aria-live="polite"` pada kartu perbandingan skenario interaktif, dan akordeon FAQ dengan `<button aria-expanded aria-controls>`.

---

## 3. Hasil Verifikasi Kasus Uji

| ID | Skenario | Metode Verifikasi | Status |
|---|---|---|---|
| TC-01 | Inner-image parallax pada `IndustriesShowcaseSection` dengan frame statis (`overflow: clip`, inner stage `128%`, transform berubah `-43.13px -> +20.49px` saat scroll) | Chrome DevTools MCP `evaluate_script` & inspeksi visual | Lulus |
| TC-02 | Klik item industri & preview card menavigasi ke `/industry/<slug>` (`/industry/manufaktur` diuji langsung) | Unit test `LandingHero.test.tsx` + Chrome DevTools MCP click navigation | Lulus |
| TC-03 | Navbar hover floating container 2-grid (`Industry`) pada mode gelap (`hero`) & terang (`light`) | Unit test `LandingHero.test.tsx` + Chrome DevTools MCP (`rect` dalam viewport, 7 link) | Lulus |
| TC-04 | Rute `/industry` dan 7 rute `/industry/[slug]` beserta `loading.tsx` & `sitemap.ts` | `pnpm --filter web build` (41/41 rute sukses, 7 SSG) + Chrome DevTools MCP | Lulus |
| TC-05 | Koreografi bertahap in-view pada seluruh gambar (kosong `stage=0` -> kontainer -> counting number berurutan -> dot/pin -> status & siklus otomatis tanpa klik tombol) | Unit test `IndustryView.test.tsx`, `numberCount.utils.test.ts`, & Chrome DevTools MCP (`stage=0..5`, RAF count, `segButtonCount=0`) | Lulus |
| TC-06 | Akordeon FAQ (`false -> true`), bebas em-dash (`\u2014`), background silk curtain `/industry`, & efek *under-curtain parallax reveal* FAQ pada `/industry` & `/cara-kerja` | Unit test `IndustryView.test.tsx`, `CaraKerjaView.test.tsx` + Chrome DevTools MCP (`entry 360px` / `entry 240px`, `matrix(1,0,0,1,0,0)`) | Lulus |
| TC-07 | Dukungan `prefers-reduced-motion: reduce` | Unit test matchMedia mock (`IndustryView.test.tsx`) + inspeksi CSS `base.css` | Lulus |
| TC-08 | Responsif 375px, 768px, 1280px (Mode Terang & Gelap) tanpa horizontal overflow | Chrome DevTools MCP + perbaikan CSS grid track `minmax(0, 1fr)` & bukti screenshot | Lulus |
| TC-09 | Validasi 28 aset WebP Unsplash bebas lisensi (`1200x750`) di `apps/web/public/images/industries/` | Pemeriksaan `file` & dimensi + network check `brokenImages: []` setelah scroll | Lulus |
| TC-10 | Kepatuhan CSS semantik, batas arsitektur, typecheck, test landing, dan build | `check:semantic-css`, `check:boundaries`, `tsc --noEmit`, `vitest run` (3 file / 11 tes lulus), `next build` | Lulus |

---

## 4. Ringkasan Eksekusi & Bukti Visual

- `pnpm check:semantic-css`: 0 pelanggaran.
- `pnpm check:boundaries`: 0 pelanggaran batas lapisan (`routes -> features -> shared`).
- `pnpm --filter web typecheck`: lulus (`tsc --noEmit` exit 0).
- `pnpm --filter web test:run src/features/landing/utils/__tests__/numberCount.utils.test.ts src/features/landing/components/__tests__/IndustryView.test.tsx src/features/landing/components/__tests__/LandingHero.test.tsx src/features/landing/components/__tests__/CaraKerjaView.test.tsx`: seluruh 4 file tes / 19 skenario lulus.
- `pnpm --filter web build`: lulus (exit 0), menghasilkan `/industry` dan 7 halaman statis SSG `/industry/[slug]`.
- **Optimasi Gambar Ultra-Low Size & LQIP:** Seluruh 28 gambar di `apps/web/public/images/industries/` (`1000x625`) terkompresi menjadi `12KB–37KB` (total `900KB`), 7 gambar `apps/web/public/images/showcase/industries/` (`640x800`) menjadi `15KB–34KB` (total `196KB`), serta 48 placeholder LQIP WebP 24px telah diregenerasi ke `apps/web/src/shared/lib/imagePlaceholders.ts` (`14.07 KB` raw) dan disambungkan lewat `<ProgressiveImage>` pada `IndustryView.tsx`.
- **Koreografi Bertahap In-View & Counting Numbers (Tanpa Klik):** Seluruh kontrol klik `.ind-seg-btn` dihapus; setiap foto hero dan 3 skenario industri mulai dalam keadaan bersih/kosong (`data-stage="0"`), kemudian saat memasuki viewport beranimasi 1 per 1 (kontainer kartu -> angka metrik `formatAnimatedMetric` menghitung naik via `requestAnimationFrame` -> dot/pin berdenyut -> status hasil & siklus otomatis antar-kasus dengan `prefers-reduced-motion: reduce` dan pause visibilitas tab).
- Bukti screenshot Chrome DevTools MCP tersimpan di `docs/qa/evidence/industry-experience-and-nav/`:
  - `landing-nav-hover-1280-dark.png`
  - `landing-nav-hover-1280-light.png`
  - `landing-industries-1280.png`
  - `industry-fnb-hero-1280-dark.png`
  - `industry-fnb-scenarios-1280-light.png`
  - `industry-fnb-hero-choreography-desktop.png`
  - `industry-fnb-scenario-empty-desktop.png`
  - `industry-fnb-scenario-settled-desktop.png`
  - `industry-fnb-scenario-settled-mobile.png`
  - `industry-fnb-silk-curtain-hero.png`
  - `industry-fnb-faq-under-curtain.png`
  - `cara-kerja-faq-under-curtain.png`
  - `industry-fnb-768-dark.png`
  - `industry-fnb-375-dark.png`
  - `industry-fnb-375-light.png`
