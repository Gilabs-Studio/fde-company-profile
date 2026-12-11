# Overview Project: GiLabs Portal (`app.gilabs.id`)

**GiLabs Portal** (PT Griya Innovations Labs) adalah platform **Engineering / Development-as-a-Service (DaaS) Subscription Portal** berbasis arsitektur modular multi-tenant. Klien berlangganan kapasitas pengerjaan software secara bulanan, mengajukan permintaan fitur/aplikasi/konsultasi melalui portal, memantau progres & timeline, mengelola aset serta deployment/maintenance aplikasi, hingga melakukan pembayaran dan penagihan dalam satu origin terpadu.

---

## 1. Tech Stack & Arsitektur Sistem

### 1.1 Tech Stack Utama
* **Frontend (`apps/web`):** Next.js 16 (App Router), React 19.2, TypeScript 5.7, Tailwind CSS v4 (sistem token semantik murni), TanStack Query v5, Zustand v5, React Hook Form + Zod, Framer Motion, Lenis, `next-intl` (i18n `id` & `en`).
* **Backend (`apps/api`):** Go 1.26, Gin (`github.com/gin-gonic/gin`), GORM + PostgreSQL 16 (migrasi SQL murni via Goose per modul), Argon2id password hashing, HttpOnly session cookies, proteksi CSRF (`X-Requested-With: app`), SSE (Server-Sent Events) untuk real-time events & workspace chat.
* **Storage & Integrasi:** Local storage atau Cloudflare R2 (`STORAGE_DRIVER=r2`), Xendit payment gateway webhook & invoice, SMTP mailer.
* **Infrastruktur Produksi:** Docker & Docker Compose (`docker-compose.prod.yml`), Caddy 2.8 reverse proxy (atau Nginx di VPS via `scripts/vps/`), PostgreSQL 16.

### 1.2 Topologi & Batas Arsitektur
```mermaid
graph TD
    Client["Browser Klien (app.gilabs.id)"]
    Proxy["Reverse Proxy (Caddy / Nginx)"]
    Web["Frontend Next.js (apps/web)"]
    API["Backend Go API (:8085) /api/v1"]
    DB[("PostgreSQL 16 Multi-Tenant")]
    Storage["Storage (Local / Cloudflare R2)"]

    Client --> Proxy
    Proxy -->|"/* (Web & Aset)"| Web
    Proxy -->|"/api/v1/* (REST & SSE)"| API
    API -->|"TenantScope(orgID)"| DB
    API --> Storage
```

* **Backend (`apps/api/internal/`):**
  * `platform/`: `config`, `db`, `logger`, `httpx`, `migrator`, `module`, `cache`, `resilience`, `storage`.
  * `core/`: `auth`, `orgs`, `users/team`, `assets`, `audit`, `numbering`, `notifications`, `notify`, `feedback`, `staff_team`, `staff_activity`, `events`, `ratelimit`, `billing_bridge`.
  * `modules/` (didaftarkan di `registry.go`, independen tanpa impor lintas modul dan tanpa FK lintas modul):
    1. `backlog` — Request/project backlog, roadmap item, change request, konsultasi, komentar, dan riwayat status.
    2. `billing` — Katalog paket, langganan (`bill_subscriptions`), invoice (`bill_invoices`), pembayaran manual & Xendit, analitik billing staf.
    3. `maintenance` — Aplikasi terkelola, server/VPS, deploy request & penawaran harga, log update, dan tiket maintenance.
    4. `workspace` — Live chat real-time (REST + SSE hub) antara klien dan tim GiLabs.
* **Frontend (`apps/web/src/`):**
  * Arah impor ketat: `routes -> features/<feature>/index.ts -> shared`.
  * Fitur tidak boleh mengimpor fitur lain; komponen di `components/` bersifat presentasional murni dan logika bisnis berada di `hooks/`.

---

## 2. Landing Page & Halaman Publik

Landing page dan halaman pemasaran dikelola di `apps/web/src/features/landing/` dan rute App Router terkait:

