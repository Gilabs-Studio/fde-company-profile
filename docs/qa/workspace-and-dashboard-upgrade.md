# Rencana Uji: Workspace, Request Style Visualizer, & Minimalist Dashboard

Dokumen ini mencatat rencana uji, panduan performa/desain (`modern-web-guidance` & `antislop`), serta daftar verifikasi untuk peningkatan portal klien:
1. Menu `Workspace` (`/workspace`) dengan Live Chat SSE + polling fallback serta panel Konfirmasi Estimasi & Prioritas Fitur oleh developer.
2. Halaman baru pembuatan request super minimalis (`/requests/new`) dengan pemilih gaya UI (`clean`, `modern`, `maximal`, `normal`), pilihan tema warna (`obsidian`, `blue`, `emerald`, `amber`, `rose`, `violet`), dan live preview `UIStylePreview`.
3. Pembaruan `/dashboard` menjadi tampilan visualisasi minimalis tanpa ikon (`lucide-react`), menggunakan tipografi, `tabular-nums`, bar progres 4 tahap, dan tabel ledger terkelompok.

---

## 1. Catatan Panduan `modern-web-guidance`
* **`design-token-reactivity`**: Seluruh tema warna dan gaya pada live preview dikendalikan oleh atribut semantik `data-preview-color` dan `data-preview-style` dengan CSS custom properties di `tokens.css` & `base.css` (zero inline `style={{...}}`, zero raw hex di JSX/TS).
* **`color`**: Penambahan token `--color-success-subtle`, `--color-warning-subtle`, `--color-danger-subtle`, dan `--color-info-subtle` untuk mode gelap dan mode terang (`:root[data-theme="light"]`) menjaga kontras teks sesuai WCAG AA.
* **`css-layout` & `responsive-design`**: Tabel ledger di dashboard menggunakan pembungkus `overflow-x-auto`, workspace memakai tab panel di layar kecil (`< lg`), serta seluruh tombol memenuhi target sentuh minimum `44px` pada mobile.

---

## 2. Daftar Kasus Uji & Kriteria Lulus

### A. Backend & Isolasi Modul (`go test ./...`)
* `TestArchitectureImportBoundaries`: Memastikan `workspace` tidak mengimpor `backlog` maupun sebaliknya, dan `core` tidak mengimpor modul.
* `backlog_test.go`:
  * Validasi `ui_style` dan `color_theme` saat `CreateRequest` dan `UpdateRequest`.
  * `ConfirmEstimate` hanya oleh staf: menyimpan `estimated_duration`, `developer_note`, `roadmap_items`, `confirmed_at`, `confirmed_by_name`, serta `AutoPlan` transisi `inbox -> planned` + `StatusHistory`.
  * `UpdateRoadmap`: klien hanya bisa mengurutkan ulang item yang ada saat status `inbox`/`planned` (tidak mengubah status `done` atau judul), sedangkan staf bebas menambah/mengubah/menandai selesai.
* `workspace_test.go`:
  * Pembuatan pesan per channel (`general` dan `req:<id>`) dengan `TenantScope(orgID)`.
  * Isolasi tenant antar org (org B tidak melihat pesan/thread org A).
  * Broadcast `Hub` SSE mengirim pesan ke subscriber `orgID` yang tepat.

### B. Frontend Scanners, Typecheck, Unit Test, & Build
* `pnpm check:semantic-css`: 0 pelanggaran.
* `pnpm check:boundaries`: 0 pelanggaran (`routes -> features -> shared`).
* `pnpm --filter web typecheck`: 0 error TypeScript.
* `pnpm --filter web test:run`: Seluruh unit test Zod schema (termasuk `request.schema.test.ts` dan `workspace.schema.test.ts`) lulus.
* `pnpm build`: Production build Next.js dan Go binary lulus tanpa error.
* `pnpm qa:api`: Seluruh suite Bruno API lulus.
* `node scripts/verify-module-removal.mjs workspace` & `backlog`: Penghapusan modul bersih lulus tanpa merusak build/tes.

