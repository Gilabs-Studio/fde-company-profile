# GiLabs Portal (`app.gilabs.id`)

Portal langganan rekayasa perangkat lunak (Engineering Subscription Portal) GiLabs berbasis arsitektur modular multi-tenant.

---

## 1. Prasyarat Sistem
* **Go:** 1.25+
* **Node.js:** 22+
* **pnpm:** 9+
* **Docker & Docker Compose:** untuk PostgreSQL lokal
* **Bruno CLI:** `@usebruno/cli` (dijalankan otomatis via npx jika biner global belum terpasang)

---

## 2. Memulai Cepat (Quick Start)

### A. Setup Lingkungan
Salin file konfigurasi lingkungan:
```bash
cp .env.example .env
```

Install dependensi frontend dan skrip monorepo:
```bash
pnpm install
```

### B. Menjalankan Database PostgreSQL Lokal
Nyalakan container database:
```bash
pnpm db:up
```

Periksa status database:
```bash
docker compose ps
```

### C. Menjalankan Backend API
Jalankan migrasi database lalu server API:
```bash
cd apps/api
go run cmd/server/main.go migrate
go run cmd/server/main.go serve
```
API akan berjalan di `http://localhost:8080` dengan endpoint health check di `/api/v1/health` dan `/api/v1/ready`.

### D. Menjalankan Frontend Dev Server
Buka terminal baru:
```bash
pnpm dev:web
```
Aplikasi web dapat diakses di `http://localhost:5173`. Seluruh request ke `/api/*` secara otomatis diteruskan ke backend API lokal.

---

## 3. Perintah QA & Pengujian

* **Pengujian Menyeluruh API via Bruno CLI:**
  ```bash
  pnpm qa:api
  ```
* **Pemindaian Batas CSS Semantik:**
  ```bash
  pnpm check:semantic-css
  ```
* **Pemindaian Batas Arsitektur Frontend:**
  ```bash
  pnpm check:boundaries
  ```
* **Verifikasi Siklus Hidup Penghapusan Modul:**
  ```bash
  pnpm verify:module-removal example
  ```
* **Unit & Integration Test:**
  ```bash
  pnpm test
  ```

---

## 4. Dokumentasi Arsitektur & Kontrak
* [Aturan Global Pengembangan](AGENTS.md)
* [Arsitektur Sistem & Arah Impor](docs/ARCHITECTURE.md)
* [Kontrak Modul Bisnis](docs/contracts/module-contract.md)
* [Konvensi API & Envelope](docs/contracts/api-conventions.md)
* [Konvensi Skema Data & Multi-Tenant](docs/contracts/data-conventions.md)
* [Konvensi Frontend & Batas Lapisan](docs/contracts/frontend-conventions.md)
* [Sistem Desain Semantik](docs/contracts/design-system.md)
* [Standar UX & Checklist Verifikasi](docs/qa/ui-checklist.md)
* [Catatan Keputusan Arsitektur](docs/DECISIONS.md)
