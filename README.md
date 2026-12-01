# GiLabs Portal (`app.gilabs.id`)

Portal Langganan Rekayasa Perangkat Lunak (*Engineering Subscription Portal*) GiLabs berbasis arsitektur modular multi-tenant yang tangguh, aman, dan berkinerja tinggi.

---

## 1. Arsitektur & Teknologi Utama

* **Backend:** Go 1.24+ dengan standard library HTTP router, PostgreSQL 16 (pure SQL migrations via Goose), Argon2id auth, HttpOnly session cookies, CSRF protection via header `X-Requested-With: app`.
* **Frontend:** React 19, Vite, TanStack Query v5, Zustand, React Hook Form, Zod, Tailwind CSS v4 dengan sistem desain semantik murni.
* **Infrastruktur Produksi:** Docker & Docker Compose, Caddy 2.8 reverse proxy dengan Zstd/Gzip compression, SPA fallback, strict CSP, dan header keamanan modern.
* **Arsitektur Modular:** Pemisahan ketat antar modul (`backlog`, `delivery`, `billing`) dengan kontrak boundary yang divalidasi oleh skrip otomatis (`check:semantic-css`, `check:boundaries`, `verify:module-removal`).

---

## 2. Prasyarat Sistem

* **Docker & Docker Compose** (Docker v24+, Compose v2+)
* **Go** 1.24+ (untuk pengembangan lokal backend)
* **Node.js** 22+ & **pnpm** 9+ (untuk pengembangan lokal frontend)
* **PostgreSQL** 16+ (disediakan via Docker Compose)

---

## 3. Menjalankan Produksi (One-Command Production Deploy)

Untuk menjalankan seluruh tumpukan aplikasi (Database, Backend API, dan Frontend Caddy) dalam lingkungan produksi:

1. **Siapkan berkas environment:**
   ```bash
   cp .env.example .env
   # Sesuaikan nilai secret (SESSION_SECRET, POSTGRES_PASSWORD, dll.) di .env
   ```

2. **Nyalakan container produksi:**
   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   ```

3. **Verifikasi:**
   * Frontend & Reverse Proxy: `http://localhost`
   * Health Check API: `http://localhost/api/v1/health`
   * Ready Check API: `http://localhost/api/v1/ready`

Untuk menghentikan:
```bash
docker compose -f docker-compose.prod.yml down
```

---

## 4. Pengembangan Lokal (Local Development)

### A. Persiapan Lingkungan & Dependensi
```bash
cp .env.example .env
pnpm install
```

### B. Menjalankan Database PostgreSQL Dev
```bash
pnpm db:up
```

### C. Menjalankan Backend API
```bash
cd apps/api
go run cmd/server/main.go migrate
go run cmd/server/main.go serve --port=8085
```
Backend API berjalan di `http://localhost:8085`.

### D. Menjalankan Frontend Dev Server
Buka terminal baru di root:
```bash
pnpm dev:web
```
Aplikasi web berjalan di `http://localhost:5173` dengan reverse proxy otomatis ke backend di port 8085.

---

## 5. Perintah Pengujian & Otomasi QA

Sistem dilengkapi rangkaian pengujian dan linter batas arsitektur otomatis:

```bash
# 1. Jalankan seluruh pengujian unit & integrasi (Go backend & Vitest frontend)
pnpm test

# 2. Jalankan validasi API end-to-end via Bruno CLI (45 skenario otomatis)
pnpm qa:api

# 3. Linter kepatuhan token CSS semantik (mencegah warna mentah & nilai arbitrary)
pnpm check:semantic-css

# 4. Linter batas impor arsitektur (routes -> features -> shared)
pnpm check:boundaries

# 5. Verifikasi independensi dan siklus hidup penghapusan modul
pnpm verify:module-removal backlog
pnpm verify:module-removal delivery
pnpm verify:module-removal billing

# 6. Pengujian Backup & Restore Database
node scripts/test-backup-restore.mjs

# 7. deploy
pnpm deploy
# resync env
SYNC_ENV=1 VPS_HOST=app.gilabs.id pnpm deploy
```

---

## 6. Operasional & Dokumentasi Lanjutan

* 📖 **[Panduan Operasional & Runbook](docs/runbook.md):** Prosedur deployment, rollback, migrasi DB, backup/restore, rotasi secret, pembuatan akun staf CLI, dan troubleshooting.
* 🤝 **[Dokumen Serah Terima (Handover)](docs/handover.md):** Peta arsitektur, kontrak modul, aturan impor, panduan token semantik, panduan menambah modul baru, dan inventaris environment variable.
* 📋 **[Aturan Global Rekayasa (AGENTS.md)](AGENTS.md):** Standar arsitektur, isolasi multi-tenant, konvensi kode, dan keamanan.
* 📝 **[Catatan Keputusan Desain (DECISIONS.md)](docs/DECISIONS.md):** Log keputusan arsitektural dan teknis.
* 🧪 **[Laporan QA & Verifikasi P6](docs/qa/p6.md):** Laporan audit performa (CWV), aksesibilitas (Axe), keamanan (IDOR), dan ketahanan modul.
* 🗺️ **[Mapping API, Action & Strategi Uji](docs/qa/api-action-test-mapping.md):** Daftar menyeluruh endpoint API, role permission, halaman web, alur E2E, dan strategi test.
* 🛠️ **[Cheat Sheet Command Tools](tools/README.md):** Kumpulan command singkat untuk menjalankan dev, Bruno, k6 load/stress test, security check, backup, dan deploy.