### 2.1 Struktur Section Landing Page (`/`)
1. **LandingHeader (`LandingHeader.tsx`):** Navbar sticky adaptif (`hero` / `dark` / `light`) dengan menu: *Cara Kerja*, *Industri* (dropdown 2-grid), *Harga*, *Tentang Kami*, serta tombol *Masuk* / *Daftar* (atau menu profil & *Dashboard* jika sudah login).
2. **HeroOpeningSection (`HeroOpeningSection.tsx`):** Sequence pembuka animasi & transisi visual.
3. **VibeCodingStatementSection (`VibeCodingStatementSection.tsx`):** Pernyataan nilai utama terkait pengembangan software terstruktur vs *vibe coding* mentah.
4. **RequestShowcase (`RequestShowcase.tsx`):** Simulasi interaktif cara mengirim permintaan fitur di portal.
5. **HumanAiPhilosophySection (`HumanAiPhilosophySection.tsx`):** Filosofi kolaborasi engineer manusia dan AI.
6. **WorkShowcaseSection (`#kemampuan`):** Showcase hasil pekerjaan dengan kartu 3D interaktif dan ontologi kemampuan.
7. **IndustriesShowcaseSection (`#industri`):** Showcase 7 vertikal industri:
   * Food & Beverage (`fnb`)
   * Retail (`retail`)
   * Distribusi & Logistik (`distribusi-logistik`)
   * Jasa Profesional (`jasa-profesional`)
   * Manufaktur (`manufaktur`)
   * Pendidikan & Kesehatan (`pendidikan-kesehatan`)
   * Properti & Konstruksi (`properti-konstruksi`)
8. **PricingSection (`#harga`):** 3 paket langganan bulanan + penjelasan definisi *Tugas\** + banner *Paket Mahasiswa*.
9. **OwnershipSection (`OwnershipSection.tsx`):** Penegasan kepemilikan 100% source code & infrastruktur oleh klien.
10. **FaqSection (`FaqSection.tsx`):** Daftar pertanyaan umum.
11. **Closing CTA (`#mulai`) & Footer:** Ajakan berlangganan, tautan ke `/pricing`, `/mahasiswa`, `/terms`, `/privacy`, `/signup`, `/login`.

### 2.2 Halaman Publik Lainnya
| Rute | Deskripsi |
| :--- | :--- |
| `/cara-kerja` | Penjelasan mendalam & simulasi alur kerja langganan (`CaraKerjaView`, `CaraKerjaStage`) |
| `/industry` & `/industry/[slug]` | Halaman daftar dan detail solusi per industri (`fnb`, `retail`, dll.) |
| `/pricing` | Halaman khusus paket & harga langganan |
| `/mahasiswa` | Halaman khusus **Paket Mahasiswa** dengan kalkulator estimasi & CTA WhatsApp |
| `/about-us` | Profil perusahaan PT Griya Innovations Labs |
| `/linktree` | Halaman tautan ringkas (social media / kontak) |
| `/checkout` | Alur checkout paket (mendukung guest checkout + registrasi sekaligus maupun user terautentikasi) |
| `/terms` & `/privacy` | Syarat & Ketentuan serta Kebijakan Privasi |
| `/login`, `/signup`, `/forgot-password`, `/auth/reset-password`, `/auth/invite` | Autentikasi, pendaftaran, reset password, dan penerimaan undangan tim |

---

## 3. Harga & Paket Layanan

### 3.1 Paket Langganan Engineering Bulanan (`billing`)
Data paket disajikan melalui `GET /api/v1/billing/plans` (dan fallback default di `landing.service.ts`):

| Paket | Harga / Bulan | Kapasitas Aktif | Estimasi & SLA Respons | Catatan Cakupan |
| :--- | :--- | :--- | :--- | :--- |
| **Starter** | **Rp 4.500.000** | 1 tugas\* aktif | Progres 3–7 hari kerja/tugas\*; Respons portal asinkron maks. 2 hari kerja | Unlimited request backlog, semua jenis aplikasi & fitur, 100% source code milik klien |
| **Growth** *(Pilihan Utama)* | **Rp 8.000.000** | 2 tugas\* aktif paralel | Update rutin tiap 2–4 hari kerja; Respons portal berkala maks. 1 hari kerja | Unlimited request backlog, 2x lebih cepat, 100% source code milik klien |
| **Scale** | **Rp 14.000.000** | Hingga 4 tugas\* aktif paralel | Review arsitektur & jalur komunikasi prioritas; Respons hari kerja sama | Unlimited request backlog, kapasitas engineering pod, 100% source code milik klien |

