# Aturan Global Pengembangan Portal Langganan GiLabs

Dokumen ini mendefinisikan aturan global arsitektur, konvensi kode, keamanan, dan standar pengujian untuk GiLabs Portal (`app.gilabs.id`). Setiap prompt dan agent wajib mematuhi dokumen ini.

---

## 2.1 Prinsip Utama
* **Sederhana:** Dilarang menambah microservice, message queue, cache terpisah, event sourcing, GraphQL, atau abstraksi generik yang belum dibutuhkan. Tiga baris kode yang mirip lebih baik daripada satu abstraksi prematur.
* **Kerjakan hanya yang diminta prompt:** Jika ragu, pilih opsi paling sederhana dan catat alasannya di `docs/DECISIONS.md` (satu paragraf per keputusan).
* **Satu langkah kecil, satu commit:** Format: `feat(<scope>): ...`, `fix(<scope>): ...`, `test(...)`, `chore(...)`.
* **Jangan menyentuh path milik prompt lain:** Jika butuh perubahan di sana, tulis di `docs/qa/REQUESTS.md` dan lanjutkan dengan solusi sementara.
* **Jangan mengarang API, library, atau isi dokumentasi:** Baca dokumentasi resmi saat memakai library, dan tandai bagian yang tidak bisa diverifikasi.
* **Bahasa:** Teks yang dilihat pengguna (UI, pesan error, email) memakai Bahasa Indonesia. Kode, nama variabel, nama file, dan pesan commit memakai Bahasa Inggris.

---

## 2.2 Arsitektur Backend (Kontrak)
```text
apps/api/
├── cmd/server/                 # serve, migrate, version, create-staff
└── internal/
    ├── platform/               # config, db, logger, httpx, mailer, storage
    ├── core/                   # auth, users, orgs, memberships, sessions, audit, numbering, notify
    └── modules/
        ├── registry.go         # satu-satunya tempat modul didaftarkan
        └── <id>/               # backlog, delivery, billing
            ├── module.go, domain.go, repository.go, service.go
            ├── handler.go, routes.go, permissions.go, seed.go
            ├── migrations/*.sql (di-embed)
            └── *_test.go
```
* **Arah Impor:** Modul boleh mengimpor core dan platform. `core` tidak boleh mengimpor modul. Modul tidak boleh mengimpor modul lain. Tidak ada FK atau join lintas modul. Referensi ke data modul lain disimpan sebagai `TEXT` biasa beserta snapshot nama. Ditegakkan dengan tes pemindai impor.
* **Alur:** `handler -> service -> repository`. Handler dilarang memanggil repository langsung.
* **Penghapusan Modul:** Menghapus modul = hapus dua folder (backend dan frontend) + satu baris di tiap registry, lalu build dan tes sisanya tetap lulus. Dibuktikan dengan `node scripts/verify-module-removal.mjs <id>`.
* **Batas task aktif:** Disimpan di `core_orgs.active_slot_limit` dan diatur via layanan core, sehingga modul backlog dan billing tidak saling mengimpor.

---

## 2.3 Arsitektur Frontend (Kontrak)
```text
apps/web/src/
├── app/                 # providers, router, layout shell, route guard
├── routes/              # komposisi halaman, satu-satunya tempat hooks disambung ke components
├── features/<feature>/
│   ├── types/           # deklarasi tipe data (*.types.ts)
│   ├── schemas/         # validasi Zod schema (*.schema.ts)
│   ├── services/        # call API (fungsi fetch, *.service.ts)
│   ├── hooks/           # custom hooks: logika bisnis dan query (use*.ts)
│   ├── stores/          # Zustand untuk UI state saja (use*Store.ts)
│   ├── components/      # komponen UI presentasional, tanpa logika bisnis
│   ├── utils/           # helper khusus fitur
│   └── index.ts         # satu-satunya pintu masuk publik fitur
└── shared/
    ├── ui/              # komponen dasar semantik (Button, Input, Dialog, ...)
    ├── lib/             # apiClient, queryClient, format, cn
    ├── hooks/           # hooks umum
    └── styles/          # tokens.css, base.css
```
* **Arah Impor:** `routes -> features -> shared`. Feature dilarang mengimpor feature lain. `shared` dilarang mengimpor feature. Impor lintas lapisan hanya lewat `index.ts` fitur.
* **Pemisahan Logika:** Komponen di `components/` hanya presentasional. Logika bisnis, queries, dan mutations berada di `hooks/`.
* **Batas Arsitektur:** Ditegakkan oleh `scripts/check-feature-boundaries.mjs`.

