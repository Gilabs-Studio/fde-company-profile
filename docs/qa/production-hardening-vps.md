# Rencana Uji & Hardening Produksi — Profil VPS 2 vCPU / 7.7 GiB RAM

Dokumen ini merupakan rencana uji (*pre-implementation test plan*) dan matriks verifikasi untuk hardening konfigurasi produksi GiLabs Portal (`app.gilabs.id`) pada VPS `srv2136764` (`2 vCPU`, `7.7 GiB RAM`), Nginx host reverse proxy, container Go API, dan container PostgreSQL 16.

---

## 1. Anggaran Resource (2 vCPU / 7.7 GiB RAM)

| Komponen | Batas Memori / Koneksi | Rasional Teknis |
| :--- | :--- | :--- |
| Host OS + Nginx (`nginx.service`) | ~512 MiB RAM, `LimitNOFILE=65535`, `worker_connections=8192` | 2 worker × 8.192 koneksi = 16.384 FD (~8.192 pasangan client+upstream), `keepalive 64` ke `:8085`, `max_fails=0` |
| PostgreSQL 16 (`gilabs_prod_postgres`) | `mem_limit=3072m`, `shm_size=512m`, `max_connections=80`, `shared_buffers=1536MB`, `effective_cache_size=4608MB`, `work_mem=8MB` | Cukup untuk working set + sort paralel tanpa swap thrashing di 7.7 GiB RAM |
| Go API (`gilabs_prod_api`) | `mem_limit=1536m`, `GOMEMLIMIT=1200MiB`, `GOMAXPROCS=2`, `DB_MAX_OPEN_CONNS=40`, `DB_MAX_IDLE_CONNS=40` | Menghindari churn koneksi TCP/DNS (`127.0.0.11:53`), menyisakan 40 slot Postgres untuk migrasi/admin/healthcheck |
| Argon2id Concurrency | `p=2`, `m=64 MiB`, `t=1`, semaphore `AUTH_HASH_MAX_CONCURRENCY=2` | Maksimum RAM hashing simultan = `2 × 64 MiB = 128 MiB` & saturasi CPU terkendali |
| Margin Bebas Host + Page Cache | ~2.6 GiB | Menjaga page cache OS tetap hangat dan mencegah OOM killer |

---

## 2. Matriks Uji 5 Pilar Engineering

### Pilar 1: Konkurensi & Threading
- **Cache Stampede / Deadlock / Race (`platform/cache`):** 100 goroutine paralel memanggil `GetOrLoad` untuk key yang sama -> loader hanya dieksekusi 1 kali via `singleflight`; `ctx` cancel oleh satu pemanggil tidak membatalkan pemanggil lain; data hasil `GetOrLoad` merupakan salinan aman.
- **Argon2 Backpressure (`core/password`):** Saat lebih dari `AUTH_HASH_MAX_CONCURRENCY` goroutine melakukan hashing bersamaan dan timeout menunggu tercapai, mengembalikan `ErrServerBusy` tanpa OOM/starvation.
- **Last-Owner & Last-Admin Write Skew (`core`):** Simulasi goroutine konkuren mendemote/menghapus kedua `client_owner` sekaligus atau menonaktifkan kedua `staff_admin` sekaligus -> minimal 1 tetap terlindungi oleh `FOR UPDATE` berurutan (`ORDER BY id`).

### Pilar 2: Database & Integritas Data
- **Optimistic Locking (`backlog`):** Dua pemanggil konkuren memanggil `UpdateRequest` dengan versi yang sama -> tepat 1 berhasil, 1 menerima `ErrVersionConflict` (`WHERE id = ? AND version = ?`).
- **Double-Credit Prevention (`billing`):** Eksekusi konkuren `HandleXenditWebhook` dan `SyncPendingXenditInvoices` untuk invoice yang sama hanya memperpanjang periode langganan **1 kali** (idempoten via `ON CONFLICT DO NOTHING` + `FOR UPDATE`).
- **Deploy & Brief Idempotency (`backlog`, `maintenance`):** Eksekusi konkuren `ApproveConsultationBrief` hanya menghasilkan 1 project; `ApproveDeployQuote` hanya menerbitkan 1 tagihan.

### Pilar 3: Sistem Terdistribusi & Jaringan
- **Idempotency-Key Middleware (`platform/httpx`):** Request `POST` simultan dengan `Idempotency-Key` sama: request kedua menerima `409 Conflict` saat in-flight, lalu setelah selesai menerima replay respons `2xx` dengan header `X-Idempotency-Replayed: true`.
- **Circuit Breaker (`platform/resilience`):** Gagal berturut-turut sejumlah threshold membuka circuit (`Open`), menolak cepat tanpa retry storm, lalu pulih melalui `HalfOpen`.
- **HTTP Keepalive & Upstream Hygiene:** `http.Server.IdleTimeout (75s) > Nginx upstream keepalive_timeout (60s)` mencegah close-race `EOF`.

