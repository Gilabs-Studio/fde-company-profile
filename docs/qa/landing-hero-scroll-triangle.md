# QA Report: Landing Hero Centered Layout, Scroll Story & Triangle Mosaic Opening

## 1. Scope & Implemented Changes
1. **Hero Initial Layout (`HeroOpeningSection.tsx` & `HeroCategoryPill.tsx`)**:
   - Mengubah layout awal hero menjadi rata tengah (vertikal dan horizontal) di atas background video `video-bg2.webm` (`hero-sticky-stage` + `hero-video-zoom-wrap`).
   - Menambahkan komponen `HeroCategoryPill` di atas judul dengan animasi kapsul utuh (`hero-pill-stage` + `hero-pill-badge-enter` / `hero-pill-badge-exit`, menganimasikan seluruh kapsul border, backdrop blur, ikon, dan teks secara bersamaan) untuk kategori aplikasi GiLabs: `Sistem ERP`, `Aplikasi CRM`, `Sistem Kasir POS`, `Website Perusahaan`, dan `Dashboard Internal` (dengan jeda otomatis saat hover/focus/click serta mode statis saat `prefers-reduced-motion: reduce`).
   - Mempertahankan teks judul `<h1>` `"Bangun aplikasi dengan tim engineering berlangganan"` dan 1 tombol CTA utama terpusat `"Mulai berlangganan"`.

2. **Scroll Choreography & 3 Sequential Descriptions (`useLandingHeroSequence.ts` & `triangleReveal.utils.ts`)**:
   - Saat scroll ke bawah, blok hero (pill, judul, tombol) bergeser ke atas (`translateY: 0 -> -96px`), memudar, dan blur keluar sementara background video tetap ter-pin dan mengalami zoom halus (`scale: 1 -> 1.24`).
   - Memindahkan deskripsi ke tengah layar pada posisi Y tetap (`hero-scroll-descriptions` & `hero-desc-item`) yang dipecah menjadi 3 kalimat fade-in / blur-in dan fade-out / blur-out bergantian:
     1. `"Dari website dan internal tools hingga aplikasi custom dan sistem ERP."`
     2. `"Pilih kapasitas pengerjaan sesuai kebutuhan bisnis Anda."`
     3. `"Seluruh kode sumber, database, dan data 100% milik Anda."`

3. **Triangle Mosaic Opening & Minimalist Synchronized White Showcase (`RequestShowcase.tsx`, `tokens.css`, `base.css`)**:
   - Meletakkan `<canvas class="triangle-ring-canvas">` langsung di awal `.hero-opening-shell` (`sticky top-0`, `margin-bottom: -100svh`, `z-30`) sehingga kemunculan *fade-in* jaring segitiga pra-pembukaan (`preRevealShimmer`) berada persis di titik tengah vertikal `(50%, 50%)` yang sama dengan teks deskripsi, lalu membuka section `RequestShowcase` (`#demo`) melalui `clip-path: path(...)` segitiga sama sisi (`computeTriangleClipPath`) bersama gelombang mozaik monokrom & aksen chromatic aberration RGB (`drawTriangleRingOverlay`).
   - Mempertahankan layout minimalis 2-kartu *overlap* yang dipusatkan secara vertikal (`min-h-svh flex flex-col justify-center`): kartu kiri berjalan otomatis dari **Tambah Fitur** lalu bertransformasi (`layoutId`) ke **Jadwal Gantt**, sementara kartu kanan menampilkan screenshot aplikasi asli ukuran penuh `1600 × 900` (`pos-floor-layout.webp`, `visit-planner-map.webp`, `sales-overview-analytics.webp`, `crm-deal-pipeline.webp`) dengan efek *progressive bottom transparency* (`mask-image`) yang menunggu kedua animasi kartu kiri selesai sebelum tampil tajam secara sinkron.
   - Menambahkan token tema independen pada `tokens.css` (`.landing-root` gelap dan `.landing-surface-white` putih `#fafafa`) serta adaptasi warna header (`landing-header[data-surface="hero|dark|light"]`) agar tampilan landing page konsisten di mode `dark` maupun `light`.