---

## 2.4 Sistem Desain Semantik
* Semua gaya berasal dari token di `apps/web/src/shared/styles/tokens.css` memakai `@theme` Tailwind v4, dalam dua lapis: primitif lalu semantik (`surface`, `surface-raised`, `border`, `text`, `text-muted`, `primary`, `primary-foreground`, `success`, `warning`, `danger`, `info`, `focus-ring`).
* Komponen hanya boleh memakai kelas semantik. Dilarang: warna hex/rgb, kelas palet mentah (seperti `bg-blue-500`), nilai arbitrary (`w-[137px]`), style inline, atau CSS di luar tokens/base/shared-ui.
* Varian komponen memakai `cva` dan helper `cn`.
* Mode gelap dilakukan dengan mengganti nilai token semantik (`prefers-color-scheme` dan `[data-theme="dark"]`), bukan kelas `dark:` di tiap komponen.
* Ditegakkan oleh `scripts/check-semantic-css.mjs`.

---

## 2.5 Standar UX
* Setiap data async wajib memiliki 4 keadaan: loading (skeleton), empty (dengan CTA), error (dengan tombol coba lagi), dan sukses.
* Form: validasi Zod inline per field, pesan bahasa Indonesia spesifik, submit disabled saat loading, fokus otomatis ke error pertama.
* Aksesibilitas: keyboard-accessible penuh, fokus terlihat jelas, kontras WCAG AA, target sentuh minimal 44px, dukung `prefers-reduced-motion`.
* Format: Rupiah (`id-ID`, tanpa desimal), tanggal id-ID zona Asia/Jakarta via helper bersama.
* Sesi habis / 401 diarahkan ke login dengan return URL tersimpan.

---

## 2.6 Konvensi Data
* Awalan tabel: `core_`, `bl_`, `dl_`, `bill_`. Maksimal ~8 tabel per modul.
* Primary key: `id TEXT` (UUIDv7). Kolom `org_id NOT NULL` dengan index pada semua tabel milik klien.
* Uang: `BIGINT` Rupiah penuh, dilarang `float`.
* Waktu: `TIMESTAMPTZ` UTC di DB, tanggal bisnis `DATE` zona Asia/Jakarta.
* Migrasi goose SQL murni per modul dengan tabel versi mandiri `goose_<modul>`. Dilarang AutoMigrate.
* Isolasi tenant: semua query repository wajib melewati helper `TenantScope(orgID)`. Akses data org lain menghasilkan 404 (bukan 403) agar tidak membocorkan eksistensi data.

---

## 2.7 API dan Keamanan
* Awalan `/api/v1`. Envelope respons: `{success, data, error, meta}`. Error: `{code, message_id, message_en, fields}`.
* Cookie sesi HttpOnly; Secure; SameSite=Lax. Token sesi disimpan sebagai hash di database. Header `X-Requested-With: app` wajib pada mutasi.
* Argon2id untuk password. Secret hanya dari environment. Header keamanan lengkap diterapkan.

---

## 2.8 Panduan Performa: Modern Web Guidance
* Jalankan `modern-web-guidance` sebelum mengerjakan fitur frontend dan catat di rencana QA.
* Anggaran performa: JS awal maksimal 200 KB gzip, LCP < 2.5s, CLS < 0.1, INP < 200ms. Seluruh rute dimuat lazy.

---

## 2.9 Loop Engineering & QA
1. Tulis rencana uji di `docs/qa/<id-prompt>.md` sebelum kode.
2. Jalankan build, lint, typecheck, dan tes setelah tiap langkah.
3. Jalankan API sungguhan dan tes dengan Bruno CLI (`bru run` atau Bruno MCP).
4. Jalankan `pnpm qa:api`.
5. Buka UI dengan Chrome DevTools MCP, periksa console, ambil screenshot di 375, 768, 1280px (terang & gelap).
6. Jalankan pemindai batas (`check:semantic-css`, `check:boundaries`, `verify:module-removal`).
7. Tulis laporan akhir `docs/qa/<id-prompt>.md`.
