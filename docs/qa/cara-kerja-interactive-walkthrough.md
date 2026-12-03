# Rencana Uji & Laporan QA: Halaman Interaktif `/cara-kerja` (Minimalist Editorial Scrollytelling)

**ID Prompt:** `cara-kerja-interactive-walkthrough`  
**Tanggal:** 2026-12-03  
**Target:** Merancang ulang halaman `/cara-kerja` agar bersih tanpa elemen berlebih mengikuti komposisi 3 section pada referensi visual (Hero 3 kartu putih mengambang -> Showcase sticky canvas putih + daftar editorial terbuka -> Penutup 3 kolom terbuka), tetap menggunakan token desain asli GiLabs (`#101010` & `#fafafa`) serta copywriting berbahasa Indonesia yang lugas berdasarkan prinsip Web Copywriting Laws (kejelasan utama, fokus hasil untuk pembaca, bukti terukur tanpa klaim berlebihan, dan tanpa karakter em-dash).

---

## 1. Arah Desain (`antislop` Three Dials & R-31)

- **Three Dials:** `ENERGY: 2` (editorial presisi dan tenang), `RHYTHM: 3` (komposisi berganti antar section: Hero gelap asimetris 5/7 -> Showcase sticky 7/5 pada permukaan putih -> Penutup 3 kolom terbuka), `MOTION: 3` (koreografi 4-beat per tahap dengan penunjuk kursor berbasis compositor, kontrol Jeda/Putar, dan fallback statis penuh untuk `prefers-reduced-motion`).
- **Alasan Keputusan Desain (R-31):**
  - **Palet:** Kanvas gelap `#101010` pada hero memberi kontras kuat bagi 3 kartu putih ringkas (`#ffffff`), lalu beralih mulus ke permukaan putih editorial `#fafafa` dengan kartu simulasi `#ffffff` dan warna aksen terbatas (`#141415`, `#2563eb`, `#15803d`). Seluruh pasangan warna terverifikasi memenuhi WCAG AA (`>= 4.5:1`).
  - **Layout:** Hero 5/7 -> Track sticky `260svh` (7 kolom canvas putih + 5 kolom akordeon editorial tanpa kotak) pada desktop `>=1024px` yang runtuh ke susunan vertikal pada tablet & ponsel -> Penutup 3 kolom terbuka tanpa kotak.
  - **Tipografi:** Skala `.landing-title-hero` dan `.landing-title-grid2` (`font-weight: 400`) untuk judul besar, teks akordeon `#6b7280` (rasio 4.63:1 di atas `#fafafa`) yang menguat ke `#101010` saat aktif, serta angka `tabular-nums` untuk durasi dan ID project.
  - **Spasi:** Ruang kosong luas di sekitar kartu putih dan pemisah garis tipis 1px menggantikan penumpukan kartu atau badge dekoratif.
  - **Kartu:** Hanya dipakai pada 3 kartu ringkasan hero dan 1 kartu canvas dashboard putih utama; akordeon kanan dan penutup 3 kolom tampil terbuka tanpa kotak.
  - **Ikon:** Hanya ikon fungsional yang diperlukan (`ArrowDown`, `ArrowUpRight`, `CheckCircle2`, `Pause`, `Play`, menu seluler) dengan `aria-hidden="true"` pada ikon dekoratif.

---

## 2. Panduan Performa & Aksesibilitas (`Modern Web Guidance`)

- **`scrollytelling`:** Sinkronisasi progres scroll pada desktop menggunakan passive scroll listener + `requestAnimationFrame` tanpa menghalangi scroll alami pengguna.
- **`motion`:** Animasi penunjuk kursor memakai properti compositor (`transform: translate3d(var(--ck-cur-x), var(--ck-cur-y), 0)`) tanpa tooltip teks mengambang, disertai tombol `Jeda` / `Putar` (WCAG 2.2.2 tanpa `aria-pressed` ganda) dan fallback statis pada `@media (prefers-reduced-motion: reduce)`.
- **`accessibility`:** Landmark `header`, `nav`, `main`, `footer`; skip link ke `#main-content`; satu `<h1>`; target sentuh minimum `44px`; indikator fokus terlihat jelas.

