# Arsitektur GiLabs Portal (`app.gilabs.id`)

Dokumen ini menjelaskan arsitektur sistem GiLabs Portal, struktur direktori monorepo, arah dependensi impor backend dan frontend, serta model isolasi data multi-tenant.

---

## 1. Topologi Sistem & Routing Satu Origin

```mermaid
graph TD
    Client["Browser Klien (app.gilabs.id)"]
    Proxy["Reverse Proxy / Edge (Port 80/443)"]
    Web["Frontend SPA (Vite + React 19)"]
    API["Backend Go API (:8080) /api/v1"]
    DB[("PostgreSQL 16 Multi-Tenant")]

    Client --> Proxy
    Proxy -->|"/* (Rute Web & Aset)"| Web
    Proxy -->|"/api/v1/* (API Calls)"| API
    API -->|"TenantScope(orgID)"| DB
```

Seluruh traffic klien dan panggilan API berjalan di bawah satu origin (`app.gilabs.id`). Dev server Vite meneruskan panggilan `/api/*` secara transparan ke Go backend via proxy lokal (`http://127.0.0.1:8080`).

---

## 2. Arah Impor Backend (Go)

```mermaid
graph TD
    subgraph Platform["internal/platform"]
        Config["config"]
        DBLayer["db (Pool, TenantScope, Tx)"]
        Logger["logger (slog)"]
        HTTPX["httpx (Envelope, Middleware)"]
        Migrator["migrator (Goose)"]
        ModuleContract["module (Contract Interface)"]
    end

    subgraph Core["internal/core"]
        Auth["auth"]
        Users["users"]
        Orgs["orgs (Active Slot Limits)"]
        Sessions["sessions"]
        Audit["audit"]
        Numbering["numbering"]
    end

    subgraph Modules["internal/modules"]
        Registry["registry.go (Satu-satunya pendaftaran)"]
        Backlog["backlog"]
        Delivery["delivery"]
        Billing["billing"]
        Example["example (Uji Modul)"]
    end

    Core --> Platform
    Modules --> Platform
    Modules --> Core
    Registry --> Modules
```

### Aturan Ketat Backend:
* `core` dilarang mengimpor `modules`.
* Sebuah modul di `modules/<id>` dilarang mengimpor modul lain di `modules/<other_id>`.
* Tidak ada relasi Foreign Key (FK) database atau join SQL lintas modul. Data luar disimpan sebagai teks biasa beserta snapshot nama.
* Alur eksekusi internal modul: `handler -> service -> repository`. Handler dilarang mengakses repository secara langsung.
* Ditegakkan melalui tes otomatis: `apps/api/internal/imports_test.go`.

---

## 3. Arah Impor Frontend (React 19 + TypeScript)

```mermaid
graph LR
    Routes["routes/<Page>"] -->|"index.ts"| Features["features/<feature>"]
    Features --> Shared["shared/ (ui, lib, hooks, styles)"]
    Routes --> Shared
```

### Aturan Ketat Frontend:
* `features/<f1>` dilarang mengimpor `features/<f2>`.
* `shared` dilarang mengimpor `features`, `routes`, atau `app`.
* File presentasional di `features/<f>/components/` dilarang mengimpor `services/` atau `hooks/` (data dan aksi harus dialirkan melalui props).
* Impor fitur dari lapisan luar hanya diizinkan melalui `features/<feature>/index.ts`.
* Ditegakkan melalui scanner otomatis: `scripts/check-feature-boundaries.mjs`.

---

## 4. Struktur Direktori Repository

```text
gilabs-portal/
├── apps/
│   ├── api/                     # Backend Go (Gin, GORM, slog, goose)
│   │   ├── cmd/server/          # Subperintah: serve, migrate, version, create-staff
│   │   └── internal/
│   │       ├── platform/        # config, db, logger, httpx, migrator, module
│   │       ├── core/            # auth, orgs, users, audit, numbering (P2a)
│   │       └── modules/         # registry.go & modul mandiri (backlog, delivery, billing, example)
│   └── web/                     # Frontend Vite + React 19 + Tailwind CSS v4
│       └── src/
│           ├── app/             # shell, router, providers
│           ├── routes/          # halaman per rute (dimuat lazy)
│           ├── features/        # fitur per domain (7 folder)
│           └── shared/          # ui semantik, lib, hooks, styles
├── tools/bruno/                 # Koleksi automated testing API
├── scripts/                     # qa-api, check-semantic-css, check-feature-boundaries, verify-module-removal
├── docs/                        # Kontrak, arsitektur, keputusan (DECISIONS.md), panduan QA
├── deploy/                      # Konfigurasi container produksi (P6)
├── docker-compose.yml           # PostgreSQL 16 dev & test lokal
├── AGENTS.md                    # Aturan Global
├── pnpm-workspace.yaml          # Konfigurasi monorepo pnpm
└── package.json                 # Skrip sentral monorepo
```
