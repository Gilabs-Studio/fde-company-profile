# Panduan Load & Full Testing k6 — GiLabs Portal (`daas-gilabs`)

Suite pengujian lengkap berbasis [Grafana k6](https://grafana.com/docs/k6/latest/) yang mencakup **seluruh endpoint API (`/api/v1`)**, **30 halaman Next.js**, **4 stream realtime SSE**, **keamanan RBAC/CSRF/IDOR**, serta **uji beban ribuan user** hingga crash/bottleneck terdeteksi.

---

## 1. Setup Lokal & AI Assistant (Antigravity + k6 MCP)

- **Binary `k6` (v2.4.0):** `/home/linuxbrew/.linuxbrew/bin/k6`
- **MCP Server (`k6 x mcp`):** Terdaftar di `~/.gemini/config/mcp_config.json` pada key `"k6"`.
- **Bundled k6 Skills (11 skill):** `~/.gemini/config/skills/k6-*/SKILL.md`.
- **Editor lain (Claude Code / Cursor / VS Code / Codex / OpenCode):**
  ```bash
  k6 x agent init claude-code
  k6 x agent status
  ```

---

## 2. Daftar Lengkap Skrip Pengujian (`tools/k6/tests/`)

| Skrip | NPM Script | Cakupan | Safety Guard |
|---|---|---|---|
| `smoke.js` | `pnpm k6:smoke` | Sanity check cepat + validasi JSON envelope `{ success: true }` | Bebas |
| `load.js` | `pnpm k6:load` | Beban normal berkelanjutan semua rute read-only (`TARGET_VUS=500`) | `ALLOW_PROD_LOAD=true` |
| `stress.js` | `pnpm k6:stress` | Stress test bertahap ribuan user (`PEAK_VUS=2000`) | `ALLOW_PROD_LOAD=true` |
| `spike.js` | `pnpm k6:spike` | Lonjakan trafik mendadak (`SPIKE_VUS=1500`) + pemulihan | `ALLOW_PROD_LOAD=true` |
| `web-ssr.js` | `pnpm k6:web` | Semua 9 rute publik + 21 rute portal Next.js SSR (`TARGET_VUS=1000`) | `ALLOW_PROD_LOAD=true` |
| `sse.js` | `pnpm k6:sse` | Uji koneksi persisten ke semua 4 endpoint SSE (`SSE_VUS=200`) | `ALLOW_PROD_LOAD=true` |
| `security-rbac.js` | `pnpm k6:security` | 401 unauth, 400 CSRF, 403 Xendit webhook & RBAC, 404 IDOR lintas tenant | `ALLOW_PROD_MUTATION=true` |
| `e2e-core.js` | `pnpm k6:e2e:core` | 100% endpoint Health, Auth, Orgs, Team, Staff Team, Activity Logs, Feedback, Notif, Assets | `ALLOW_PROD_MUTATION=true` |
| `e2e-backlog.js` | `pnpm k6:e2e:backlog` | 100% endpoint Requests, Roadmap, Change Requests, Consultations & Staff Backlog | `ALLOW_PROD_MUTATION=true` |
| `e2e-billing.js` | `pnpm k6:e2e:billing` | 100% endpoint Plans, Xendit guard, Subscribe, Invoices, Payment Proof & Confirm/Reject | `ALLOW_PROD_MUTATION=true` |
| `e2e-maintenance-workspace.js` | `pnpm k6:e2e:maintenance` | 100% endpoint VPS, Deploy Quote/Approve/Activate, Apps, Updates, Tickets & Workspace Chat | `ALLOW_PROD_MUTATION=true` |
| `full-production.js` | `pnpm k6:full` | **Orchestrator Multi-Skenario Production Full Test** (Public + Multi-role Read + Web SSR + SSE + Security) | `ALLOW_PROD_LOAD=true` |

---

## 3. Menjalankan Pengujian Lengkap

### A. Lokal (API `:8085`, Web `:3000`)
```bash
# 1. Smoke & Full E2E seluruh modul (Core, Backlog, Billing, Maintenance, Workspace, Security)
pnpm k6:smoke
STAFF_ADMIN_EMAIL="staff-admin-k6@example.com" STAFF_ADMIN_PASSWORD="K6StaffAdmin12345" \
STAFF_ENGINEER_EMAIL="staff-eng-k6@example.com" STAFF_ENGINEER_PASSWORD="K6StaffEng12345" \
pnpm k6:e2e:all

# 2. Test SSE & Web SSR
VUS=4 DURATION=5s k6 run tools/k6/tests/sse.js
VUS=2 DURATION=5s WEB_P95_MS=5000 k6 run tools/k6/tests/web-ssr.js

# 3. Orchestrator Full Test mode cepat lokal
QUICK_FULL=true WEB_P95_MS=5000 \
STAFF_ADMIN_EMAIL="staff-admin-k6@example.com" STAFF_ADMIN_PASSWORD="K6StaffAdmin12345" \
STAFF_ENGINEER_EMAIL="staff-eng-k6@example.com" STAFF_ENGINEER_PASSWORD="K6StaffEng12345" \
pnpm k6:full
```

### B. Production Full Test (`https://api.gilabs.id` & `https://app.gilabs.id`)
> [!CAUTION]
> **Selalu naikkan beban bertahap!** Mulai dari `smoke` -> `PEAK_VUS=300` -> `1000` -> `2000+` sambil memantau `docker stats` dan `docker logs -f gilabs_prod_api` di VPS.

```bash
# 1. Production Full Test (semua rute baca multi-role + 30 rute Web SSR + 4 stream SSE + security probe)
BASE_URL=https://api.gilabs.id \
WEB_BASE_URL=https://app.gilabs.id \
ALLOW_PROD_LOAD=true \
PEAK_VUS=500 \
WEB_VUS=300 \
SSE_VUS=100 \
CLIENT_EMAIL="client-loadtest@domain.id" CLIENT_PASSWORD="..." \
STAFF_ADMIN_EMAIL="staff-admin@domain.id" STAFF_ADMIN_PASSWORD="..." \
STAFF_ENGINEER_EMAIL="staff-eng@domain.id" STAFF_ENGINEER_PASSWORD="..." \
SUMMARY_OUT=tools/k6/results/prod-full-500.json \
k6 run tools/k6/tests/full-production.js

# 2. Stress test bertahap khusus API untuk mencari breaking point ribuan VU
BASE_URL=https://api.gilabs.id ALLOW_PROD_LOAD=true PEAK_VUS=2000 \
  SUMMARY_OUT=tools/k6/results/prod-stress-2000.json \
  k6 run tools/k6/tests/stress.js

# 3. Spike test mendadak
BASE_URL=https://api.gilabs.id ALLOW_PROD_LOAD=true SPIKE_VUS=1500 \
  k6 run tools/k6/tests/spike.js

# 4. Security check read-only di production (aman, tidak membuat data)
BASE_URL=https://api.gilabs.id SECURITY_READ_ONLY=true k6 run tools/k6/tests/security-rbac.js
```

---

## 4. Checklist Penting Production
1. **DB Pool (`apps/api/internal/platform/db/db.go`):** Default `MaxOpenConns: 25`, `MaxIdleConns: 10`. Jika antrean DB penuh pada `1000+` VU, perbesar pool sesuai `max_connections` PostgreSQL.
2. **Rate Limiter & Argon2id (`apps/api/internal/core/ratelimit.go`):** Login terkunci 15 menit setelah 5x gagal. Skrip k6 hanya login 1x di `setup()` dan memakai ulang Bearer token di seluruh VU.
3. **Monitoring VPS Saat Test:** Jalankan `docker stats` dan `docker logs -f --tail=100 gilabs_prod_api` untuk melihat OOM, CPU spike, atau error DB.
4. **Tuning OS Lokal (> 2.000 VU):** Cek `ulimit -n` (sudah `1048576`) dan `sysctl net.ipv4.ip_local_port_range`.