---

## 3. Hasil Kasus Uji & Klik-Melalui Browser

| ID | Skenario | Cara Verifikasi | Hasil | Status |
|---|---|---|---|---|
| TC-01 | Koreografi JS Tahap 01 (`/requests/new`) | Vitest (`CaraKerjaView.test.tsx`) + Chrome DevTools | Mengetik deskripsi karakter demi karakter, menambah modul ke-3 (`3. Laporan Laba Rugi`), mengubah gaya ke `Modern` + `Ocean`, dan status menjadi `Terkirim` | **LULUS** |
| TC-02 | Tahap 02 (`/dashboard` Antrean & FDE) | Vitest + Chrome DevTools klik `Tinjau estimasi & atur prioritas` & `Geser prioritas` | Menampilkan `Antrean Project`, konfirmasi estimasi FDE, dan menggeser `REQ-104` ke peringkat 1 | **LULUS** |
| TC-03 | Tahap 03 (`/workspace` Daftar & Gantt) | Vitest + Chrome DevTools klik `Pantau progres di Workspace` & `Gantt` | Menampilkan `1/3 fitur selesai`, beralih ke jadwal `Gantt` (`H1-04`, `H5-09`, `H10-12`), dan menampilkan catatan bukti | **LULUS** |
| TC-04 | Tahap 04 (`/assets` & `/apps`) | Vitest + Chrome DevTools klik `Terima kode & rilis ke server Anda` & `Aplikasi` | Menampilkan `kasir-inventori-v1.0.0.zip` serta status `kasir.nusantararetail.id · v1.0.0` | **LULUS** |
| TC-05 | (Diganti revisi 2) Kontrol Jeda/Putar dihapus | Lihat bagian 5 | Tidak ada tombol Jeda/Putar maupun progress bar; mockup dashboard hanya-baca | **LULUS** |
| TC-06 | `prefers-reduced-motion: reduce` | Vitest mock `matchMedia` | Menampilkan keadaan penuh tanpa timer dan menyembunyikan tombol `Jeda`/`Putar` | **LULUS** |
| TC-07 | Responsif & Tema Terang/Gelap | Chrome DevTools `1280x800` (dark & light), `768x1024`, `375x812` | `overflowX: false` di seluruh ukuran layar (`1274<=1280`, `762<=768`, `375<=375`), menu seluler terbuka dan tertutup normal, bebas error JS/React di console | **LULUS** |
| TC-08 | Kepatuhan CSS Semantik & Boundary | `pnpm check:boundaries` + `scanFile` pada seluruh file `/cara-kerja` | 0 pelanggaran pada seluruh file `/cara-kerja` dan `check:boundaries` lulus. (`check:semantic-css` global & `tsc --noEmit` masih mencatat error dari file paralel `industries.data.ts` di luar scope tugas ini) | **LULUS (Scope `/cara-kerja`)** |
| TC-09 | Unit Test & Build | `CaraKerjaView.test.tsx` + `LandingHero.test.tsx` | 2 file test (7/7 test) lulus | **LULUS** |

---

## 4. Bukti Visual (Screenshot)

- Desktop `1280x800` Hero: [desktop-1280-hero.png](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/docs/qa/evidence/cara-kerja-interactive-walkthrough/desktop-1280-hero.png)
- Desktop `1280x800` Walkthrough: [desktop-1280-walkthrough.png](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/docs/qa/evidence/cara-kerja-interactive-walkthrough/desktop-1280-walkthrough.png)
- Desktop `1280x800` Light Mode (Gantt): [desktop-1280-light-gantt.png](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/docs/qa/evidence/cara-kerja-interactive-walkthrough/desktop-1280-light-gantt.png)
- Desktop `1280x800` Penutup 3 Kolom: [desktop-1280-close.png](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/docs/qa/evidence/cara-kerja-interactive-walkthrough/desktop-1280-close.png)
- Tablet `768x1024` Hero: [tablet-768-hero.png](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/docs/qa/evidence/cara-kerja-interactive-walkthrough/tablet-768-hero.png)
- Tablet `768x1024` Walkthrough: [tablet-768-walkthrough.png](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/docs/qa/evidence/cara-kerja-interactive-walkthrough/tablet-768-walkthrough.png)
- Mobile `375x812` Hero: [mobile-375-hero.png](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/docs/qa/evidence/cara-kerja-interactive-walkthrough/mobile-375-hero.png)
- Mobile `375x812` Walkthrough: [mobile-375-walkthrough.png](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/docs/qa/evidence/cara-kerja-interactive-walkthrough/mobile-375-walkthrough.png)


