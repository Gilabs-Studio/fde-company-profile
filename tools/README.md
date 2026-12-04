# Command Cheat Sheet — Semua Tools (`daas-gilabs`)

Daftar perintah singkat tinggal *copy-paste* dari root repo.

---

## 1. Dev & Database

```bash
pnpm db:up                          # Nyalakan PostgreSQL dev (Docker)
pnpm db:down                        # Matikan PostgreSQL dev
pnpm db:reset                       # Reset bersih DB dev (hapus volume & start ulang)

pnpm dev:api                        # Jalankan API Go (:8085)
pnpm dev:web                        # Jalankan Web Next.js (:3000)
node scripts/seed-dev.mjs           # Seed data dev

# CLI API manual (dari folder apps/api)
cd apps/api && go run cmd/server/main.go migrate
cd apps/api && go run cmd/server/main.go create-staff --email="admin@gilabs.id" --name="Admin" --role=staff_admin
```

---

## 2. Build, Lint & Unit Test

```bash
pnpm build                          # Build Web (Next.js) + Binary API Go
pnpm test                           # Jalankan Vitest (web) + go test ./... (api)
pnpm --filter web typecheck         # TypeScript check frontend
pnpm --filter web lint              # ESLint frontend
cd apps/api && go test ./...        # Unit test backend Go saja
```

---

## 3. Bruno — Test Fungsional API

```bash
pnpm qa:api                         # Full otomatis: migrate DB + start API + jalankan semua Bruno test

# Manual (saat API sudah jalan)
cd tools/bruno && npx bru run --env local -r               # Semua folder
cd tools/bruno && npx bru run core --env local -r          # Folder core saja
cd tools/bruno && npx bru run backlog --env local -r       # Folder backlog saja
cd tools/bruno && npx bru run billing --env local -r       # Folder billing saja
cd tools/bruno && npx bru run maintenance --env local -r   # Folder maintenance saja
cd tools/bruno && npx bru run feedback --env local -r      # Folder feedback saja
cd tools/bruno && npx bru run notifications --env local -r # Folder notifications saja
```

---

## 4. k6 — Full Test Suite (Load, Stress, Spike, SSE, Security, E2E)

### Lokal (Default: API `:8085`, Web `:3000`)
```bash
pnpm k6:smoke                       # Sanity check cepat (2 VU, 15s)
pnpm k6:load                        # Beban normal berkelanjutan (default 500 VU)
pnpm k6:stress                      # Stress test bertahap (default 2000 VU)
pnpm k6:spike                       # Spike / lonjakan mendadak (default 1500 VU)
pnpm k6:web                         # Test 30 rute Web Next.js SSR (default 1000 VU)
pnpm k6:sse                         # Test 4 endpoint realtime SSE (default 200 VU)
pnpm k6:security                    # Security CSRF/RBAC/IDOR matrix
pnpm k6:e2e:core                    # Full E2E Core + Auth + Team + Staff + Assets
pnpm k6:e2e:backlog                 # Full E2E Backlog + Roadmap + CR + Consultations
pnpm k6:e2e:billing                 # Full E2E Billing + Invoices + Payments + Xendit guard
pnpm k6:e2e:maintenance             # Full E2E VPS + Deploy + Apps + Tickets + Workspace
pnpm k6:e2e:all                     # Jalankan security + semua E2E berurutan
pnpm k6:full                        # Unified Production Full Test (semua skenario paralel)

#skip frontend
SKIP_WEB=true SKIP_SSE=true pnpm k6:preset normal

# Preset skenario bertahap (otomatis membaca tools/k6/.env & simpan JSON ke tools/k6/results/)
pnpm k6:preset base                 # Tahap 1: Baseline (20 VU, 1m)
pnpm k6:preset normal               # Tahap 2: Trafik normal (API 100 + Web 50 + SSE 30 VU)
pnpm k6:preset peak                 # Tahap 3: Jam sibuk (API 500 + Web 250 + SSE 100 VU)
pnpm k6:preset stress               # Tahap 4: Stress ribuan user (200 -> 500 -> 1000 -> 2000 VU)
pnpm k6:preset spike                # Tahap 5: Lonjakan mendadak (50 -> 1500 -> 50 VU)
pnpm k6:preset breaking             # Tahap 6: Breaking point ekstrem (sampai 3000 VU)

# Contoh mode cepat lokal untuk full orchestrator:
QUICK_FULL=true WEB_P95_MS=5000 pnpm k6:full
```

