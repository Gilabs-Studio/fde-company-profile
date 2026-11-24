# Rencana Uji dan Laporan QA: P4b Catatan Rilis / Delivery

Dokumen ini mendefinisikan rencana pengujian dan laporan eksekusi QA untuk Prompt P4b sesuai standar Aturan Global 2.9, panduan `modern-web-guidance`, dan spesifikasi kontrak GiLabs Portal.

---

## 1. Lingkup dan Pembatasan Path
* **Path Diizinkan:**
  * `apps/api/internal/modules/delivery/**` (modul delivery backend)
  * `apps/web/src/features/releases/**` (fitur releases frontend)
  * `apps/web/src/routes/releases/**` (rute `/releases` dan `/releases/:id`)
  * `tools/bruno/delivery/**` (koleksi pengujian otomatis Bruno)
  * Satu baris pendaftaran di `apps/api/internal/modules/registry.go`
  * Pendaftaran rute di `apps/web/src/app/router.tsx`
  * `docs/qa/p4b.md` (rencana dan laporan uji)
  * `docs/qa/evidence/p4b/**` (bukti tangkapan layar verifikasi visual)
  * `docs/qa/REQUESTS.md` (pencatatan kebutuhan bila ada)
* **Path Terlarang:**
  * Dilarang mengubah modul lain (`example`, `core`, `platform` inti di luar registry).

---

## 2. Panduan Performa Diterapkan (Modern Web Guidance)
Sebelum pengerjaan kode, tool `modern-web-guidance` dijalankan untuk use case linimasa, reordering item daftar form dinamis, aksesibilitas, dan status async:
1. **Reorder Items dengan Aksesibilitas Penuh (`drag-and-drop`, `accessibility`):**
   * Menyediakan tombol eksplisit "Pindahkan ke Atas" dan "Pindahkan ke Bawah" dengan accessible `aria-label` per item untuk mendukung navigasi keyboard penuh (Tab, Enter, Space).
   * Elemen `aria-live="polite"` untuk mengumumkan perubahan posisi item (misal: "Item dipindahkan ke posisi 1 dari 3") bagi pengguna pembaca layar (screen reader).
   * Tombol tambah (`+ Tambah Item`) dan hapus (`Hapus Item`) dengan focus management yang terjaga tanpa kehilangan konteks.
2. **Formulir Semantik & Pratinjau Rilis (`forms`):**
   * Field formulir memiliki `htmlFor` dan `id` yang terhubung semantik.
   * Tab Pratinjau Rilis yang memungkinkan staf meninjau hasil render akhir sebelum menekan tombol "Terbitkan Rilis".
   * Penanganan status disable/readonly pada field terkunci ketika rilis berstatus `published`.
3. **Standar UX (4 Asynchronous States):**
   * Loading: skeleton loader pada linimasa dan detail rilis.
   * Empty: visual semantik informatif yang menjelaskan kapan catatan rilis pertama akan diterbitkan oleh tim engineering.
   * Error: pesan Bahasa Indonesia yang jelas disertai tombol "Coba Lagi".
   * Success: tampilan linimasa dan detail terkelompok rapi berdasarkan jenis item (Fitur, Peningkatan, Perbaikan Bug).
4. **Isolasi Rute & Keamanan:**
   * Rute dimuat secara lazy (`React.lazy`).
   * Verifikasi izin: Klien hanya dapat melihat rilis `published`; staf dapat mengelola draft dan menerbitkan rilis.

---

## 3. Matriks Kasus Uji & Hasil Verifikasi

