# Dokumen Serah Terima Sistem (Handover Document)

Dokumen ini ditujukan kepada tim pengembang dan *maintainer* GiLabs Portal (`app.gilabs.id`). Dokumen ini merangkum peta arsitektur, kontrak batas sistem, panduan sistem desain semantik, prosedur penambahan modul baru, serta inventaris kredensial/lingkungan.

> Untuk strategi konten publik, registri anti-kanibalisasi intent-ke-URL, backlog 30 artikel, dan panduan pipeline Markdown studi kasus/blog, lihat [docs/content-strategy.md](./content-strategy.md).

---

## 1. Peta Arsitektur Lengkap

### 1.1 Struktur Backend (Go)
```text
apps/api/
├── cmd/server/                 # Entrypoint CLI: serve, migrate, version, create-staff
└── internal/
    ├── platform/               # Infrastruktur generik: config, db, logger, httpx, mailer, storage, migrator
    ├── core/                   # Domain inti: auth, users, orgs, memberships, sessions, audit, numbering, notify
    └── modules/
        ├── registry.go         # SATU-SATUNYA tempat modul bisnis didaftarkan
        ├── backlog/            # Modul Backlog: permintaan, task aktif, transisi status, komentar
        ├── delivery/           # Modul Delivery: rilis mingguan, catatan rilis, changelog
        └── billing/            # Modul Billing: paket langganan, invoice, bukti bayar
```

### 1.2 Struktur Frontend (React 19 + Vite)
```text
apps/web/src/
├── app/                        # Layout shell, router, session provider, navigation config
├── routes/                     # Komposisi halaman; SATU-SATUNYA tempat menghubungkan hooks ke components
│   ├── admin/                  # Konsol staf internal (/admin)
│   ├── dev/                    # Utilitas isolasi build & pengujian internal
│   └── ...                     # Halaman klien (HomePage, RequestsPage, ReleasesPage, BillingPage, dsb.)
├── features/<feature>/         # Modul fitur mandiri (auth, requests, releases, billing, team, account, notifications)
│   ├── types/                  # Deklarasi tipe data (*.types.ts)
│   ├── schemas/                # Validasi schema Zod (*.schema.ts)
│   ├── services/               # Pemanggilan API (*.service.ts)
│   ├── hooks/                  # Custom hooks: query TanStack & logika bisnis (use*.ts)
│   ├── stores/                 # Zustand store untuk UI state lokal/global (use*Store.ts)
│   ├── components/             # Komponen UI presentasional murni (tanpa logika bisnis)
│   ├── utils/                  # Helper fungsi spesifik fitur
│   └── index.ts                # SATU-SATUNYA pintu masuk publik modul fitur
└── shared/
    ├── ui/                     # Komponen primitif semantik (Button, Input, Dialog, Table, Badge, Card, ...)
    ├── lib/                    # apiClient, queryClient, formatters, cn
    ├── hooks/                  # Custom hooks generik
    └── styles/                 # tokens.css (Tailwind v4 theme), base.css
```

---

## 2. Kontrak Modul & Aturan Batas Impor

### 2.1 Backend Boundary Rules
1. **Arah Impor:** Modul bisnis (`modules/<id>`) diizinkan mengimpor `internal/core` dan `internal/platform`.
2. **Larangan Keras:**
   * Paket `internal/core` **DILARANG** mengimpor modul apa pun di `modules/*`.
   * Sebuah modul **DILARANG** mengimpor modul lain (misal: `backlog` tidak boleh mengimpor `billing`).
   * **DILARANG** membuat Foreign Key atau SQL `JOIN` lintas tabel modul.
3. **Penyimpanan Referensi Lintas Modul:**
   Data lintas modul (seperti snapshot nama atau nomor request pada invoice) disimpan sebagai `TEXT` biasa.
4. **Batas Slot Task Aktif:**
   Kapasitas task aktif disimpan di `core_orgs.active_slot_limit` dan dikelola lewat layanan `core`, sehingga `backlog` dan `billing` tidak saling ketergantungan.
