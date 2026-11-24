# Dokumentasi Verifikasi Lingkungan & MCP Tooling

Dokumen ini mencatat hasil verifikasi lingkungan eksekusi, runtime, tools QA, serta kapabilitas Model Context Protocol (MCP) yang tersedia untuk pengembangan portal langganan engineering GiLabs (`app.gilabs.id`).

---

## 1. Verifikasi Runtime & Tooling Mesin

| Tool / Runtime | Target Versi | Versi Terdeteksi | Status | Catatan / Fallback |
| :--- | :--- | :--- | :--- | :--- |
| **Go** | 1.25+ | `go1.27.4 linux/amd64` | ✅ Lulus | Menggunakan standard library `log/slog` & Go modules |
| **Node.js** | 22+ | `v26.12.1` | ✅ Lulus | Mendukung native ESM & Next/Vite |
| **pnpm** | 9+ | `12.15.0` | ✅ Lulus | Digunakan untuk manajemen workspace monorepo |
| **Docker** | Aktif | `Docker 29.9.1, build dfc520d` | ✅ Lulus | Daemon berjalan, mendukung `docker compose` |
| **Bruno CLI** | 1.x+ | `@usebruno/cli v4.3.0` | ✅ Lulus | Tersedia via `npx @usebruno/cli` dan fallback otomatis pada skrip |

### Catatan Port Database:
* Port default PostgreSQL 5432 dan 5433 di host sedang aktif oleh instance lain.
* Port database untuk `docker-compose.yml` diset default ke `5434:5432` dengan env `DB_PORT=5434`.

---

## 2. MCP (Model Context Protocol) yang Tersedia

### A. Bruno MCP (`bruno-api`)
* **Tool:** `bruno_run_request`, `bruno_list_requests`, `bruno_get_request`, `bruno_list_environments`, `bruno_reset_session`.
* **Aksi Nyata:** Menjalankan automated test request terhadap endpoint API backend (`health`, `ready`, CRUD modul example).
* **Fallback:** Eksekusi CLI melalui script runner `npx @usebruno/cli run tools/bruno --env local`.

### B. Chrome DevTools MCP (`chrome-devtools-mcp`)
* **Tool:** `list_pages`, `new_page`, `navigate_page`, `take_screenshot`, `list_console_messages`, `list_network_requests`, `resize_page`, `click`, `fill`, `evaluate_script`.
* **Aksi Nyata:** Membuka Vite dev server frontend (`http://localhost:5173`), memverifikasi 0 console errors, melakukan resize viewport (375px, 768px, 1280px), dan mengambil screenshot ke `docs/qa/evidence/p1/`.
* **Fallback:** Vitest component testing & JSDOM screenshot/DOM snapshot jika MCP browser mengalami kendala.

### C. Go Language Server MCP (`gopls-mcp-server`)
* **Tool:** `go_diagnostics`, `go_search`, `go_workspace`, `go_package_api`.
* **Aksi Nyata:** Analisis statis Go, pengecekan tipe dan diagnostik kompilasi API.
* **Fallback:** `go vet ./...` dan `golangci-lint run`.

### D. Modern Web Guidance
* **Tool:** `pnpm dlx modern-web-guidance@latest <search|retrieve|list>`
* **Aksi Nyata:** Mengambil panduan `color`, `dark-mode`, dan `natural-interactions` untuk standarisasi `tokens.css` dan interaksi `Button`.