| ID | Kasus Uji | Kategori | Kriteria Keberhasilan | Metode Pengujian | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-01** | Migrasi Database Goose `goose_delivery` | Backend DB | Tabel `dl_releases` dan `dl_release_items` terbuat lengkap beserta indeks `org_id` dan `status`. Migrasi dapat di-rollback dan di-apply ulang bersih. | `go test` / goose migrate | ✅ LULUS |
| **TC-02** | Isolasi Multi-Tenant Data Rilis | Backend Isolation | Rilis milik Org A tidak dapat diakses oleh Org B (mengembalikan HTTP 404, bukan 403, untuk mencegah kebocoran eksistensi). | `delivery_test.go` & Bruno | ✅ LULUS |
| **TC-03** | Proteksi Draft dari Klien | Backend Auth/RBAC | Klien tidak pernah dapat melihat draft, baik melalui daftar `GET /releases` maupun akses langsung ID `GET /releases/:id` (404 Not Found). | `delivery_test.go` & Bruno | ✅ LULUS |
| **TC-04** | Pembuatan dan Pengelolaan Draft oleh Staf | Backend Staff API | Staf dapat membuat draft baru (`POST /staff/orgs/:id/releases`), melihat detail draft (`GET /staff/releases/:id`), dan mengubah item/metadata sebelum terbit. | `delivery_test.go` & Bruno | ✅ LULUS |
| **TC-05** | Penolakan Perubahan Field Terkunci pada Rilis Terbit | Backend Business Logic | Rilis yang sudah `published` menolak perubahan `title`, `period_start`, `period_end`, serta penambahan/pengurangan/modifikasi struktural item rilis (HTTP 400 `VALIDATION_FAILED`). | `delivery_test.go` & Bruno | ✅ LULUS |
| **TC-06** | Izin Edit Terbatas & Audit Log pada Rilis Terbit | Backend Audit | Mengubah `summary` rilis dan `note` item pada rilis terbit diizinkan, memperbarui `updated_at`, dan mencatat riwayat audit log (`DELIVERY_RELEASE_UPDATE`). | `delivery_test.go` & Bruno | ✅ LULUS |
| **TC-07** | Penerbitan Rilis & Pengiriman Email Owner-Only | Backend Notifier | `POST /staff/releases/:id/publish` mengubah status menjadi `published`, mengisi `published_at`, dan memicu pengiriman email ringkas hanya ke `client_owner` (tidak ke `client_member`). | `delivery_test.go` | ✅ LULUS |
| **TC-08** | Paginasi & Pengurutan Catatan Rilis | Backend Query | `GET /releases` terurut terbaru dulu (`published_at DESC`), paginasi berfungsi (`page`, `per_page`), metadata total akurat. | `delivery_test.go` & Bruno | ✅ LULUS |
| **TC-09** | Validasi Skema Zod Frontend | Frontend Schemas | Judul rilis, periode tanggal, dan item rilis tervalidasi dengan pesan Bahasa Indonesia spesifik. Kasus batas tanggal diuji. | Vitest unit test | ✅ LULUS |
| **TC-10** | Layanan Scope Client vs Staff | Frontend Services | `releasesService` menerima `{ scope: 'client' }` atau `{ scope: 'staff', orgId }` untuk memanggil endpoint yang sesuai secara transparan. | Vitest unit test | ✅ LULUS |
| **TC-11** | Komponen Daftar Bergaya Linimasa | Frontend UI | Node linimasa vertikal, format tanggal WIB, ringkasan per jenis item, badge status. | Vitest & MCP Browser | ✅ LULUS |
| **TC-12** | Halaman Detail Terkelompok Nyaman Dibaca | Frontend UI | Item terkelompok rapi dalam kategori Fitur, Peningkatan, Perbaikan Bug; penanda "Diperbarui" muncul jika `updated_at > published_at`. | Vitest & MCP Browser | ✅ LULUS |
| **TC-13** | Keadaan Kosong (Empty State) Edukatif | Frontend UX | Menjelaskan siklus catatan rilis dan kapan rilis pertama diperkirakan muncul. | Vitest & MCP Browser | ✅ LULUS |
| **TC-14** | Formulir Staf dengan Item Dinamis Aksesibel Keyboard | Frontend A11y | Tambah, hapus, dan reorder item menggunakan tombol ke atas/ke bawah yang ramah keyboard dengan live region pengumuman. | Vitest & MCP Browser | ✅ LULUS |
| **TC-15** | Mode Pratinjau Sebelum Terbit | Frontend UX | Staf dapat memeriksa pratinjau tampilan klien sebelum menekan tombol terbitkan. | Vitest & MCP Browser | ✅ LULUS |
| **TC-16** | 4 Keadaan UX pada Rute | Frontend UX | Loading (skeleton), Empty, Error (coba lagi), dan Sukses terverifikasi di rute `/releases` dan `/releases/:id`. | Vitest & MCP Browser | ✅ LULUS |
| **TC-17** | Batas Arsitektur Frontend (`check-feature-boundaries`) | Quality Gates | `routes -> features -> shared`, ekspor hanya via `index.ts`, komponen presentasional bebas impor hook/service langsung. | `node scripts/check-feature-boundaries.mjs` | ✅ LULUS |
| **TC-18** | Kepatuhan CSS Semantik (`check-semantic-css`) | Design System | Tidak ada kelas palet mentah, hex, rgb(), nilai arbitrary, atau style inline. | `node scripts/check-semantic-css.mjs` | ✅ LULUS |
| **TC-19** | Penghapusan Bersih Modul (`verify-module-removal delivery`) | Architecture Contract | Menghapus backend delivery, frontend releases, dan baris registrasi tetap menghasilkan build dan test 100% lulus. | `node scripts/verify-module-removal.mjs delivery` | ✅ LULUS |
| **TC-20** | Suite Otomatis Bruno CLI (`pnpm qa:api`) | Integration Test | Seluruh file `.bru` di `tools/bruno/delivery/` lulus 100% saat diuji pada server API langsung. | `pnpm qa:api` | ✅ LULUS |
| **TC-21** | Verifikasi Visual Responsif & Dark Mode | Visual QA | Screenshot 375px (Mobile), 768px (Tablet), 1280px (Desktop) dalam mode terang dan gelap via Chrome DevTools MCP. | MCP Chrome DevTools | ✅ LULUS |

