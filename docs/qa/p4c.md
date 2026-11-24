# Laporan Hasil Uji QA: Prompt P4c - Billing Manual

Dokumen ini mencatat hasil pengujian menyeluruh untuk modul **Billing Manual** (`billing`) sesuai Aturan Global 2.9 dan spesifikasi Prompt P4c.

---

## 1. Lingkup Modul & Batasan Arsitektur
* **Backend:** `apps/api/internal/modules/billing/`
* **Frontend:** `apps/web/src/features/billing/`, `apps/web/src/routes/BillingPage.tsx` (rute `/billing`)
* **Registrasi:** 1 baris di `apps/api/internal/modules/registry.go` dan 1 baris rute di `apps/web/src/app/router.tsx`
* **Alat Pengujian:** `tools/bruno/billing/`, `scripts/qa-api.mjs`, unit test Go, Vitest, dan Chrome DevTools MCP

---

## 2. Matriks Kasus Uji & Hasil Verifikasi

### 2.1 Integritas Finansial & Perhitungan Uang (Tanpa Float)
* [x] **Zero-Float Money Path:** Seluruh total invoice dihitung dari akumulasi `qty * unit_price` baris item dengan tipe data murni `int64` (`BIGINT` di database). Tidak ada tipe `float32` / `float64` / `FLOAT`.
* [x] **Kasus Batas Uang:** Diuji via `TestFinancialCalculationNoFloat` (`billing_test.go`) dengan 10.000 item bernilai ratusan miliar Rupiah dan item bernilai 0. Presisi tepat 100% tanpa distorsi floating-point.
* [x] **Format Regional:** Tampilan UI menggunakan `formatRupiah` dari `@/shared/lib/format` (contoh: `Rp7.500.000`, `Rp15.000.000`, `Rp30.000.000`).

### 2.2 Transisi Status, Idempotensi, & Perhitungan Tanggal Kalender
* [x] **Idempotensi Konfirmasi Pembayaran:** Memanggil `confirmPayment` berkali-kali pada pembayaran yang sama hanya memperpanjang masa aktif langganan tepat satu kali (1 bulan kalender) dan tidak menduplikasi slot pengerjaan. Terverifikasi pada `TestConfirmPayment_Idempotent`.
* [x] **Penambahan Bulan Kalender Presisi (`AddCalendarMonth`):**
  - Akhir bulan: 31 Januari 2025 -> 28 Februari 2025.
  - Tahun kabisat: 29 Februari 2024 -> 29 Maret 2024 (dan 31 Jan 2024 -> 29 Feb 2024).
  - Pergantian tahun: 31 Desember 2025 -> 31 Januari 2026.
  - Terverifikasi pada `TestAddCalendarMonth_EdgeCases`.
* [x] **Aturan Void Invoice:** Void hanya diizinkan untuk invoice berstatus `draft` atau `sent` yang belum memiliki pembayaran terkonfirmasi. Invoice berstatus `paid` menolak pembatalan dengan pesan validasi jelas. Terverifikasi pada `TestVoidInvoice_Rules`.
* [x] **Penolakan Pembayaran:** Penolakan bukti pembayaran wajib menyertakan `review_note` (minimal 5 karakter). Validasi dites pada unit test backend `TestRejectPayment_RequiresNote`, schema Zod frontend `billing.schema.test.ts`, dan Bruno test `09_staff_reject_payment_validation.bru`.

### 2.3 Keamanan Berkas Bukti Bayar & Multi-Tenant (IDOR)
* [x] **Deteksi Magic Bytes:** Berkas palsu (misal berkas teks dinamai `.png` atau skrip PHP) ditolak secara otomatis oleh `platform/storage` via sniffing byte awal (`image/png`, `image/jpeg`, `application/pdf`). Terverifikasi pada `TestUploadPayment_FakeAndOversizedFiles`.
* [x] **Batas Ukuran 5 MB:** Berkas melebihi 5.242.880 bytes ditolak baik di sisi klien (Zod) maupun backend (`ErrFileTooLarge`).
* [x] **Penyimpanan Terisolasi:** Berkas disimpan di luar root web/folder publik (`uploads/private/...`) dengan nama acak UUIDv7.
* [x] **Proteksi Anti-IDOR (TenantScope):** Pengguna dari Organisasi B yang mencoba mengunduh bukti transfer Organisasi A menerima status **404 Not Found** (bukan 403) agar tidak membocorkan eksistensi resource. Terverifikasi pada `TestMultiTenantIsolation_IDORProtection`.
* [x] **Penyembunyian Draft Invoice:** Klien hanya dapat melihat status `sent`, `paid`, atau `void`. Invoice berstatus `draft` selalu menghasilkan **404 Not Found** bagi sesi klien. Terverifikasi pada `TestClientCannotSeeDraftInvoice`.