5. **Penghapusan Modul:**
   Menghapus satu modul = hapus folder backend + folder frontend + hapus 1 baris di `registry.go` dan rute terkait. Sisa aplikasi wajib tetap dapat di-build dan lulus seluruh tes.
   Ditegakkan oleh skrip: `node scripts/verify-module-removal.mjs <module_id>`.

### 2.2 Frontend Boundary Rules
1. **Arah Impor:** `routes -> features -> shared`.
2. **Larangan Keras:**
   * Modul fitur **DILARANG** mengimpor modul fitur lain secara horizontal.
   * Lapisan `shared` **DILARANG** mengimpor modul fitur apa pun.
   * Komponen presentasional (`features/<feature>/components`) **DILARANG** memanggil API atau TanStack query secara langsung. Seluruh logika bisnis wajib berada di `features/<feature>/hooks`.
   * Akses ke modul fitur dari luar hanya boleh melewati berkas `index.ts` modul tersebut.
3. Ditegakkan oleh skrip: `node scripts/check-feature-boundaries.mjs`.

---

## 3. Sistem Desain Semantik

### 3.1 Daftar Token Semantik
Aplikasi menggunakan Tailwind CSS v4 dengan konfigurasi `@theme` di `apps/web/src/shared/styles/tokens.css`:

| Token Semantik | Kelas Tailwind | Penggunaan |
| :--- | :--- | :--- |
| `surface` | `bg-surface` | Latar belakang dasar halaman/canvas |
| `surface-raised` | `bg-surface-raised` | Latar belakang card, modal, dropdown, header |
| `border` | `border-border` | Border netral default untuk card, separator, input |
| `text` | `text-text` | Warna teks utama berkontras tinggi |
| `text-muted` | `text-text-muted` | Teks sekunder, label pembantu, placeholder |
| `primary` | `bg-primary`, `text-primary` | Aksi utama, tombol CTA, status aktif |
| `primary-foreground` | `text-primary-foreground` | Teks di atas latar belakang `bg-primary` |
| `success` | `bg-success`, `text-success` | Indikator berhasil, status lunas, tag selesai |
| `warning` | `bg-warning`, `text-warning` | Indikator peringatan, pending, review |
| `danger` | `bg-danger`, `text-danger` | Indikator error, destructive button, penolakan |
| `info` | `bg-info`, `text-info` | Informasi netral, catatan panduan |
| `focus-ring` | `ring-focus-ring` | Garis bantu fokus aksesibilitas keyboard |

### 3.2 Pembatasan Border Radius Global
Diatur secara terpusat di `tokens.css`:
```css
.rounded-full,
.rounded-2xl,
.rounded-3xl,
.rounded-xl {
  border-radius: var(--radius) !important; /* Cap ke 0.5rem (rounded-lg) */
}
```
* **Aturan:** Semua tombol, input, card, dan modal akan mentok pada radius `0.5rem`. Jangan menggunakan nilai arbitrary seperti `rounded-[20px]`.

### 3.3 Panduan Menambah Komponen UI Baru
1. Buat berkas baru di `apps/web/src/shared/ui/<NamaKomponen>.tsx`.
2. Gunakan `class-variance-authority` (`cva`) dan helper `cn`:
   ```tsx
   import { cva, type VariantProps } from 'class-variance-authority';
   import { cn } from '@/shared/lib/cn';

   const myVariants = cva(
     'inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer',
     {
       variants: {
         variant: {
           default: 'bg-primary text-primary-foreground hover:opacity-90',
           outline: 'border border-border bg-transparent text-text hover:bg-surface-raised',
         },
         size: {
           sm: 'h-8 px-3 text-xs',
           md: 'h-10 px-4 text-sm',
         },
       },
       defaultVariants: {
         variant: 'default',
         size: 'md',
       },
     }
   );
   ```
3. **Dilarang Keras:** Memakai warna hex mentah (`#3b82f6`), warna palet Tailwind mentah (`bg-blue-500`), atau ukuran arbitrary (`w-[137px]`).
4. Jalankan `pnpm check:semantic-css` untuk memvalidasi kepatuhan komponen baru.

---

