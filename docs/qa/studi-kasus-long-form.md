# Laporan QA: Studi Kasus Long-Form & Content Strategy Handoff

Dokumen ini mencatat rencana uji, daftar 9 URL studi kasus SSG, jumlah kata per berkas Markdown dari hasil linter `check:humanizer`, serta hasil eksekusi seluruh verifikasi otomatis.

---

## 1. Rencana Uji (Test Plan)

1. **Pipeline Markdown Internal (`simpleMarkdown.ts` & `MarkdownBlocks`)**:
   - Memastikan parsing frontmatter, heading H2 dengan anchor `id`, H3, paragraf, bullet list (`- `), ordered list (`1. `), note (`> `), dan diagram alur (```` ```flow ````) berjalan tanpa dependensi eksternal dan tanpa HTML injection.
2. **Integritas Konten & Anti-Kanibalisasi (`caseStudies.content.test.ts`)**:
   - Setiap slug di `CASE_STUDY_SLUGS` memiliki file `.md` di `apps/web/src/content/studi-kasus/`.
   - Frontmatter `title`, `description`, dan `kind` cocok dengan `caseStudies.data.ts`.
   - Jumlah kata body (`countWords`) >= 850 kata dengan gaya penulisan manusia (tanpa pengisi panjang berulang).
   - Tidak ada em-dash (`—`) maupun double-hyphen (` -- `).
   - Minimal terdapat 1 blok `flow` di setiap studi kasus.
   - `primaryKeyword` unik di seluruh studi kasus, `metaTitle <= 60` karakter tanpa `| GiLabs`, dan `metaDescription` berada pada rentang 110-160 karakter.
3. **Antarmuka Lean & Aksesibilitas (`CaseStudiesView.test.tsx`)**:
   - Judul H1 halaman indeks *"Dari masalah operasional ke software yang dipakai tim"*.
   - Menampilkan 4 label `Implementasi Nyata` dan 5 label `Skenario Referensi`.
   - Filter kategori memfilter daftar secara akurat.
   - Halaman detail merender daftar isi in-page (`#id`), menampilkan disclaimer transparan hanya untuk `kind: "reference"`, serta navigasi galeri screenshot berfungsi.
4. **Kepatuhan SEO, CSS Semantik, Batas Arsitektur, Typecheck, & Build**:
   - `pnpm check:humanizer apps/web/src/content/studi-kasus --strict` -> 0 error.
   - `pnpm check:seo` -> 0 error dan 0 warning pada rute `/studi-kasus*`.
   - `pnpm check:semantic-css` & `pnpm check:boundaries` -> lulus.
   - `pnpm --filter web test:run src/features/landing src/shared` -> seluruh unit test lulus.
   - `pnpm --filter web typecheck` & `pnpm --filter web build` -> sukses, `/studi-kasus/[slug]` menghasilkan 9 rute SSG (`●`).

---

## 2. Daftar 9 URL Studi Kasus & Jumlah Kata

| No | URL | Jenis | Jumlah Kata (`check:humanizer`) | Skor Humanizer |
| :---: | :--- | :--- | :---: | :---: |
| 1 | `/studi-kasus/salesview-erp-distributor-pos-crm` | Implementasi Nyata | 1104 kata | 100/100 |
| 2 | `/studi-kasus/crm-pharmaceutical-healthcare-ai` | Implementasi Nyata | 974 kata | 100/100 |
| 3 | `/studi-kasus/fiber-monitoring-proyek-lapangan` | Implementasi Nyata | 989 kata | 100/100 |
| 4 | `/studi-kasus/sitama-manajemen-magang-polines` | Implementasi Nyata | 990 kata | 100/100 |
| 5 | `/studi-kasus/sistem-sales-order-dan-penagihan-distributor` | Skenario Referensi | 1059 kata | 100/100 |
| 6 | `/studi-kasus/pos-resep-hpp-central-kitchen-fnb` | Skenario Referensi | 1076 kata | 100/100 |
| 7 | `/studi-kasus/sistem-purchase-requisition-approval-bertingkat` | Skenario Referensi | 1009 kata | 100/100 |
| 8 | `/studi-kasus/manajemen-teknisi-lapangan-work-order` | Skenario Referensi | 1078 kata | 100/100 |
| 9 | `/studi-kasus/dashboard-laporan-harian-multi-cabang` | Skenario Referensi | 1063 kata | 100/100 |

*(Catatan: `check-blog-humanizer.mjs` menghitung kata setelah menghapus blok kode pagar seperti ```` ```flow ````; pada parser `countWords(body)` yang menyertakan kata di blok alur kerja, seluruh 9 berkas terverifikasi >= 850 kata oleh `caseStudies.content.test.ts`.)*

---

## 3. Hasil Eksekusi Perintah Verifikasi

| Perintah | Hasil | Ringkasan Output Teramati |
| :--- | :--- | :--- |
| `node scripts/check-blog-humanizer.mjs --test-violations` | **LULUS (exit 0)** | Mendeteksi seluruh 13 pola AI-slop (`FAKE_CANDID_OPENER`, `NEGATIVE_PARALLELISM_CLUSTER`, `AI_TRANSITION_CRUTCH`, `LABEL_COLON_LIST_TEMPLATE`, dsb.) dengan skor artikel slop `0/100`. |
| `pnpm check:humanizer apps/web/src/content/studi-kasus --strict` | **LULUS (exit 0)** | Semua 9 artikel mendapat skor `100/100` dengan 0 error dan 0 warning. |
| `pnpm check:seo` | **LULUS (exit 0)** | 15 rute publik, `robots.ts`, `sitemap.ts`, dan komponen gambar lulus standar SEO (4 warning panjang meta description hanya berasal dari rute lama `/`, `/cara-kerja`, `/pricing`, `/terms`; `/studi-kasus*` 0 warning). |
| `pnpm check:semantic-css` | **LULUS (exit 0)** | Seluruh kode frontend mematuhi sistem desain semantik. |
| `pnpm check:boundaries` | **LULUS (exit 0)** | Seluruh batas arsitektur frontend (`routes -> features -> shared`) terpenuhi. |
| `pnpm --filter web test:run src/features/landing src/shared src/features/billing` | **LULUS (exit 0)** | 24 file test, 90 tests passed (mencakup `simpleMarkdown.test.ts`, `caseStudies.content.test.ts`, `CaseStudiesView.test.tsx`, `LandingHero.test.tsx`, `AboutUsView.test.tsx`, serta tes billing). |
| `pnpm --filter web typecheck` | **LULUS (exit 0)** | `tsc --noEmit` selesai tanpa error tipe. |
| `pnpm --filter web build` | **LULUS (exit 0)** | Next.js 16.4.6 menghasilkan 53/53 halaman statis: `/studi-kasus` sebagai `○` (Static) dan `/studi-kasus/[slug]` sebagai `●` (SSG) dengan 9 path. |