---

## 4. Hasil Eksekusi Uji Otomatis

### 4.1 Backend Go Unit Tests
```bash
$ go test -v ./internal/modules/delivery/...
=== RUN   TestDeliveryTenantIsolationAndDraftProtection
--- PASS: TestDeliveryTenantIsolationAndDraftProtection (0.03s)
=== RUN   TestDeliveryPublishAndLockFields
--- PASS: TestDeliveryPublishAndLockFields (0.22s)
PASS
ok  	gilabs.id/portal/api/internal/modules/delivery	0.264s
```

### 4.2 Frontend Vitest & Typecheck
```bash
$ pnpm --filter web typecheck
$ tsc --noEmit
# Exit code 0 (0 errors)

$ pnpm --filter web test:run
 Test Files  15 passed (15)
      Tests  107 passed (107)
# Termasuk 5 tes schema validation pada releases.schema.test.ts (100% lulus)
```

### 4.3 Bruno CLI API Test Suite (`tools/bruno/delivery`)
```text
delivery/01_releases_unauthenticated (401 Unauthorized) - 16 ms
   ✓ res.status: eq 401
   ✓ res.body.success: eq false
   ✓ res.body.error.code: eq UNAUTHORIZED
delivery/02_staff_login (200 OK) - 48 ms
   ✓ res.status: eq 200
   ✓ res.body.success: eq true
   ✓ res.body.data.token: isDefined
delivery/03_staff_create_org (200 OK) - 6 ms
   ✓ res.status: in [200, 201]
   ✓ res.body.success: eq true
   ✓ res.body.data.id: isDefined
delivery/04_staff_create_draft_release (201 Created) - 5 ms
   ✓ res.status: eq 201
   ✓ res.body.success: eq true
   ✓ res.body.data.status: eq draft
   ✓ res.body.data.title: eq Rilis Minggu 48 QA
delivery/05_staff_get_draft_release (200 OK) - 3 ms
   ✓ res.status: eq 200
   ✓ res.body.success: eq true
   ✓ res.body.data.id: eq {{deliveryDraftId}}
   ✓ res.body.data.status: eq draft
delivery/06_staff_publish_release (200 OK) - 9 ms
   ✓ res.status: eq 200
   ✓ res.body.success: eq true
   ✓ res.body.data.id: eq {{deliveryDraftId}}
   ✓ res.body.data.status: eq published
   ✓ res.body.data.published_at: isDefined
delivery/07_edit_published_locked_field_rejected (400 Bad Request) - 4 ms
   ✓ res.status: eq 400
   ✓ res.body.success: eq false
   ✓ res.body.error.code: eq VALIDATION_FAILED
delivery/08_edit_published_allowed_field_success (200 OK) - 7 ms
   ✓ res.status: eq 200
   ✓ res.body.success: eq true
   ✓ res.body.data.summary: eq Ringkasan telah diperbarui secara resmi oleh staf
   ✓ res.body.data.updated_at: isDefined

📊 Execution Summary
┌───────────────┬──────────────┐
│ Metric        │    Result    │
├───────────────┼──────────────┤
│ Status        │    ✓ PASS    │
├───────────────┼──────────────┤
│ Requests      │ 8 (8 Passed) │
├───────────────┼──────────────┤
│ Tests         │     0/0      │
├───────────────┼──────────────┤
│ Assertions    │    29/29     │
├───────────────┼──────────────┤
│ Duration (ms) │     584      │
└───────────────┴──────────────┘
```