> **Catatan Tugas\*:** Setiap permintaan yang dikerjakan tim menjadi satu tugas\* aktif yang berjalan paralel sesuai kapasitas slot paket (`core_orgs.active_slot_limit`). Estimasi pengerjaan standar 1–3 hari kerja per tugas\* (atau sesuai kompleksitas/roadmap).

### 3.2 Paket Mahasiswa (`/mahasiswa`)
Program khusus mahasiswa dengan kuota terbatas (**10 slot/bulan**):
* **Harga Dasar:** **Rp 300.000 / project** (Web CRUD Sederhana 3–4 modul atau Landing Page Dinamis + Admin).
* **Add-on Opsional:**
  * Code Walkthrough 30 Menit: `+Rp 100.000`
  * Tambah 1 Modul CRUD: `+Rp 150.000`
* **Alur Pemesanan:** Mengisi form brief di `/mahasiswa`, menghitung estimasi total, lalu dikirim langsung ke WhatsApp admin (`buildMahasiswaWhatsappUrl`).

### 3.3 Paket Maintenance & Infrastruktur Aplikasi (`maintenance`)
Disajikan melalui `GET /api/v1/maintenance/tiers` sebagai katalog estimasi untuk aplikasi yang dikelola/di-deploy (hosting di server GiLabs maupun server klien):

| Kode Tier | Nama Tier | Siklus | Rentang Harga Estimasi | Default Harga / Setup | Jam Dev Termasuk | Contoh & Cakupan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `static` | **Statis / Tahunan** | Tahunan | Rp 450.000 – Rp 1.500.000 | Rp 900.000 / Setup Rp 500.000 | 2 jam | Landing page, company profile, portofolio; SSL otomatis, monitoring uptime dasar |
| `basic` | **Web Dinamis UMKM** | Bulanan | Rp 275.000 – Rp 1.000.000 | Rp 650.000 / Setup Rp 750.000 | 3 jam | WordPress aktif, web custom ringan, katalog; update CMS/plugin, backup mingguan/bulanan |
| `standard` | **Aplikasi Bisnis Menengah** | Bulanan | Rp 1.500.000 – Rp 5.000.000 | Rp 3.000.000 / Setup Rp 1.500.000 | 8 jam | Toko online, sistem booking, web app 1–3 modul; backup harian + uji restore, SLA 4–24 jam |
| `business` | **Sistem Operasional Aktif** | Bulanan | Rp 5.000.000 – Rp 12.000.000 | Rp 7.500.000 / Setup Rp 3.000.000 | 20 jam | POS, CRM, HRIS, integrasi payment; monitoring 24/7, backup cloud terpisah, SLA 1–4 jam |
| `critical` | **Enterprise & Mission-Critical** | Bulanan | Rp 12.000.000 – Rp 25.000.000+ | Rp 15.000.000 / Setup Rp 5.000.000 | 35 jam | ERP kompleks, multi-cabang, data sensitif; SLA uptime 99.9%, respon <1 jam, staging & DR |

---

## 4. Flow Bisnis & Perjalanan Pengguna

### 4.1 Alur Onboarding, Checkout & Aktivasi Langganan
```mermaid
flowchart LR
    A["Landing / Pricing"] --> B["Pilih Paket (Starter/Growth/Scale)"]
    B --> C{"Sudah Login?"}
    C -- Belum --> D["/signup atau Guest Checkout (/checkout)"]
    C -- Sudah --> E["/checkout"]
    D --> E
    E --> F["POST /api/v1/billing/subscribe"]
    F --> G["Invoice Dibuat (status: sent)"]
    G --> H{"Metode Bayar"}
    H -- Xendit --> I["POST .../xendit -> Bayar via Payment URL -> Webhook Xendit"]
    H -- Transfer Manual --> J["POST .../payments (Upload Bukti) -> Staff Confirm"]
    I --> K["Subscription Active & Slot Limit Organisasi Diperbarui"]
    J --> K
```

* Klien juga dapat membatalkan langganan di akhir periode (`cancel_at_period_end`), menjadwalkan perubahan paket (`scheduled_plan_id`), atau meng-upgrade paket (membuat invoice bertipe `upgrade`).

