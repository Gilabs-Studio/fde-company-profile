# Rencana Uji & Laporan QA — Landing Section "Hasil Pekerjaan" (3D Circular Orbit `<TiltedCard />` + Scroll-Driven Ontology)

**ID Prompt:** `landing-work-showcase-tilted-ontology`  
**Tanggal:** 2026-12-02  
**Target:** Memperbarui section **"Hasil Pekerjaan"** (`#kemampuan`) pada landing page agar showcase kiri menampilkan 1 kartu `<TiltedCard />` utama dengan **2 kartu sisa mengorbit secara melingkar di belakang (kiri & kanan, blur + dim)** serta **badge judul dan `"Lihat cara kerja"` yang sedikit keluar dari batas kartu** sesuai `refrence2.html`, tersinkronisasi dengan daftar Ontology berbasis scroll di sisi kanan tanpa dependency baru.

---

## 1. Konteks `/graphify` & Panduan Performa

### Konteks `/graphify` & Showcase Editorial
Berdasarkan konteks produk GiLabs (`app.gilabs.id`), showcase difokuskan pada 3 pilar utama dengan mockup bergaya **Notion Editorial Minimalism** (`.webp` `16:9` utuh `object-contain`):
1. **Custom Software:** ERP, CRM, HRIS, inventory, procurement, hingga workflow management (`custom-software.webp` + `custom-software.webm`).
2. **AI & Automation:** AI assistant, chatbot bisnis, pemrosesan dokumen otomatis, dan workflow automation (`ai.webp` + `ai.webm`).
3. **Website & Digital Experience:** Company profile, landing page, customer portal, dan web application (`website.webp` + `website.webm`).

### Panduan Performa Diterapkan (`Modern Web Guidance`)
- **`scrollytelling` & Continuous 360° Background Orbit:** Menggunakan sticky scroll container (`--work-scroll-progress`) dengan passive scroll listener + rotasi orbit elips 360° berkelanjutan (`ORBIT_SPIN_SPEED = 0.36` rad/s, dijeda otomatis oleh `IntersectionObserver` & `visibilitychange` saat di luar viewport) yang dipadukan dengan 2nd-order spring (`ORBIT_OMEGA = 7.6`, `ORBIT_ZETA = 0.86`). Kartu utama diperbesar (`clamp(16.5rem, 85%, 38rem)`, `~575×323px` di desktop `1280px`) dan tetap tajam di tengah (`filter: none` agar 3D tilt `<TiltedCard />` utuh), sementara 2 kartu sisa terus berputar mengelilingi bagian belakang kartu utama tanpa memunculkan tooltip hover (`showTooltip={false}`).
- **Protruding 3D Badges (`refrence2.html`):** Badge judul (`top: -0.95rem; right: 0.85rem`) dan CTA `"Lihat cara kerja"` (`bottom: -1.05rem; left: -0.65rem`) dirender melalui `overlayContent` (`.tilted-card__overlay`, saudara dari `.tilted-card__face` yang `overflow: hidden`) sehingga keluar sedikit dari tepi kartu tanpa terpotong dan tetap mengikuti kemiringan 3D kartu aktif.
- **`animate-to-intrinsic-sizes` & `motion`:** Ekspansi deskripsi Ontology memakai `grid-template-rows: 0fr` → `1fr`, serta menghormati `@media (prefers-reduced-motion: reduce)` dengan fallback slot statis `[data-slot="active" | "next" | "prev"]`.

---

## 2. Hasil Kasus Uji