### Production (Naikkan Bertahap: `300` -> `1000` -> `2000+`)
```bash
# 1. Smoke test production (aman, sangat ringan)
BASE_URL=https://api.gilabs.id k6 run tools/k6/tests/smoke.js

# 2. Production Full Test (API multi-role + Web SSR 30 rute + 4 SSE + security probe)
BASE_URL=https://api.gilabs.id WEB_BASE_URL=https://app.gilabs.id \
  ALLOW_PROD_LOAD=true PEAK_VUS=500 WEB_VUS=300 SSE_VUS=100 \
  CLIENT_EMAIL="loadtest@domain.id" CLIENT_PASSWORD="..." \
  STAFF_ADMIN_EMAIL="admin@domain.id" STAFF_ADMIN_PASSWORD="..." \
  STAFF_ENGINEER_EMAIL="eng@domain.id" STAFF_ENGINEER_PASSWORD="..." \
  SUMMARY_OUT=tools/k6/results/prod-full.json \
  k6 run tools/k6/tests/full-production.js

# 3. Stress test ribuan VU untuk mencari breaking point
BASE_URL=https://api.gilabs.id ALLOW_PROD_LOAD=true PEAK_VUS=2000 \
  SUMMARY_OUT=tools/k6/results/prod-stress-2000.json \
  k6 run tools/k6/tests/stress.js

# 4. Security check read-only di production
BASE_URL=https://api.gilabs.id SECURITY_READ_ONLY=true k6 run tools/k6/tests/security-rbac.js

# AI Assistant / MCP k6
k6 x mcp --help                     # Cek MCP server k6
k6 x agent status                   # Cek status integrasi agent k6
```

---

## 5. Checks, Keamanan & E2E Scripts

```bash
pnpm check:semantic-css             # Cek aturan token CSS semantik
pnpm check:boundaries               # Cek batas impor routes -> features -> shared
pnpm verify:module-removal backlog  # Uji hapus modul (ganti: billing | maintenance | workspace)

node scripts/scan-secrets.mjs                 # Pindai kebocoran secret di repo
node scripts/e2e-regression-prod.mjs          # E2E regression flow pada stack lokal
node scripts/capture-prod-screenshots.mjs     # Ambil screenshot halaman produksi lokal
node scripts/generate-image-lqip.mjs          # Generate placeholder LQIP WebP
```

---

## 6. Backup & Restore Database

```bash
bash scripts/backup.sh                        # Backup DB ke backups/*.dump + SHA256
bash scripts/restore.sh <file.dump> [db_url]  # Restore dump ke DB target
node scripts/test-backup-restore.mjs          # Uji otomatis backup + restore + verifikasi row count
```

---

## 7. Deploy & Rollback (Docker & VPS)

```bash
# Stack produksi lokal via Docker Compose
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml down

# Deploy / Rollback API ke VPS
VPS_HOST=api.gilabs.id pnpm deploy            # Deploy API ke VPS
SYNC_ENV=1 VPS_HOST=api.gilabs.id pnpm deploy # Deploy API + sync apps/api/.env.production
VPS_HOST=api.gilabs.id pnpm rollback          # Rollback ke tag image sebelumnya
```

---

## Referensi Detail
* [Mapping Lengkap API, Action & Strategi Test](../docs/qa/api-action-test-mapping.md)
* [Panduan Lengkap k6 & Checklist Production](k6/README.md)