### C. Verifikasi Browser Langsung (`375px`, `768px`, `1280px` - Gelap & Terang)
* Console browser bebas error (`0 console errors`, `0 uncaught page errors`).
* Sidebar hanya bertambah satu menu `Workspace` tepat setelah `Dashboard`.
* `/dashboard`: 0 ikon di konten utama, KPI strip, filter tab, grouped ledger collapse/expand, 4-stage timeline bar, dan navigasi ke `/requests/new` & `/workspace`.
* `/requests/new`: Pemilihan 4 gaya UI dan 6 tema warna langsung mengubah visualisasi `UIStylePreview`, validasi inline Bahasa Indonesia berfungsi, submit berhasil mengarahkan ke `/workspace?request=<id>`.
* `/workspace`: Live chat mengirim pesan, konfirmasi estimasi & prioritas fitur dapat diisi staf dan diurutkan ulang oleh klien.

---

## 3. Hasil Eksekusi & Bukti QA

Seluruh pengujian otomatis dan verifikasi browser langsung lulus setelah perubahan kode terakhir:

* **Backend & Batas Modul (`go test ./...`)**: Seluruh paket lulus (`internal`, `core`, `backlog`, `billing`, `delivery`, `workspace`, dan paket `platform`).
* **Boundary & Semantic CSS Scanners**:
  * `pnpm check:semantic-css`: lulus (0 pelanggaran).
  * `pnpm check:boundaries`: lulus (0 pelanggaran aturan `routes -> features -> shared`).
* **Frontend Typecheck, Unit Tests, & Build**:
  * `pnpm --filter web typecheck`: lulus (0 error).
  * `pnpm --filter web test:run`: lulus (`7` berkas uji, `46/46` unit test lulus).
  * `pnpm --filter web build`: production build Next.js berhasil (17 rute).
* **API Suite (`pnpm qa:api`)**: Lulus (`45/45` request, `150/150` assertion, status PASS).
* **Penghapusan Modul Bersih (`scripts/verify-module-removal.mjs`)**:
  * Modul `workspace`: lulus (`go test`, `typecheck`, `vitest` 6 berkas / 44 test, `next build`).
  * Modul `backlog`: lulus (`go test`, `typecheck`, `vitest` 6 berkas / 34 test, `next build`).
* **Verifikasi Browser Langsung (`chrome-devtools-mcp`)**:
  * **Alur Staf (`staff@gilabs.id`)**: `/dashboard` bebas HTTP 4xx/5xx & 0 console error; `/workspace` otomatis memilih `PT Nusantara QA`, SSE berstatus `Live terhubung`, konfirmasi estimasi `"3 bulan (bertahap di 1 slot Starter)"` dengan 3 item prioritas fitur + `AutoPlan` ke `planned`, dan balasan chat terkirim; logout berhasil lewat `/account` (`Keluar dari Akun`).
  * **Alur Klien (`qa.client.2026@example.com`)**: Sidebar tetap 5 item dengan `Workspace` tepat setelah `Dashboard`; `/dashboard` memiliki `0` `<svg>` di `<main>`, KPI `1 dikonfirmasi`, collapse/expand grup `Antrean & Prioritas` berfungsi, dan baris request menampilkan estimasi, badge `Terencana`, serta `0/3 fitur`; `/workspace?request=...` menampilkan pesan developer, estimasi terkonfirmasi, dan pengurutan ulang item prioritas (`Pembelian & Stok Masuk` naik ke posisi `#1` dan persisten setelah reload).
  * **Halaman `/requests/new`**: Validasi kosong Bahasa Indonesia berfungsi, grid-2 form ringkas + pratinjau konsisten (sidebar + dashboard) pada `UIStylePreview` merespons 4 gaya (`clean`, `modern`, `maximal`, `normal`), 6 preset warna, dan native `<input type="color">` (`#RRGGBB`), submit mengarah ke `/workspace?request=<id>`.
  * **Tema & Responsivitas**: Palet tenang selaras `thread-management` (`#101010` dark, `#fafafa` light), toggle mode `dark` dan `light` via `Ganti tema tampilan` berfungsi; `scrollWidth <= innerWidth` dan `mainOverflow === false` pada `1280x800`, `768x1024`, serta `375x812` dengan `0` console error/warning.
  * **Dev Auth Sync (`.env`)**: `SyncDevUser` dan `config.Load` menyinkronkan `admin@example.com`, `engineer@example.com`, `owner@example.com`, dan `member@example.com` dengan kata sandi dev `.env` (`admin123`) saat startup `ENV=development`, diverifikasi login browser untuk `admin@example.com`.