| ID | Skenario | Cara Verifikasi | Hasil | Status |
|---|---|---|---|---|
| TC-01 | Penghapusan kode & gambar lama | Cek ketiadaan `LandingWebsiteWall`, `useLandingParallaxWall`, `"AI boleh bantu"`, serta aset gambar lama yang tidak terpakai | Seluruh kode dan gambar lama telah dibersihkan; LQIP di `imagePlaceholders.ts` diperbarui | **LULUS** |
| TC-02 | Orbit 3 kartu & protruding badges | Render `#kemampuan`, cek 3 `.work-orbit-item` (`active`, `next`, `prev`) + posisi bounding rect `.work-orbit-badge-title` & `.work-orbit-badge-cta` | Kartu aktif tajam di depan (`z-index: 100`), 2 kartu sisa mengorbit simetris di kiri & kanan dengan `blur(4.2px) brightness(0.805)`, kedua badge keluar ~18–21px dari tepi kartu tanpa terpotong | **LULUS** |
| TC-03 | Flip & interaksi keyboard `<TiltedCard />` | `apps/web/src/shared/ui/__tests__/tilted-card.test.tsx` | Klik serta tombol `Enter` dan `Space` mengubah `aria-pressed` & menampilkan `backContent` | **LULUS** |
| TC-04 | Scroll-driven & klik orbit / Ontology | Chrome DevTools MCP di `1280x800` + `LandingHero.test.tsx` | Scroll maupun klik pada item Ontology atau kartu latar memutar orbit ke-3 kartu secara melingkar (`active` ↔ `prev` ↔ `next`) dan menganimasikan transisi badge | **LULUS** |
| TC-05 | `prefers-reduced-motion: reduce` | `tilted-card.test.tsx` + aturan `@media (prefers-reduced-motion: reduce)` di `base.css` | Loop animasi dimatikan dan posisi kartu jatuh ke slot CSS statis tanpa kehilangan visibilitas | **LULUS** |
| TC-06 | Responsif 375px, 768px, 1280px | Chrome DevTools MCP pada `1280x800`, `768x1024`, `375x812` | `overflowX: false` di ketiga viewport (`scrollWidth <= innerWidth`), tidak ada badge terpotong atau tabrakan dengan kolom Ontology | **LULUS** |
| TC-07 | Kepatuhan CSS Semantik & Boundary | `pnpm check:semantic-css` dan `pnpm check:boundaries` | 0 pelanggaran pada kedua linter | **LULUS** |
| TC-08 | Typecheck, Unit Test & Build | `pnpm --filter web typecheck`, `vitest run`, `pnpm --filter web build` | Typecheck 0 error, 6/6 test lulus (2 file), 31/31 route Next.js build sukses | **LULUS** |

---

## 3. Ringkasan Perintah yang Dijalankan

- `pnpm check:semantic-css` → exit `0` (0 pelanggaran CSS semantik).
- `pnpm check:boundaries` → exit `0` (0 pelanggaran batas arsitektur).
- `pnpm --filter web typecheck` (`tsc --noEmit`) → exit `0`.
- `pnpm --filter web test:run src/features/landing/components/__tests__/LandingHero.test.tsx src/shared/ui/__tests__/tilted-card.test.tsx` → exit `0` (`2 passed (2)`, `6 passed (6)`).
- `pnpm --filter web build` (`next build`) → exit `0` (31/31 routes ter-build tanpa error).

---

## 4. Bukti Visual (Screenshot)

- Desktop `1280x800`: [desktop-1280.png](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/docs/qa/evidence/landing-work-showcase-tilted-ontology/desktop-1280.png)
- Tablet `768x1024`: [tablet-768.png](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/docs/qa/evidence/landing-work-showcase-tilted-ontology/tablet-768.png)
- Mobile `375x812`: [mobile-375.png](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/docs/qa/evidence/landing-work-showcase-tilted-ontology/mobile-375.png)

---

## 5. Daftar File Utama

- `apps/web/src/features/landing/components/WorkShowcaseSection.tsx`
- `apps/web/src/features/landing/hooks/useLandingWorkShowcase.ts`
- `apps/web/src/features/landing/types/landing.types.ts`
- `apps/web/src/shared/styles/base.css`
- `apps/web/src/shared/ui/tilted-card.tsx`
- `apps/web/src/shared/lib/imagePlaceholders.ts`
- `apps/web/src/features/landing/components/__tests__/LandingHero.test.tsx`
- `apps/web/src/shared/ui/__tests__/tilted-card.test.tsx`

---

## 6. Addendum — Video Berurutan (2026-12-02)

- Gambar: `ai.png`, `custom-software.png`, `website.png` → WebP 1600px (~30–39 KB) di `apps/web/public/images/showcase/work/`, LQIP diregenerasi (`scripts/generate-image-lqip.mjs`). Gambar menjadi poster instan; video fade-in setelah event `playing`.
- Video (`media.gilabs.id/.../{custom-software,ai,website}.webm`): `src` kosong + `preload="none"` saat SSR (0 request sebelum section terlihat, terverifikasi). Hanya video aktif yang diunduh & diputar; video berikutnya di-prefetch `preload="metadata"` setelah video aktif `playing`.
- Pemutaran: `muted playsInline`, dijeda saat section keluar viewport (`IntersectionObserver` 0.4) / tab tersembunyi; dilewati saat `prefers-reduced-motion` dan `saveData`/2G. Saat `ended` → pindah ke kategori berikutnya (berputar kembali ke awal setelah yang terakhir).
- Verifikasi browser 1280px & 375px: klik Ontology → video kategori itu putar dari 0; seek ke akhir → otomatis ke berikutnya dan wrap ke `Custom Software`; pause saat scroll menjauh, resume saat kembali; `overflowX: false`.
