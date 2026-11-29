# QA Plan: Per-Feature Independent Timelines, Draggable Workspace Gantt & Full-Screen `/requests/new` Studio

## Referensi & Modern Web Guidance
Panduan `modern-web-guidance` yang diterapkan (`/tmp/mwg-guide-720032-1795681134086.md` & `/tmp/mwg-guide-534686-1795674679797.md`):
- **`color`**: Menggunakan `color-mix(in oklab, ...)` alih-alih `in oklch` untuk pencampuran netral, selalu menyertakan icon/teks selain warna pada status, dan menerapkan `forced-color-adjust: none` hanya pada swatch pemilih warna (`Dominan`, `Sekunder`, `Aksen`).
- **`drag-and-drop`**: Menggunakan pointer capture (`setPointerCapture` pada pegangan `.drag-handle-touch` dengan `touch-action: none; user-select: none`), mendukung tombol `Escape` untuk batal, dan menyediakan tombol aksesibel `-1h` / `+1h` untuk keyboard.
- **`forms` & `accessibility`**: Memisahkan `<label>` yang jelas per field, fokus otomatis ke error pertama saat validasi gagal, tombol `type="button"` eksplisit untuk kontrol bantu, serta `aria-expanded` pada tiap kartu fitur.

---

## Skenario Uji

### 1. Backend Backlog (`00005_expand_ui_styles_and_palette.sql`)
- Kolom baru `ui_style_note`, `secondary_color`, `accent_color` serta perluasan check constraint `ui_style` (`clean`, `modern`, `maximal`, `normal`, `glassmorphic`, `clay`, `custom`).
- `POST /api/v1/requests` mendukung `kind` kosong (default `feature`), `roadmap_items` awal beserta `kind` & `description` per fitur, `ui_style_note`, dan `secondary_color`/`accent_color` (`#RRGGBB` opsional).
- `PATCH /api/v1/staff/requests/:id/roadmap` & `POST /api/v1/staff/requests/:id/roadmap` mempertahankan `start_date`, `end_date`, `kind`, dan `description` per fitur secara mandiri, memvalidasi `end_date >= start_date`, serta menggulung (`rollup`) rentang min/max ke `target_start_date` dan `target_end_date` project induk.

### 2. Full-Screen Studio `/requests/new` (Tanpa Sidebar)
- Tanpa `AppShell` sidebar; seluruh area terfokus pada konfigurasi kiri + pratinjau interaktif kanan yang besar dan bisa diklik (`Ringkasan`, `Analitik`, `Modul Fitur`, `Pengaturan`, toggle `Mingguan`/`Bulanan`, switch, dan CTA simulasi).
- Dropdown `Nama Project` dengan preset (`Landing Page`, `Company Profile`, dll.) + opsi `Lainnya (Ketik sendiri)` yang membuka input manual.
- Tidak ada dropdown `Kategori` di level project; kategori (`feature`, `improvement`, `integration`, `bug`, `question`) berada di setiap item **Request & Milestone Awal**.
- Pemilihan `Gaya UI` mencakup `Normal`, `Clean`, `Modern`, `Maximal`, `Glassmorphic`, `Clay`, dan `Custom` (input manual + overlay blur di preview).
- Pemilih 3 warna real-time (**Warna Dominan**, **Warna Sekunder**, **Warna Aksen**) + tombol `Acak Palet` dan preset cepat.

### 3. Workspace `/workspace?request=...`: Timeline Mandiri & Gantt Fitur Drag
- Setiap item di `Request & Milestone` menampilkan badge kategori, rentang tanggal mandiri, dan tombol expand `aria-expanded` untuk membaca/mengedit `Deskripsi` dan jadwal `Mulai`-`Target Selesai` fitur tersebut secara independen.
- Mode **Gantt Fitur** khusus Dev memungkinkan drag horizontal batang jadwal (geser `start_date`..`end_date`), resize tepi kanan (`end_date`), dan tombol `-1h`/`+1h`, lalu menyimpan langsung ke backend.

### 4. Browser E2E & Responsiveness
- Verifikasi lengkap alur Klien (`owner@example.com` di `/requests/new`) -> lanjut Dev (`admin@example.com` di `/workspace?request=...`) di `1280px`, `768px`, dan `375px` (gelap & terang) dengan `0` console error.

---

## Hasil Verifikasi Akhir
- **Migrasi Database (`apps/api`)**: `go run ./cmd/server migrate` menerapkan `00005_expand_ui_styles_and_palette.sql` (goose v5) - **LULUS**.
- **Backend Go Tests**: `go test -count=1 ./...` pada `apps/api` - **LULUS** (seluruh package ok).
- **Frontend Semantic CSS & Boundaries**: `pnpm check:semantic-css` dan `pnpm check:boundaries` - **LULUS**.
- **Typecheck & Production Build**: `pnpm --filter web typecheck` dan `pnpm --filter web build` - **LULUS**.
- **Frontend Unit Tests (`vitest run`)**: 11 file test / 58 test kasus (termasuk `request.schema.test.ts` 15 test, `CreateRequestPageView.test.tsx` 1 test, `FeatureGanttMini.test.tsx` 2 test, `GanttTimeline.test.tsx` 3 test) - **LULUS (58/58)**.
- **Verifikasi Penghapusan Modul (`verify-module-removal.mjs`)**: `backlog`, `billing`, dan `workspace` - **LULUS**.
- **Browser E2E (`chrome-devtools-mcp` di `:3001` <-> `:8086`)**:
  - Klien (`owner@example.com`): membuka `/requests/new` tanpa sidebar, menguji dropdown `Nama Project` + opsi `Lainnya (Ketik sendiri)`, menambah 2 fitur awal berkategori (`Fitur Baru` & `Integrasi`) + deskripsi, menguji pratinjau interaktif (`+ Aksi`, tab `Modul Fitur`, gaya `Glassmorphic`, `Clay`, dan overlay blur `Custom / Kustom` + palet 3 warna), lalu submit ke `/workspace?request=...` dan expand deskripsi fitur - `0` console error.
  - Dev (`admin@example.com`): membuka `/workspace?request=...`, expand & menyimpan perubahan deskripsi fitur, membuka tab **Gantt Fitur** (`FeatureGanttMini`), klik `Jadwalkan` dan `+1h` untuk menggeser tanggal fitur `11-26-11-28` -> `11-27-11-29` dengan rollup otomatis ke tanggal project induk - `0` console error pada `1280px` & `375px`.