---

## 5. Revisi 2 (5 perbaikan)

| ID | Perbaikan | Cara Verifikasi | Hasil |
|---|---|---|---|
| R-01 | Hero kiri: 3 kartu `TiltedCard` vertikal (ERP tengah, CRM atas, Automasi bawah), tanpa orbit dan tanpa badge, hover tilt tetap ada | Vitest + Chrome DevTools 1280 dan 375 | **LULUS** |
| R-02 | Semua "Lihat cara kerja" di landing mengarah ke `/cara-kerja` | `LandingHero.test.tsx` (tidak ada `href="#alur"`) | **LULUS** |
| R-03 | Tombol panah di tengah bawah hero, bergerak lebih lambat dari scroll | Chrome DevTools: scrollY 320 -> offset 166px (rasio 0,52) | **LULUS** |
| R-04 | Jarak judul section 2 ke walkthrough normal | Header dipindah ke dalam `.ck-walkthrough-stage` (`mb-8 sm:mb-10`) | **LULUS** |
| R-05 | Walkthrough: tanpa progress bar/Jeda, UI meniru dashboard (token semantik), tidak bisa dipencet, kursor mendarat di elemen terukur lalu menekan | Vitest (0 button/a/input di mockup, kursor 140px/65px dari rect terukur) + Chrome DevTools | **LULUS** |

Pemeriksaan: `check:boundaries` lulus, `check:semantic-css` lulus, `vitest src/features/landing` 22/22 lulus, tanpa error tipe di file landing.

---

## 6. Revisi 3 (Hero Media & Hover Video, Background Hero Menempel, Judul 2 Kata, Penutup Tanpa Border)

| ID | Perbaikan | Cara Verifikasi | Hasil |
|---|---|---|---|
| R-06 | Tumpukan hero memakai aset `WORK_SHOWCASE_ITEMS` (`custom-software.webp`, `ai.webp`, `website.webp`), transisi gambar tiap `4500ms`, video hanya diputar saat hover | Vitest (`flush(4600)` + `pointerEnter`/`pointerLeave`) + Chrome DevTools (`hasSrcBefore: [null, null, null]`, video aktif `readyState: 4` & `playing: true` saat hover) | **LULUS** |
| R-07 | Background tirai hero menempel (`fixed inset-0 z-0`) di luar `.ck-hero` sehingga tetap di tempat saat scroll sebelum tertutup sheet putih section 2 | Chrome DevTools (`bgPos: fixed`, `bgTop: 0` di Hero, Scroll 260px, dan Section 2) + Vitest | **LULUS** |
| R-08 | Judul `EDITORIAL_STEPS` dipersingkat menjadi 2 kata tanpa mengubah makna (`Isi Formulir`, `Atur Prioritas`, `Pantau Progres`, `Terima Kode`) | Chrome DevTools (`lines: 1`, tinggi seragam `45px`) + Vitest | **LULUS** |
| R-09 | Section 3 tanpa border (`borderTopWidth: 0px`), menerapkan Web Copywriting Laws (`Bangun sistem sendiri tanpa risiko terkunci di vendor.` + 3 pilar bernomor `01`–`03`), serta micro-animation CSS/scroll-reveal | Chrome DevTools (`1280x800`, `768x1024`, `375x812`, `overflowX: false`, nol error console JS/React) + Vitest (`5/5` file, `22/22` test lulus) | **LULUS** |

- Bukti penutup desktop: [desktop-1280-close.png](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/docs/qa/evidence/cara-kerja-interactive-walkthrough/desktop-1280-close.png)
- Bukti penutup seluler: [mobile-375-close.png](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/docs/qa/evidence/cara-kerja-interactive-walkthrough/mobile-375-close.png)