### 4.2 Alur Permintaan Fitur (`backlog`: Request & Consultation)
1. **Self-Service Request (`/requests`, `/requests/new`):**
   * Klien membuat permintaan baru dengan jenis (`feature`, `bug`, `improvement`, `integration`, `question`), prioritas (`low`, `normal`, `high`, `urgent`), preferensi UI style & tema warna, serta menyusun prioritas antrean (`reorder`).
   * **Siklus Status Request:** `inbox` -> `planned` -> `active` (menggunakan slot aktif organisasi) -> `in_review` -> `done` (atau `parked` / `cancelled`).
   * **Granular Roadmap Items:** Setiap project/request dapat dipecah menjadi item roadmap (`queued` -> `scheduled` -> `in_progress` -> `done` / `cancelled`) yang juga tampil di halaman **Timeline (`/schedule`)**.
   * **Change Requests:** Klien dapat mengajukan perubahan (`edit`, `remove`, `cancel`) pada project atau fitur (`pending` -> `approved` / `rejected` oleh staf).
   * **Kolaborasi:** Komentar dua arah dan riwayat perubahan status lengkap.

2. **Konsultasi Terpandu (`/consultations/new`, `/consultations/[id]`):**
   * Klien dapat menyimpan draf konsultasi, memilih mode (`call` atau `written`), dan mengirimkannya (`submitted` / `requested`).
   * Staf dapat meminta klarifikasi (`needs_clarification`), menjadwalkan sesi (`scheduled`), lalu menyusun ringkasan brief (`brief_ready`).
   * Klien dapat menyetujui brief (`approve`) untuk mengonversinya menjadi request aktif (`converted`) atau meminta revisi (`revise`).

### 4.3 Alur Workspace Chat & Aset
* **Workspace Live Chat (`/workspace`):** Komunikasi real-time antara klien dan tim GiLabs per thread/organisasi menggunakan SSE (`/api/v1/workspace/stream` & `/api/v1/staff/workspace/stream`).
* **Asset Management (`/assets`):** Penyimpanan aset desain, dokumen, atau file pendukung dengan kebijakan retensi otomatis per kategori (media 30 hari, source 90 hari, database dump 180 hari sesuai konfigurasi environment).

### 4.4 Alur Deploy & Maintenance Aplikasi (`/apps`, `/apps/[id]`, `/apps/[id]/report`)
```mermaid
flowchart LR
    A["Klien Ajukan Deploy Request (/apps)"] --> B["Status: requested"]
    B --> C["Staf Cek Kesiapan & Complexity Assessment"]
    C --> D["Staf Kirim Penawaran Harga (status: quoted)"]
    D --> E["Sistem Terbitkan Invoice Maintenance via Billing Bridge"]
    E --> F["Klien Approve & Bayar Invoice (status: approved)"]
    F --> G["Staf Aktivasi Aplikasi ke Server/VPS (status: live)"]
    G --> H["Monitoring Health, Uptime, Log Update & Tiket Maintenance"]
```

* **Hosting:** Mendukung server terkelola GiLabs (`gilabs`) maupun server milik klien (`client`).
* **Tiket & Update:** Klien dapat membuka tiket `bug` atau `improvement` pada aplikasi aktif; staf/engineer mencatat log update (`feature`, `improvement`, `bugfix`, `security`, `version`, `backup`, `ssl`, `incident`) dan laporan bulanan (`/apps/[id]/report`).

### 4.5 Peran Pengguna & Hak Akses (RBAC)
* **Klien:**
  * `client_owner`: Akses penuh organisasi, kelola tim & undangan (`/team`), billing, request, konsultasi, aset, aplikasi maintenance, dan pengaturan organisasi (`/account`).
  * `client_member`: Akses kolaborasi sesuai permission anggota tim.
* **Staf Internal GiLabs (`/clients`, `/clients/[id]`, `/admin/*`):**
  * `staff_admin`: Manajemen organisasi klien, verifikasi pembayaran & billing analytics, manajemen tim staf (`/admin/developers`), audit & activity logs (`/admin/activity-logs`), manajemen feedback (`/admin/feedback`).
  * `staff_engineer`: Eksekusi backlog, konfirmasi estimasi, roadmap, review change request, konsultasi, serta manajemen server/VPS, deploy request, dan aplikasi maintenance.

---

## 5. Daftar Rute Web Utama (`apps/web/src/app/`)