### 2.4 Sinkronisasi Kuota Slot & Kapasitas (Integrasi Core)
* [x] Staf memasang paket langganan ke organisasi (`PUT /staff/orgs/:id/subscription`) memperbarui `core_orgs.active_slot_limit` melalui `core.Orgs.SetActiveSlotLimit`.
* [x] Perubahan paket mencatat riwayat audit sistem (`core_audit_logs`).
* [x] Seed katalog: Starter (Rp7.500.000, 1 slot), Growth (Rp15.000.000, 2 slot), Scale (Rp30.000.000, slot manual). Seluruh dokumentasi dan UI mencantumkan label "Katalog Hipotetis".

---

## 3. Hasil Eksekusi Uji Otomatis

### 3.1 Backend Go Unit Tests
```bash
$ go test -v ./internal/modules/billing/...
=== RUN   TestAddCalendarMonth_EdgeCases
--- PASS: TestAddCalendarMonth_EdgeCases (0.00s)
=== RUN   TestFinancialCalculationNoFloat
--- PASS: TestFinancialCalculationNoFloat (0.00s)
=== RUN   TestAssignSubscriptionUpdatesActiveSlotLimit
--- PASS: TestAssignSubscriptionUpdatesActiveSlotLimit (0.42s)
=== RUN   TestConfirmPayment_Idempotent
--- PASS: TestConfirmPayment_Idempotent (0.31s)
=== RUN   TestRejectPayment_RequiresNote
--- PASS: TestRejectPayment_RequiresNote (0.19s)
=== RUN   TestUploadPayment_FakeAndOversizedFiles
--- PASS: TestUploadPayment_FakeAndOversizedFiles (0.12s)
=== RUN   TestMultiTenantIsolation_IDORProtection
--- PASS: TestMultiTenantIsolation_IDORProtection (0.24s)
=== RUN   TestClientCannotSeeDraftInvoice
--- PASS: TestClientCannotSeeDraftInvoice (0.18s)
=== RUN   TestVoidInvoice_Rules
--- PASS: TestVoidInvoice_Rules (0.21s)
PASS
ok  	gilabs.id/portal/api/internal/modules/billing	1.68s
```

### 3.2 Frontend Vitest & Typecheck
```bash
$ pnpm --filter web typecheck
$ tsc --noEmit
# Exit code 0 (0 errors)

$ pnpm --filter web test:run
 Test Files  15 passed (15)
      Tests  107 passed (107)
# Termasuk 11 tes pada billing.schema.test.ts (100% lulus)
```

### 3.3 Bruno CLI API Test Suite (`pnpm qa:api`)
```text
📊 Execution Summary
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
│ Duration (ms) │      1883      │
└───────────────┴────────────────┘
🎉 [qa-api] Seluruh pengujian Bruno API LULUS!
```

---

## 4. Penegakan Standar & Batas Arsitektur

| Pengujian | Perintah | Hasil | Keterangan |
| :--- | :--- | :---: | :--- |
| **CSS Semantik** | `node scripts/check-semantic-css.mjs` | **LULUS (0 pelanggaran)** | Bebas hex, rgb, raw palette, dan arbitrary dimensions |
| **Batas Arsitektur** | `node scripts/check-feature-boundaries.mjs` | **LULUS (0 pelanggaran)** | Pemisahan komponen presentasional, hook, service, dan shared |
| **Penghapusan Bersih** | `node scripts/verify-module-removal.mjs billing` | **LULUS (100%)** | Modul dapat dihapus dengan tepat 2 folder + 1 baris registrasi tanpa merusak build backend & frontend |

---

## 5. Bukti Pengujian Visual & Responsif (Evidence Screenshots)

Seluruh tangkapan layar disimpan pada direktori `docs/qa/evidence/p4c/`:

1. **Desktop 1280px (Light Mode):** `docs/qa/evidence/p4c/billing_1280_light.png`
   - Menampilkan layout kartu paket langganan, notice katalog hipotetis, serta tabel riwayat tagihan dengan filter tabs.
2. **Desktop 1280px (Dark Mode):** `docs/qa/evidence/p4c/billing_1280_dark.png`
   - Kontras warna semantik mode gelap (`bg-surface`, `text-text`, border halus) terverifikasi rapi.
3. **Tablet 768px (Light Mode):** `docs/qa/evidence/p4c/billing_768_light.png`
   - Tata letak responsif 2-kolom pada informasi periode dan tabel tagihan scrollable horizontal.
4. **Tablet 768px (Dark Mode):** `docs/qa/evidence/p4c/billing_768_dark.png`
   - Penyesuaian kontras token semantik di perangkat tablet.
5. **Mobile 375px (Light Mode):** `docs/qa/evidence/p4c/billing_375_light.png`
   - Desain fleksibel 1-kolom, target sentuh minimal 44px (`min-h-[44px]`), modal dialog ramah layar sentuh.
6. **Mobile 375px (Dark Mode):** `docs/qa/evidence/p4c/billing_375_dark.png`
   - Tampilan mobile dengan skema warna gelap konsisten.

---

## 6. Kesimpulan
Modul **Billing Manual** (Prompt P4c) telah terimplementasi secara lengkap di backend dan frontend sesuai seluruh kontrak arsitektur, standar keamanan anti-IDOR, kepatuhan CSS semantik, dan lulus verifikasi penghapusan modul mandiri.
