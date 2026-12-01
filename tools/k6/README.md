# Panduan Load Testing k6 — GiLabs Portal (`daas-gilabs`)

Suite pengujian beban lokal berbasis [Grafana k6](https://grafana.com/docs/k6/latest/) untuk menguji ketahanan **API Go** dan **Frontend Next.js SSR** terhadap ribuan pengguna konkuren (*virtual users* / VUs) serta mendeteksi error `5xx`, timeout/network error, rate limiting (`429`), dan bottleneck latensi sebelum crash.

---

## 1. Setup Lokal & Integrasi AI Assistant (Antigravity + k6 MCP)

Mengikuti dokumentasi resmi Grafana k6 ([Configure your AI assistant](https://grafana.com/docs/k6/latest/set-up/configure-ai-assistant/)):

- **Binary `k6` (v2.x):** Terpasang via Homebrew di `/home/linuxbrew/.linuxbrew/bin/k6`.
- **MCP Server (`k6 x mcp`):** Terdaftar di `~/.gemini/config/mcp_config.json` pada key `"k6"` dengan `command: "/home/linuxbrew/.linuxbrew/bin/k6"` dan `args: ["x", "mcp"]`, sehingga AI assistant dapat memvalidasi skrip (`validate_script`), membaca dokumentasi k6 terbaru, dan menjalankan tes secara lokal.
- **Bundled Skills (`k6 x agent`):** Tersedia di `~/.gemini/config/skills/k6-*/SKILL.md` (`k6-test-planner`, `k6-load-test`, `k6-smoke-test`, `k6-browser-test`, `k6-playwright-converter`).
- **Jika memakai editor lain (Claude Code / Cursor / VS Code / Codex / OpenCode):** Anda bisa langsung menjalankan:
  ```bash
  k6 x agent init claude-code   # atau: cursor, vscode-copilot, codex-cli, opencode
  k6 x agent status
  ```

---

## 2. Daftar Skrip Pengujian (`tools/k6/tests/`)

Semua skrip **hanya melakukan operasi baca (`GET`)** setelah autentikasi di `setup()` sehingga tidak mengotori database production.

| Skrip | NPM Script | Tujuan | Default Skala |
|---|---|---|---|
| `tools/k6/tests/smoke.js` | `pnpm k6:smoke` | Sanity check cepat + validasi JSON envelope `{ success: true }` | `2` VU selama `15s` |
| `tools/k6/tests/load.js` | `pnpm k6:load` | Beban normal berkelanjutan | Ramp hingga `500` VU (`TARGET_VUS`) |
| `tools/k6/tests/stress.js` | `pnpm k6:stress` | Cari titik jenuh / crash di ribuan user bertahap | Ramp hingga `2000` VU (`PEAK_VUS`) |
| `tools/k6/tests/spike.js` | `pnpm k6:spike` | Lonjakan trafik mendadak (*burst*) + pemulihan | Lonjakan ke `1500` VU (`SPIKE_VUS`) |
| `tools/k6/tests/web-ssr.js` | `pnpm k6:web` | Uji ketahanan halaman publik Next.js SSR | Ramp hingga `1000` VU (`TARGET_VUS`) |

> **Safety Guard Production:** Untuk skrip berat (`load`, `stress`, `spike`, `web-ssr`), jika `BASE_URL` atau `WEB_BASE_URL` bukan `localhost` / `127.0.0.1`, k6 akan **menolak berjalan** kecuali Anda secara eksplisit menyertakan `-e ALLOW_PROD_LOAD=true`.

---

## 3. Cara Menjalankan Pengujian

### A. Pengujian Lokal (Default: API `127.0.0.1:8085`, Web `127.0.0.1:3000`)

```bash
# 1. Smoke test cepat
pnpm k6:smoke

# 2. Load / Stress test lokal dengan simpan laporan JSON
SUMMARY_OUT=tools/k6/results/local-stress.json PEAK_VUS=500 pnpm k6:stress

# 3. Override durasi & VU secara cepat tanpa stages panjang
VUS=50 DURATION=30s k6 run tools/k6/tests/load.js

# 4. Uji Web Next.js SSR lokal
VUS=50 DURATION=30s k6 run tools/k6/tests/web-ssr.js
```

### B. Pengujian Production (`https://app.gilabs.id` & `https://app.gilabs.id`)

> [!CAUTION]
> **Selalu naikkan beban secara bertahap!** Mulai dari `smoke`, lalu `PEAK_VUS=300` -> `1000` -> `2000+`. Jangan langsung menembak ribuan VU tanpa memantau CPU, RAM, dan koneksi database di VPS.

```bash
# 1. Smoke test public endpoints production (aman, beban sangat ringan)
BASE_URL=https://app.gilabs.id k6 run tools/k6/tests/smoke.js

# 2. Stress test bertahap ke API production (tahap awal: 300 VU, lalu naikkan ke 1000/2000+)
BASE_URL=https://app.gilabs.id \
ALLOW_PROD_LOAD=true \
PEAK_VUS=300 \
SUMMARY_OUT=tools/k6/results/prod-stress-300.json \
k6 run tools/k6/tests/stress.js

# 3. Stress test dengan authenticated read-only journey (pakai akun test khusus!)
BASE_URL=https://app.gilabs.id \
ALLOW_PROD_LOAD=true \
TEST_EMAIL="loadtest@contoh.id" \
TEST_PASSWORD="PasswordRahasia123" \
TEST_ROLE="client_owner" \
PEAK_VUS=1000 \
SUMMARY_OUT=tools/k6/results/prod-stress-auth-1000.json \
k6 run tools/k6/tests/stress.js

# 4. Spike test production
BASE_URL=https://app.gilabs.id \
ALLOW_PROD_LOAD=true \
SPIKE_VUS=1500 \
SUMMARY_OUT=tools/k6/results/prod-spike.json \
k6 run tools/k6/tests/spike.js

# 5. Web Next.js SSR production
WEB_BASE_URL=https://app.gilabs.id \
ALLOW_PROD_LOAD=true \
TARGET_VUS=1000 \
SUMMARY_OUT=tools/k6/results/prod-web-1000.json \
k6 run tools/k6/tests/web-ssr.js
```

---

## 4. Checklist Penting Sebelum Menembak Ribuan User ke Production

1. **Pool Koneksi Database (`apps/api/internal/platform/db/db.go`):**
   Default saat ini adalah `MaxOpenConns: 25` dan `MaxIdleConns: 10`. Pada beban ribuan VU konkuren, antrean koneksi DB akan menjadi bottleneck utama jika query lambat atau pool terlalu kecil dibanding `max_connections` PostgreSQL.
2. **Rate Limiter & CPU Login (`apps/api/internal/core/ratelimit.go`):**
   Endpoint `/api/v1/auth/login` memakai Argon2id (berat di CPU) dan mengunci IP/email selama 15 menit setelah 5 kali gagal login. Oleh karena itu, skrip suite ini hanya login **1 kali di `setup()`** dan menggunakan ulang token Bearer di seluruh VU.
3. **Pantau VPS Selama Tes Berjalan:**
   Buka SSH ke VPS di terminal terpisah dan jalankan:
   ```bash
   docker stats
   docker logs -f --tail=100 gilabs_prod_api
   ```
   Perhatikan lonjakan RAM (OOM kill), CPU 100%, atau error `too many connections` / `context deadline exceeded`.
4. **Tuning Mesin Lokal Jika Menjalankan > 2.000 VU:**
   Pastikan *file descriptor* (`ulimit -n`, ideal >= `65536`) dan rentang ephemeral port TCP lokal cukup lebar agar mesin pengirim tidak kehabisan socket (`cannot assign requested address`):
   ```bash
   ulimit -n
   sysctl net.ipv4.ip_local_port_range
   ```
   Lihat panduan resmi: [Fine-tuning OS for k6](https://grafana.com/docs/k6/latest/set-up/fine-tune-os/).
5. **Interpretasi Hasil:**
   Periksa ringkasan akhir di terminal:
   - `5xx Server Errors` harus `0` (jika > 0, ada crash/panic/timeout DB di backend atau reverse proxy).
   - `Network Errors` harus `0` (jika > 0, server/Nginx/Caddy menolak koneksi atau drop socket).
   - `429 Rate Limited`: mendeteksi batas rate-limit reverse proxy / API.
   - `Thresholds: PASSED` menandakan latensi p95/p99 dan error rate masih dalam batas aman.