## 4. Prosedur Menambah Modul Bisnis Baru

Untuk menambahkan modul baru bernama `<newmod>`:

### 4.1 Backend (Go)
1. Buat folder `apps/api/internal/modules/<newmod>/`:
   * `domain.go`: Model data entitas dan antarmuka.
   * `repository.go`: Query database murni dengan pembungkus `TenantScope(orgID)`.
   * `service.go`: Logika bisnis.
   * `handler.go`: HTTP handler (mengembalikan envelope respons `httpx.Response`).
   * `routes.go`: Definisi endpoint RESTful `/api/v1/...`.
   * `permissions.go`: Definisi izin RBAC.
   * `seed.go`: Data awal opsional.
   * `module.go`: Implementasi antarmuka `platform.Module`.
   * `migrations/00001_create_<newmod>_tables.sql`: Migrasi tabel berawalan nama modul (contoh: `nm_items`).
2. Daftarkan modul di `apps/api/internal/modules/registry.go`:
   ```go
   import "gilabs.id/portal/api/internal/modules/<newmod>"

   func RegisterModules(reg *platform.Registry) {
       // ... modul lain
       reg.Register(<newmod>.NewModule())
   }
   ```

### 4.2 Frontend (React)
1. Buat folder `apps/web/src/features/<newmod>/`:
   * `types/<newmod>.types.ts`
   * `schemas/<newmod>.schema.ts`
   * `services/<newmod>.service.ts`
   * `hooks/use<Newmod>.ts`
   * `components/...`
   * `index.ts` (export publik)
2. Buat rute halaman di `apps/web/src/routes/<Newmod>Page.tsx`.
3. Daftarkan rute di `apps/web/src/app/router.tsx` dan item sidebar di `apps/web/src/app/nav.ts`.

### 4.3 Verifikasi Kualitas
Jalankan verifikasi berurutan:
```bash
pnpm check:semantic-css
pnpm check:boundaries
pnpm test
pnpm verify:module-removal <newmod>
```

---

## 5. Inventaris Environment Variables & Secrets

Seluruh variabel konfigurasi dikendalikan melalui berkas `.env` (atau environment container di level orkestrasi):

| Nama Variabel | Wajib | Nilai Default | Sensitivitas | Keterangan & Dampak |
| :--- | :---: | :--- | :---: | :--- |
| `PORT` | Tidak | `8085` | Rendah | Port internal API server dan Caddy reverse proxy |
| `ENV` | Ya | `production` | Rendah | Mengontrol mode logging, stack trace, dan security headers |
| `DATABASE_URL` | Ya | `postgres://gilabs:gilabs_secret@postgres:5432/gilabs_prod?sslmode=disable` | **TINGGI** | URL koneksi PostgreSQL utama |
| `SESSION_SECRET` | Ya | *(string acak 64 char)* | **KRITIS** | Kunci HMAC penandatangan cookie sesi pengguna. Jika berubah, semua sesi aktif ter-reset |
| `SESSION_MAX_AGE`| Tidak | `604800` (7 hari) | Rendah | Durasi masa aktif sesi pengguna dalam detik |
| `SMTP_HOST` | Opsional | `mail.gilabs.id` | Sedang | Host server SMTP untuk pengiriman notifikasi email |
| `SMTP_PORT` | Opsional | `587` | Rendah | Port SMTP (587 STARTTLS / 465 SSL) |
| `SMTP_USER` | Opsional | `no-reply@gilabs.id` | Sedang | Nama pengguna autentikasi SMTP |
| `SMTP_PASS` | Opsional | *(secret)* | **TINGGI** | Kata sandi akun SMTP |
| `SMTP_FROM` | Opsional | `GiLabs Portal <no-reply@gilabs.id>` | Rendah | Header alamat pengirim email |
| `STORAGE_DRIVER` | Tidak | `local` | Rendah | Driver penyimpanan file (bukti transfer dsb.): `local` atau `s3` |
| `STORAGE_PATH` | Tidak | `/var/data/uploads` | Rendah | Lokasi direktori file upload jika menggunakan driver `local` |