| Kelompok | Rute |
| :--- | :--- |
| **Publik & Marketing** | `/`, `/cara-kerja`, `/industry`, `/industry/[slug]`, `/pricing`, `/mahasiswa`, `/about-us`, `/linktree`, `/terms`, `/privacy` |
| **Auth & Checkout** | `/login`, `/signup`, `/forgot-password`, `/auth/reset-password`, `/auth/invite`, `/checkout` |
| **Portal Klien** | `/dashboard`, `/requests`, `/requests/new`, `/schedule`, `/consultations/new`, `/consultations/[id]`, `/workspace`, `/assets`, `/apps`, `/apps/[id]`, `/apps/[id]/report`, `/billing`, `/team`, `/notifications`, `/feedback`, `/account` |
| **Konsol Staf / Admin** | `/clients`, `/clients/[id]`, `/admin/developers`, `/admin/activity-logs`, `/admin/feedback` |

---

## 6. Maintenance Sistem, Operasional, Deployment & QA

Seluruh prosedur operasional terdokumentasi di `docs/runbook.md`, `README.md`, `package.json`, dan folder `scripts/` serta `tools/`.

### 6.1 Pengembangan Lokal
```bash
pnpm db:up          # Menyalakan PostgreSQL 16 via Docker Compose
pnpm dev:api        # Menjalankan Go API server (port 8085)
pnpm dev:web        # Menjalankan Next.js dev server (port 5173)
```

### 6.2 Produksi & Deployment
* **Docker Compose (`docker-compose.prod.yml`):** Menjalankan 3 service utama (`postgres`, `api`, `web` Caddy) dengan tuning memori & koneksi (PostgreSQL `max_connections=80`, `shared_buffers=1536MB`; API `GOMEMLIMIT=1200MiB`, `DB_MAX_OPEN_CONNS=40`, rate limiting, idempotency cache, dan graceful shutdown 35s untuk koneksi SSE).
* **Auto-Migrate:** Entrypoint `deploy/entrypoint-api.sh` menjalankan `/app/server migrate` otomatis sebelum API menerima trafik.
* **Deploy VPS & Tuning:**
  * `pnpm deploy` -> `scripts/vps/deploy-api.sh` (mendukung `SYNC_ENV=1`, `TUNE_HOST=1`).
  * `pnpm rollback` -> `scripts/vps/rollback-api.sh`.
  * `scripts/vps/tune-vps.sh` untuk tuning kernel (`somaxconn`, `tcp_tw_reuse`), systemd `LimitNOFILE=65535`, dan Nginx (`keepalive 64`, `proxy_buffering off` untuk SSE).

### 6.3 Backup, Restore & Utilitas Darurat
* **Backup Harian (`scripts/backup.sh`):** Dump terkompresi `pg_dump -Fc` + verifikasi SHA256 checksum + retensi otomatis 7 hari.
* **Restore (`scripts/restore.sh`):** Validasi SHA256 sebelum `pg_restore --clean --if-exists`.
* **Uji Integritas Backup:** `node scripts/test-backup-restore.mjs`.
* **Pembuatan Staf Darurat CLI:** `./server create-staff --email="..." --name="..."` (hashing Argon2id ke `core_users` dengan role `staff_admin`).

### 6.4 Pengujian, Linting Batas Arsitektur & Load Testing
| Perintah | Fungsi |
| :--- | :--- |
| `pnpm test` | Menjalankan unit & integrasi test Frontend (Vitest) dan Backend (`go test ./...`) |
| `pnpm qa:api` | Menjalankan 45+ skenario pengujian API E2E menggunakan Bruno CLI (`tools/bruno/`) |
| `pnpm check:semantic-css` | Memastikan tidak ada warna hex/palet mentah atau arbitrary CSS di komponen UI |
| `pnpm check:boundaries` | Memvalidasi batas impor frontend (`routes -> features -> shared`) |
| `pnpm verify:module-removal <modul>` | Memastikan modul (`backlog`, `billing`, `maintenance`, `workspace`) dapat dicabut bersih |
| `node scripts/scan-secrets.mjs` | Pemindaian kebocoran kredensial/secret pada repositori |
| `pnpm k6:smoke` / `k6:load` / `k6:stress` / `k6:spike` / `k6:e2e:all` | Suite load, stress, SSE, RBAC security, dan E2E testing menggunakan k6 (`tools/k6/`) |