### Pilar 4: Manajemen Resource & Memori
- **Bounded Cache, Rate Limiter, & Email Worker Pool:** Kapasitas terikat (`maxEntries`, `NOTIFY_QUEUE_SIZE`), goroutine ticker memiliki `Stop()`/`Shutdown()`, seluruh SSE writer memiliki `SetWriteDeadline` sebelum `WriteString`/`Flush`.
- **SQL Aggregation:** `AssetService.GetSummary` dan `CountClientSummary`/`CountStaffSummary` tidak memuat seluruh tabel ke RAM; `ListRecentUpdateLogsByAppIDs` memakai window query `ROW_NUMBER()`.

### Pilar 5: Keamanan & Edge Cases
- **Integer Overflow (`platform/resilience`, `billing`):** `CheckedMulInt64` dan `CheckedAddInt64` menolak nilai overflow pada perhitungan invoice/pembayaran.
- **Trusted Proxies & Rate Limiting:** Gin `SetTrustedProxies` dikonfigurasi eksplisit; `IPRateLimiter` membedakan bucket `Read` vs `Mutation`.
- **Timezone Konsisten:** `Asia/Jakarta` di-cache via `sync.Once` (`JakartaLocation()`), penyimpanan DB tetap UTC.

---

## 3. Daftar Verifikasi Otomatis
1. `cd apps/api && go build -o bin/server cmd/server/main.go`
2. `cd apps/api && go test -race -count=1 ./...`
3. `pnpm --filter web test:run && pnpm --filter web build`
4. `node scripts/check-semantic-css.mjs`
5. `node scripts/check-feature-boundaries.mjs`
6. `node scripts/verify-module-removal.mjs billing` & `node scripts/verify-module-removal.mjs maintenance`
7. `bash -n scripts/vps/tune-vps.sh && bash -n scripts/vps/deploy-api.sh`
8. `docker compose -f scripts/vps/api.compose.yml --env-file apps/api/.env.example config >/dev/null`

---

## 4. Hasil Eksekusi & Verifikasi Aktual

Seluruh pengujian di bawah ini dijalankan setelah edit final pada kode backend & template infrastruktur:

| Pemeriksaan | Perintah | Hasil | Detail Observasi |
| :--- | :--- | :--- | :--- |
| Build API Binary | `cd apps/api && go build -o bin/server cmd/server/main.go` | **LULUS** | Kompilasi bersih (`bin/server` dihapus kembali sesudah verifikasi) |
| Go Race & Unit/Integration Suite | `cd apps/api && go test -race -count=1 ./...` | **LULUS (13/13 package ber-test)** | `internal` (`1.115s`), `core` (`16.813s`, incl. write-skew last-owner & Argon2 backpressure), `backlog` (`42.180s`, incl. optimistic lock & concurrent brief approval), `billing` (`8.030s`, incl. concurrent confirm + Xendit webhook), `maintenance` (`3.603s`), `workspace` (`4.850s`), `platform/cache` (`1.098s`), `platform/config` (`1.031s`), `platform/db` (`1.070s`), `platform/httpx` (`1.088s`), `platform/migrator` (`1.256s`), `platform/resilience` (`1.076s`), `platform/storage` (`8.664s`) |
| Frontend Build (Next.js 16) | `pnpm --filter web build` | **LULUS** | 41/41 halaman statis/SSG/dinamis terkompilasi |
| Frontend CSS Semantik | `node scripts/check-semantic-css.mjs` | **LULUS** | Zero pelanggaran desain semantik |
| Frontend Feature Boundaries | `node scripts/check-feature-boundaries.mjs` | **LULUS** | Aturan `routes -> features -> shared` terpenuhi |
| Penghapusan Modul `billing` | `node scripts/verify-module-removal.mjs billing` | **Backend LULUS; Web typecheck GAGAL (pra-ada)** | Seluruh `go test` backend tersisa lulus (`core`, `backlog`, `maintenance`, `workspace`, `platform/*`); kegagalan terjadi di file frontend yang tidak disentuh (`apps/web/src/routes/HomePage.tsx:508`, properti stub `maintenanceCardSlot` pada `AdminBillingDashboardProps`) |
| Penghapusan Modul `maintenance` | `node scripts/verify-module-removal.mjs maintenance` | **Backend + Typecheck LULUS; Vitest GAGAL (pra-ada)** | Seluruh `go test` backend & `tsc --noEmit` lulus; gagal pada tes pra-ada frontend `StaffInboxHub.test.tsx` (2/144 tes gagal) |
| Frontend Unit Test Suite | `pnpm --filter web test:run` | **145/147 LULUS (2 pra-ada gagal)** | 35/36 file lulus; 1 file pra-ada gagal pada file frontend yang tidak tersentuh (`src/features/requests/components/__tests__/StaffInboxHub.test.tsx`, 2 assertion) |
| Validasi Skrip Shell & Compose | `bash -n ...` & `docker compose config` | **LULUS** | `tune-vps.sh`, `deploy-api.sh`, `scripts/vps/api.compose.yml` (`POSTGRES_PASSWORD=dummy`), dan `docker-compose.prod.yml` valid |