4. **Seamless White Website & Landing Page Showcase with Triangle Perimeter (`LandingWebsiteWall.tsx` & `useLandingParallaxWall.ts`)**:
   - Menyatukan section `#kemampuan` ke permukaan putih `.landing-surface-white` tanpa garis batas dengan section `#demo` di atasnya, menghapus border kartu serta caption overlay agar sederhana seperti galeri referensi, dan menyinkronkan warna navbar (`data-surface="light"`) melintasi seluruh zona putih (`isHeaderOverLightZone` di `useLandingHeroSequence.ts`).
   - Menyederhanakan teks judul menjadi ringkas dan *to the point*: `"Website & landing page. Desain cepat, responsif, dan siap pakai untuk bisnis Anda"`.
   - Tepi galeri memakai progressive transparency mask berundak halus dengan sudut membulat; mozaik segitiga dikembalikan hanya untuk pembukaan hero.
   - Mengoptimasi 20 pratinjau landing page ke rasio `16:9` (`960 × 540` WebP, 19–65 KB/file) di `apps/web/public/images/showcase/landing/`, tampil 2 kolom di mobile/tablet (`< 1024px`) dan 4 kolom di desktop (`>= 1024px`).

## 2. Modern Web Guidance Consulted
- `parallax-scroll-effects`: Menerapkan CSS Scroll-Driven Animations native (`view-timeline: --landing-wall block` + `animation-timeline` setelah shorthand `animation` di dalam `@supports ((animation-timeline: view()) and (animation-range: entry))`), menonaktifkan animasi pada `prefers-reduced-motion: reduce`, dan menyediakan fallback `IntersectionObserver` + `requestAnimationFrame` pada `useLandingParallaxWall.ts` untuk browser tanpa dukungan native.
- `optimize-image-priority`: Menggunakan `loading="lazy"` dan `decoding="async"` tanpa `fetchpriority="low"` pada gambar galeri di bawah lipatan layar (*below-the-fold*) agar tetap dimuat dengan prioritas normal saat mendekati viewport.
- `scrollytelling`: Memastikan ancestor sticky stage memakai `overflow-x: clip`, memisahkan ruang sticky scroll dengan spacer DOM di dalam content box (`showcase-reveal-spacer`), serta menyediakan fallback statis penuh untuk `prefers-reduced-motion: reduce`.
- `motion`: Menggunakan `clip-path` geometris untuk pembukaan portal putih dan membatasi animasi rotasi pill di dalam `@media (prefers-reduced-motion: no-preference)`.
- `efficient-background-processing` & `performance`: Menjalankan loop `requestAnimationFrame` canvas hanya saat berada di zona transisi aktif dan menjeda video saat tersembunyi oleh `RequestShowcase` penuh atau di luar viewport.
- `accessibility`: Mengelola `inert` pada `showcase-sticky-box` selama belum terbuka penuh agar fokus keyboard tidak masuk ke elemen yang belum tampil, serta tombol pill mendukung interaksi keyboard dan kontrol jeda.

## 3. Verification Results
- `pnpm check:semantic-css`: **PASS** (0 pelanggaran di `apps/web/src`)
- `pnpm check:boundaries`: **PASS** (0 pelanggaran arsitektur `routes -> features -> shared`)
- `pnpm --filter web typecheck`: **PASS** (0 error TypeScript)
- `pnpm --filter web test:run`: **PASS** (22 file tes, 94 tes lulus, termasuk `triangleReveal.utils.test.ts` dan `LandingHero.test.tsx`)
- `pnpm --filter web build`: **PASS** (`next build` sukses, 27/27 static routes ter-generate)
- `node scripts/verify-module-removal.mjs backlog`: **PASS** (modul `backlog` terverifikasi dapat dilepas bersih)
- **Browser QA (Chrome DevTools MCP on `http://localhost:3099`)**:
  - `1280x800` (mode dark & light): Hero terpusat, crossfade pill lancar, deskripsi 1-3 muncul di posisi Y tetap, transisi segitiga + RGB fringe membuka `RequestShowcase` putih tanpa celah (`boxTop: 0`), navbar berubah ke mode terang saat berada di atas `RequestShowcase` dan kembali gelap pada `#kemampuan`.
  - `768x1024` (light colorScheme): Tema landing page tetap konsisten (`heroBg: rgb(16, 16, 16)`, `showcaseBg: rgb(250, 250, 250)`), `overflowX: false`.
  - `375x812` (mobile touch, dark): Hero terpusat rapi, `overflowX: false`, transisi segitiga tetap pinned (`boxTop: 0`).
  - `prefers-reduced-motion: reduce`: Seluruh teks hero & 3 deskripsi + `RequestShowcase` tampil statis terbaca (`opacity: 1`, `clipPath: none`).
  - Console check: Tidak ada error JS/React maupun hydration warning (hanya respons `401` standar `/api/v1/auth/me` karena belum login dan backend API tidak dijalankan pada sesi preview statis).