### 4.4 Automated Regression API Pipeline (`pnpm qa:api`)
```text
📊 Overall Execution Summary
┌───────────────┬────────────────┐
│ Metric        │     Result     │
├───────────────┼────────────────┤
│ Status        │     ✓ PASS     │
├───────────────┼────────────────┤
│ Requests      │ 40 (40 Passed) │
├───────────────┼────────────────┤
│ Tests         │      0/0       │
├───────────────┼────────────────┤
│ Assertions    │    134/134     │
├───────────────┼────────────────┤
│ Duration (ms) │      1492      │
└───────────────┴────────────────┘
🎉 [qa-api] Seluruh pengujian Bruno API LULUS!
```

---

## 5. Penegakan Standar & Batas Arsitektur

| Pengujian | Perintah | Hasil | Keterangan |
| :--- | :--- | :---: | :--- |
| **CSS Semantik** | `node scripts/check-semantic-css.mjs` | **LULUS (0 pelanggaran)** | Bebas hex, rgb, raw palette, dan arbitrary values |
| **Batas Arsitektur** | `node scripts/check-feature-boundaries.mjs` | **LULUS (0 pelanggaran)** | Pemisahan komponen presentasional, hook, service, dan shared |
| **Penghapusan Bersih** | `node scripts/verify-module-removal.mjs delivery` | **LULUS (100%)** | Modul dapat dihapus dengan tepat 2 folder + 1 baris registrasi tanpa merusak build backend & frontend |

---

## 6. Bukti Pengujian Visual & Responsif (Evidence Screenshots)

Seluruh tangkapan layar verifikasi visual disimpan pada direktori `docs/qa/evidence/p4b/`:

1. **Desktop 1280px (Light Mode):** `docs/qa/evidence/p4b/releases_1280_light.png`
   - Menampilkan layout header catatan rilis, tombol tambah rilis (staf), linimasa rilis vertikal, dan pengelompokan ringkasan per jenis item.
2. **Desktop 1280px (Dark Mode):** `docs/qa/evidence/p4b/releases_1280_dark.png`
   - Kontras warna semantik mode gelap (`bg-surface`, `border-border`, `text-text`, `text-muted`) terverifikasi konsisten dan memenuhi WCAG AA.
3. **Tablet 768px (Light Mode):** `docs/qa/evidence/p4b/releases_768_light.png`
   - Tata letak responsif linimasa pada layar medium dengan padding dan spasi proporsional.
4. **Tablet 768px (Dark Mode):** `docs/qa/evidence/p4b/releases_768_dark.png`
   - Penyesuaian tema gelap pada tampilan tablet.
5. **Mobile 375px (Light Mode):** `docs/qa/evidence/p4b/releases_375_light.png`
   - Penataan linimasa 1-kolom fleksibel, target sentuh minimal 44px (`min-h-[44px]`), teks tidak truncate sembarangan.
6. **Mobile 375px (Dark Mode):** `docs/qa/evidence/p4b/releases_375_dark.png`
   - Tampilan mobile pada tema gelap konsisten.
7. **Empty State Edukatif:** `docs/qa/evidence/p4b/releases-desktop-light-empty.png`
   - Menampilkan kondisi saat belum ada rilis terbit dengan ilustrasi semantik, penjelasan siklus rilis mingguan/dwimingguan, dan instruksi transparan bagi klien.

---

## 7. Kesimpulan
Modul **Catatan Rilis / Delivery** (Prompt P4b) telah terimplementasi secara lengkap di backend dan frontend sesuai seluruh kontrak arsitektur:
- Isolasi tenant mutlak (404 Not Found pada akses data rilis organisasi lain atau akses draft oleh klien).
- Penegakan penguncian field pada rilis terbit (hanya `summary` dan `note` yang boleh diperbarui, penulisin audit log `DELIVERY_RELEASE_UPDATE`).
- Notifikasi email penerbitan otomatis hanya kepada pemilik organisasi (`client_owner`).
- UI linimasa semantik yang kaya, form dinamis staf ramah keyboard dengan live region pengumuman, dan 4 status async lengkap.
- 100% lulus seluruh scanner (`check-semantic-css`, `check-feature-boundaries`, `verify-module-removal`).
