# Mapping Lengkap API, Action & Strategi Pengujian — GiLabs Portal

Dokumen ini memetakan **seluruh endpoint API backend (`/api/v1`)**, **action bisnis**, **peran & izin**, serta **30 halaman web Next.js** untuk pengujian menyeluruh (fungsional, keamanan/RBAC/IDOR, realtime SSE, dan beban ribuan user via k6).

> [!NOTE]
> **Aturan Global Middleware ([`httpx/middleware.go`](../../apps/api/internal/platform/httpx/middleware.go)):**
> * Semua request selain `GET`, `HEAD`, dan `OPTIONS` (kecuali webhook `/api/v1/billing/webhooks/*`) **wajib** menyertakan header `X-Requested-With: app`, jika tidak akan ditolak `400 Bad Request`.
> * Isolasi tenant: akses lintas organisasi oleh klien harus mengembalikan **`404 Not Found`** (bukan `403`).

---

## 1. Matriks Peran & Izin Aktual

Sumber kebenaran: [`apps/api/internal/core/domain.go`](../../apps/api/internal/core/domain.go).

| Peran | Izin yang Dimiliki | Catatan Scope |
| :--- | :--- | :--- |
| **`public`** | *(tanpa token)* | Health, login/register, password reset, preview/accept invite, katalog paket & tier publik |
| **`client_owner`** | `org:read`, `org:update`, `team:read`, `team:invite`, `team:manage`, `backlog:read`, `backlog:create`, `backlog:prioritize`, `backlog:review`, `billing:manage`, `maintenance:read`, `maintenance:request` | Pemilik org klien (akses penuh portal klien termasuk tim & billing) |
| **`client_member`** | `org:read`, `team:read`, `backlog:read`, `backlog:create`, `backlog:prioritize`, `backlog:review`, `maintenance:read`, `maintenance:request` | Anggota tim klien (tidak bisa ubah org, kelola tim, atau akses billing) |
| **`staff_admin`** | `staff:access`, `staff:orgs:manage`, `staff:audit:read`, `staff:feedback:manage`, `staff:team:manage`, `org:read`, `org:update`, `team:read`, `team:invite`, `team:manage`, `billing:manage` | Manajemen org klien, staf internal, audit, feedback, dan billing staff |
| **`staff_engineer`** | `staff:access`, `staff:audit:read`, `org:read`, `team:read`, `backlog:read`, `backlog:approve`, `backlog:schedule`, `maintenance:read`, `maintenance:manage` | Eksekusi backlog, jadwal/roadmap, konsultasi, workspace chat, aset, & maintenance/VPS |

### Klasifikasi Strategi Pengujian
| Tag Strategi | Arti & Tujuan | Target Lingkungan |
| :--- | :--- | :--- |
| `k6-prod-read` | Aman untuk load/stress/spike test **ribuan VU** karena hanya `GET` | Lokal & Production (`ALLOW_PROD_LOAD=true`) |
| `k6-sse` | Uji koneksi persisten *Server-Sent Events* konkuren (cek goroutine/FD/timeout proxy) | Lokal & Staging/Prod (bertahap) |
| `bruno-e2e` / `staging-write` | Mutasi data (`POST`/`PATCH`/`PUT`/`DELETE`) — uji validasi, transaksi DB, concurrency, idempotency | Lokal (`pnpm qa:api`) & Staging (**hindari** loop massal di prod) |
| `security-rbac` | Uji `401` (tanpa sesi), `403` (lintas role), `404` (IDOR lintas org), `400` (tanpa `X-Requested-With: app`), `429` (rate limit) | Lokal & Staging |

---

## 2. Mapping Lengkap Semua Endpoint API (`/api/v1`)

### 2.1 Health & Readiness (`apps/api/cmd/server/main.go`)

| Method | Path | Action / Fungsi | Role / Auth | Tipe | Strategi Test | Status Saat Ini |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Liveness check server API | Public | Read | `k6-prod-read`, `bruno-e2e` | ✅ k6 + Bruno |
| `HEAD` | `/api/v1/health` | Liveness check ringan (probe) | Public | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) |
| `GET` | `/api/v1/ready` | Readiness check + ping PostgreSQL | Public | Read | `k6-prod-read`, `bruno-e2e` | ✅ k6 + Bruno |
| `HEAD` | `/api/v1/ready` | Readiness probe ringan | Public | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) |

### 2.2 Core — Auth & Profil (`apps/api/internal/core/routes.go`)

| Method | Path | Action / Fungsi | Role / Auth | Tipe | Strategi Test | Status Saat Ini |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Registrasi org & client owner baru (Argon2id + WhatsApp + rate limit) | Public | Write | `bruno-e2e`, `security-rbac` (`409` duplikat, `429` limit) | ✅ k6 (`k6:e2e:core`) + Bruno (`maintenance` flow) |
| `POST` | `/api/v1/auth/login` | Login + set cookie `gilabs_session` & token Bearer (rate limit 5 gagal/15m) | Public | Write | `k6` (`setup()` 1x), `bruno-e2e`, `security-rbac` (`401`/`429`) | ✅ k6 `setup()` + Bruno |
| `POST` | `/api/v1/auth/password/forgot` | Kirim token reset password (Resend) | Public | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) + Bruno (`core/09`) |
| `POST` | `/api/v1/auth/password/reset` | Reset password via token | Public | Write | `bruno-e2e`, `security-rbac` (token expired/invalid) | ✅ k6 (`k6:e2e:core`) |
| `GET` | `/api/v1/auth/invites/:token` | Preview undangan tim/owner | Public | Read | `bruno-e2e` (`200`/`404`) | ✅ k6 (`k6:e2e:core`) + Bruno (`core/10` 404) |
| `POST` | `/api/v1/auth/invites/:token/accept` | Terima undangan & buat/aktivasi akun | Public | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) + `e2e-regression-prod.mjs` |
| `POST` | `/api/v1/auth/logout` | Cabut sesi aktif | Authenticated | Write | `k6` (`teardown()`), `bruno-e2e` | ✅ k6 + Bruno |
| `GET` | `/api/v1/auth/me` | Ambil profil user, org, role, permissions | Authenticated | Read | `k6-prod-read`, `bruno-e2e`, `security-rbac` (`401`) | ✅ k6 + Bruno |
| `PATCH` | `/api/v1/auth/profile` | Ubah profil akun sendiri | Authenticated | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) |
| `POST` | `/api/v1/auth/password/change` | Ganti password dengan verifikasi password lama | Authenticated | Write | `bruno-e2e`, `security-rbac` | ✅ k6 (`k6:e2e:core`) |

### 2.3 Core — Organisasi & Tim Klien (`apps/api/internal/core/routes.go`)

| Method | Path | Action / Fungsi | Role / Permission | Tipe | Strategi Test | Status Saat Ini |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/orgs/current` | Detail organisasi aktif klien | Client (`authMW`, `RequireOrg`) | Read | `k6-prod-read`, `bruno-e2e` | ✅ k6 (`client_*`) |
| `PATCH` | `/api/v1/orgs/current` | Update nama/profil org klien | Client (`org:update`) | Write | `bruno-e2e`, `security-rbac` (`client_member` -> `403`) | ✅ k6 (`k6:e2e:core`) |
| `GET` | `/api/v1/team/members` | Daftar anggota & pending invites org | Client (`team:read`) | Read | `k6-prod-read`, `bruno-e2e`, `security-rbac` (`401`) | ✅ Bruno (`core/03` 401) |
| `POST` | `/api/v1/team/invites` | Undang anggota tim baru ke org | Client (`team:invite`) | Write | `bruno-e2e`, `security-rbac` (`client_member` -> `403`) | ✅ k6 (`k6:e2e:core`) |
| `DELETE` | `/api/v1/team/invites/:id` | Batalkan undangan tim | Client (`team:manage`) | Write | `bruno-e2e`, `security-rbac` (`404` lintas org) | ✅ k6 (`k6:e2e:core`) |
| `PATCH` | `/api/v1/team/members/:id` | Ubah peran anggota tim | Client (`team:manage`) | Write | `bruno-e2e`, `security-rbac` | ✅ k6 (`k6:e2e:core`) |
| `DELETE` | `/api/v1/team/members/:id` | Hapus anggota tim | Client (`team:manage`) | Write | `bruno-e2e`, `security-rbac` | ✅ k6 (`k6:e2e:core`) |

### 2.4 Core — Staff Admin, Tim Internal, Audit, Feedback & Events (`apps/api/internal/core/routes.go`)

| Method | Path | Action / Fungsi | Role / Permission | Tipe | Strategi Test | Status Saat Ini |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/staff/orgs` | Daftar semua organisasi klien | Staff (`staffMW`) | Read | `k6-prod-read` (`TEST_ROLE=staff`), `bruno-e2e` | ✅ k6 + Bruno |
| `POST` | `/api/v1/staff/orgs` | Buat organisasi klien baru | Staff (`staff:orgs:manage`) | Write | `bruno-e2e`, `security-rbac` (`staff_engineer` -> `403`) | ✅ k6 (`k6:e2e:core`) + Bruno |
| `GET` | `/api/v1/staff/orgs/:id` | Detail organisasi klien | Staff (`staffMW`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) |
| `PATCH` | `/api/v1/staff/orgs/:id` | Update org / suspend / slot limit | Staff (`staff:orgs:manage`) | Write | `bruno-e2e`, `security-rbac` | ✅ k6 (`k6:e2e:core`) |
| `POST` | `/api/v1/staff/orgs/:id/invites` | Undang owner pertama untuk org | Staff (`staff:orgs:manage`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) + `e2e-regression-prod.mjs` |
| `GET` | `/api/v1/staff/orgs/:id/members` | Daftar anggota org tertentu | Staff (`staffMW`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) |
| `GET` | `/api/v1/staff/audit-logs` | Daftar log audit global | Staff (`staff:audit:read`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) + Bruno (`notifications/05`) |
| `GET` | `/api/v1/staff/events/stream` | Stream SSE event global staff | Staff (`staffMW`) | SSE | `k6-sse` (cek koneksi konkuren) | ✅ k6 (`k6:sse` + `k6:full`) |
| `GET` | `/api/v1/staff/feedbacks/summary` | Ringkasan status feedback | Staff (`staff:feedback:manage`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) + Bruno (`feedback/05`) |
| `GET` | `/api/v1/staff/feedbacks` | Daftar feedback seluruh user | Staff (`staff:feedback:manage`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) + Bruno (`feedback/06`) |
| `PATCH` | `/api/v1/staff/feedbacks/:id` | Ubah status feedback (read/resolved) | Staff (`staff:feedback:manage`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) + Bruno (`feedback/07`) |
| `GET` | `/api/v1/staff/team` | Daftar akun staf internal | Staff (`staff:team:manage`) | Read | `bruno-e2e`, `security-rbac` (`staff_engineer` -> `403`) | ✅ k6 (`k6:e2e:core`) |
| `POST` | `/api/v1/staff/team` | Tambah anggota staf baru | Staff (`staff:team:manage`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) |
| `PATCH` | `/api/v1/staff/team/:id` | Update data/status staf | Staff (`staff:team:manage`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) |
| `POST` | `/api/v1/staff/team/:id/reset-password` | Reset password anggota staf | Staff (`staff:team:manage`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) |
| `POST` | `/api/v1/staff/team/:id/revoke-sessions` | Cabut seluruh sesi anggota staf | Staff (`staff:team:manage`) | Write | `bruno-e2e`, `security-rbac` (sesi lama -> `401`) | ✅ k6 (`k6:e2e:core`) |
| `DELETE` | `/api/v1/staff/team/:id` | Hapus anggota staf | Staff (`staff:team:manage`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) |
| `GET` | `/api/v1/staff/activity-logs` | Daftar log aktivitas staf | Staff (`staff:team:manage`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) |
| `GET` | `/api/v1/staff/activity-logs/export` | Ekspor log aktivitas staf ke CSV | Staff (`staff:team:manage`) | Read | `bruno-e2e` (cek header CSV & performa query besar) | ✅ k6 (`k6:e2e:core`) |

### 2.5 Core — Feedback User, Org Events SSE & Notifikasi (`apps/api/internal/core/routes.go`)

| Method | Path | Action / Fungsi | Role / Auth | Tipe | Strategi Test | Status Saat Ini |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/feedback` | Kirim feedback user | Authenticated | Write | `bruno-e2e` (`401`, `400`, `201`) | ✅ k6 (`k6:e2e:core`) + Bruno (`feedback/03-04`) |
| `GET` | `/api/v1/feedback/mine` | Daftar feedback milik user sendiri | Authenticated | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) |
| `GET` | `/api/v1/events/stream` | Stream SSE event organisasi klien | Client (`authMW`, `RequireOrg`) | SSE | `k6-sse` (simulasi ratusan tab terbuka) | ✅ k6 (`k6:sse` + `k6:full`) |
| `GET` | `/api/v1/account/notifications` | Ambil preferensi notifikasi user | Authenticated | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) + Bruno (`notifications/03`) |
| `PUT` | `/api/v1/account/notifications` | Update preferensi notifikasi user | Authenticated | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) + Bruno (`notifications/04`) |
| `GET` | `/api/v1/notifications` | Daftar inbox notifikasi | Authenticated | Read | `bruno-e2e`, `k6-prod-read` | ✅ k6 (`k6:full` + `k6:e2e:core`) |
| `GET` | `/api/v1/notifications/summary` | Jumlah notifikasi belum dibaca | Authenticated | Read | `k6-prod-read`, `bruno-e2e` | ✅ k6 |
| `POST` | `/api/v1/notifications/read-all` | Tandai semua notifikasi dibaca | Authenticated | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) |
| `POST` | `/api/v1/notifications/read-group` | Tandai grup notifikasi dibaca | Authenticated | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) |
| `POST` | `/api/v1/notifications/:id/read` | Tandai 1 notifikasi dibaca | Authenticated | Write | `bruno-e2e`, `security-rbac` (`404` milik user lain) | ✅ k6 (`k6:e2e:core`) |

### 2.6 Core — Manajemen Aset (`apps/api/internal/core/assets.go`)

| Method | Path | Action / Fungsi | Role / Permission | Tipe | Strategi Test | Status Saat Ini |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/assets` | Daftar aset organisasi klien | Client (`authMW`, `orgMW`) | Read | `k6-prod-read`, `bruno-e2e` | ✅ k6 (`k6:full` + `k6:e2e:core`) |
| `GET` | `/api/v1/assets/summary` | Ringkasan kuota/retensi aset klien | Client (`authMW`, `orgMW`) | Read | `k6-prod-read`, `bruno-e2e` | ✅ k6 (`k6:full` + `k6:e2e:core`) |
| `POST` | `/api/v1/assets` | Upload file aset klien (R2/Local) | Client (`authMW`, `orgMW`) | Write | `bruno-e2e` (validasi MIME, ukuran, storage) | ✅ k6 (`k6:e2e:core`) |
| `GET` | `/api/v1/assets/:id/content` | Unduh/stream konten file aset klien | Client (`authMW`, `orgMW`) | Read | `bruno-e2e`, `security-rbac` (`404` lintas org) | ✅ k6 (`k6:e2e:core`) |
| `GET` | `/api/v1/staff/assets` | Daftar aset lintas org (staff) | Staff (`backlog:read`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) |
| `GET` | `/api/v1/staff/assets/summary` | Ringkasan aset staff | Staff (`backlog:read`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) |
| `POST` | `/api/v1/staff/assets` | Upload file aset oleh staff | Staff (`backlog:read`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) |
| `GET` | `/api/v1/staff/assets/:id/content` | Unduh/stream konten aset (staff) | Staff (`backlog:read`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) |
| `DELETE` | `/api/v1/staff/assets/:id` | Expire/hapus aset oleh staff | Staff (`backlog:read`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:core`) |

### 2.7 Modul Backlog — Client Requests & Consultations (`apps/api/internal/modules/backlog/routes.go`)

#### A. Client Requests (`/api/v1/requests`)
| Method | Path | Action / Fungsi | Permission | Tipe | Strategi Test | Status Saat Ini |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/requests` | Daftar backlog request org | `backlog:read` | Read | `k6-prod-read`, `bruno-e2e` | ✅ k6 + Bruno (401) |
| `POST` | `/api/v1/requests` | Buat request backlog baru | `backlog:create` | Write | `bruno-e2e`, `staging-write` | ✅ k6 (`k6:e2e:backlog`) + `e2e-regression-prod.mjs` |
| `PATCH` | `/api/v1/requests/reorder` | Urutkan prioritas antrean request | `backlog:prioritize` | Write | `bruno-e2e` (cek race condition reorder) | ✅ k6 (`k6:e2e:backlog`) |
| `GET` | `/api/v1/requests/capacity` | Cek slot aktif vs kuota org | `backlog:read` | Read | `k6-prod-read`, `bruno-e2e` | ✅ k6 |
| `GET` | `/api/v1/requests/:id` | Detail 1 request backlog | `backlog:read` | Read | `bruno-e2e`, `security-rbac` (`404` lintas org) | ✅ k6 (`k6:e2e:backlog`) |
| `PATCH` | `/api/v1/requests/:id` | Edit detail request | `backlog:create` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `PATCH` | `/api/v1/requests/:id/roadmap` | Update urutan/struktur roadmap | `backlog:prioritize` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `POST` | `/api/v1/requests/:id/roadmap` | Tambah item roadmap | `backlog:create` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `PATCH` | `/api/v1/requests/:id/roadmap/:itemId` | Edit item roadmap | `backlog:create` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `DELETE` | `/api/v1/requests/:id/roadmap/:itemId` | Hapus item roadmap | `backlog:create` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `POST` | `/api/v1/requests/:id/roadmap/read` | Tandai roadmap sudah dibaca | `backlog:read` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `GET` | `/api/v1/requests/:id/change-requests` | Daftar change request pada task | `backlog:read` | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `POST` | `/api/v1/requests/:id/change-requests` | Ajukan change request baru | `backlog:create` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `DELETE` | `/api/v1/requests/:id/change-requests/:crId` | Tarik kembali change request | `backlog:create` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `POST` | `/api/v1/requests/:id/transition` | Transisi status oleh klien (approve/revise rilis) | `backlog:review` | Write | `bruno-e2e` (state machine check) | ✅ k6 (`k6:e2e:backlog`) |
| `GET` | `/api/v1/requests/:id/comments` | Daftar komentar request | `backlog:read` | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `POST` | `/api/v1/requests/:id/comments` | Kirim komentar pada request | `backlog:read` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `GET` | `/api/v1/requests/:id/history` | Riwayat perubahan status request | `backlog:read` | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |

#### B. Client Consultations (`/api/v1/consultations`)
| Method | Path | Action / Fungsi | Permission | Tipe | Strategi Test | Status Saat Ini |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/consultations/quota` | Cek kuota konsultasi klien | `backlog:read` | Read | `bruno-e2e`, `k6-prod-read` | ✅ k6 (`k6:full` + `k6:e2e:backlog`) |
| `GET` | `/api/v1/consultations` | Daftar konsultasi org | `backlog:read` | Read | `k6-prod-read`, `bruno-e2e` | ✅ k6 |
| `POST` | `/api/v1/consultations` | Buat & langsung ajukan konsultasi | `backlog:create` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `POST` | `/api/v1/consultations/draft` | Simpan draft konsultasi | `backlog:create` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `GET` | `/api/v1/consultations/:id` | Detail konsultasi | `backlog:read` | Read | `bruno-e2e`, `security-rbac` (`404` lintas org) | ✅ k6 (`k6:e2e:backlog`) |
| `PATCH` | `/api/v1/consultations/:id/draft` | Edit draft konsultasi | `backlog:create` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `POST` | `/api/v1/consultations/:id/submit` | Submit draft menjadi konsultasi aktif | `backlog:create` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `POST` | `/api/v1/consultations/:id/clarify` | Jawab pertanyaan klarifikasi dari engineer | `backlog:create` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `POST` | `/api/v1/consultations/:id/approve` | Setujui brief hasil konsultasi | `backlog:create` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `POST` | `/api/v1/consultations/:id/revise` | Minta revisi brief konsultasi | `backlog:create` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `POST` | `/api/v1/consultations/:id/cancel` | Batalkan konsultasi | `backlog:create` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |

#### C. Staff Backlog (`/api/v1/staff/...`)
> [!WARNING]
> **Catatan Audit RBAC (`domain.go` vs `backlog/routes.go`):**
> * `staff_admin` **tidak** memiliki izin `backlog:*` (kecuali juga terdaftar sebagai member org), sehingga endpoint staff backlog diakses dengan akun **`staff_engineer`**.
> * `POST /staff/orgs/:id/requests` mensyaratkan `backlog:create` dan `PATCH /staff/orgs/:id/requests/reorder` mensyaratkan `backlog:prioritize`, padahal `staff_engineer` di [`domain.go`](../../apps/api/internal/core/domain.go#L74-L84) saat ini hanya diberi `backlog:read`, `backlog:approve`, `backlog:schedule`. Wajib diuji pada suite RBAC agar diketahui apakah disengaja atau bug izin.

| Method | Path | Action / Fungsi | Permission | Tipe | Strategi Test | Status Saat Ini |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/staff/requests` | Daftar seluruh request klien (antrean staf) | `backlog:read` | Read | `k6-prod-read`, `bruno-e2e` | ✅ k6 + Bruno (`backlog/04`) |
| `GET` | `/api/v1/staff/orgs/:id/requests` | Daftar request milik org tertentu | `backlog:read` | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) + Bruno (`backlog/05`) |
| `POST` | `/api/v1/staff/orgs/:id/requests` | Staf membuatkan request untuk org | `backlog:create` | Write | `bruno-e2e`, `security-rbac` | ✅ k6 (`k6:e2e:backlog`) |
| `PATCH` | `/api/v1/staff/orgs/:id/requests/reorder` | Staf mengurutkan request org | `backlog:prioritize` | Write | `bruno-e2e`, `security-rbac` | ✅ k6 (`k6:e2e:backlog`) |
| `PATCH` | `/api/v1/staff/requests/:id` | Update jadwal/estimasi/detail oleh staf | `backlog:schedule` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `POST` | `/api/v1/staff/requests/:id/confirm-estimate` | Konfirmasi estimasi pengerjaan | `backlog:approve` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `PATCH` | `/api/v1/staff/requests/:id/roadmap` | Update roadmap dari sisi staf | `backlog:schedule` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `POST` | `/api/v1/staff/requests/:id/roadmap` | Tambah item roadmap dari sisi staf | `backlog:schedule` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `PATCH` | `/api/v1/staff/requests/:id/roadmap/:itemId` | Edit item roadmap dari sisi staf | `backlog:schedule` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `POST` | `/api/v1/staff/requests/:id/transition` | Transisi status request (scheduled -> in_progress -> done, dll.) | `backlog:approve` | Write | `bruno-e2e` (slot limit & state machine) | ✅ k6 (`k6:e2e:backlog`) + `e2e-regression-prod.mjs` |
| `GET` | `/api/v1/staff/requests/:id/comments` | Baca komentar request sebagai staf | `backlog:read` | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `POST` | `/api/v1/staff/requests/:id/comments` | Kirim komentar staf ke request | `backlog:read` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `GET` | `/api/v1/staff/change-requests` | Daftar change request masuk | `backlog:read` | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) + Bruno (`backlog/07`) |
| `POST` | `/api/v1/staff/change-requests/:id/review` | Setujui/tolak change request | `backlog:approve` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `GET` | `/api/v1/staff/consultations` | Daftar konsultasi masuk | `backlog:read` | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) + Bruno (`backlog/06`) |
| `GET` | `/api/v1/staff/consultations/:id` | Detail konsultasi sisi staf | `backlog:read` | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `POST` | `/api/v1/staff/consultations/:id/clarify` | Minta klarifikasi ke klien | `backlog:approve` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `POST` | `/api/v1/staff/consultations/:id/schedule` | Jadwalkan sesi konsultasi | `backlog:approve` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |
| `POST` | `/api/v1/staff/consultations/:id/brief` | Kirim brief hasil konsultasi | `backlog:approve` | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:backlog`) |

### 2.8 Modul Billing (`apps/api/internal/modules/billing/routes.go`)

| Method | Path | Action / Fungsi | Role / Permission | Tipe | Strategi Test | Status Saat Ini |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/billing/plans` | Katalog paket langganan publik | Public | Read | `k6-prod-read`, `bruno-e2e` | ✅ k6 |
| `POST` | `/api/v1/billing/webhooks/xendit` | Callback webhook pembayaran Xendit (tanpa `X-Requested-With`, verifikasi token callback) | Public (Webhook Token) | Write | `bruno-e2e`, `security-rbac` (token salah -> `401`/`403`, idempotency) | ✅ k6 (`k6:e2e:billing`) |
| `GET` | `/api/v1/billing/payments/:id/proof` | Unduh bukti bayar (owner org atau staf) | Authenticated | Read | `bruno-e2e`, `security-rbac` (`404` org lain) | ✅ k6 (`k6:e2e:billing`) |
| `GET` | `/api/v1/billing/subscription` | Langganan aktif org klien | Client (`billing:manage`) | Read | `k6-prod-read`, `bruno-e2e`, `security-rbac` (`client_member` -> `403`) | ✅ k6 (`client_owner`) |
| `POST` | `/api/v1/billing/subscribe` | Ajukan paket langganan org | Client (`billing:manage`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:billing`) |
| `GET` | `/api/v1/billing/invoices` | Daftar invoice org klien | Client (`billing:manage`) | Read | `k6-prod-read`, `bruno-e2e` | ✅ k6 (`client_owner`) |
| `GET` | `/api/v1/billing/invoices/:id` | Detail invoice org klien | Client (`billing:manage`) | Read | `bruno-e2e`, `security-rbac` (`404` org lain) | ✅ k6 (`k6:e2e:billing`) |
| `POST` | `/api/v1/billing/invoices/:id/payments` | Unggah bukti transfer manual | Client (`billing:manage`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:billing`) |
| `POST` | `/api/v1/billing/invoices/:id/xendit` | Buat link/checkout pembayaran Xendit | Client (`billing:manage`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:billing`) |
| `GET` | `/api/v1/staff/billing/plans` | Daftar katalog paket sisi staf | Staff (`staffMW`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:billing`) + Bruno (`billing/02`) |
| `PATCH` | `/api/v1/staff/billing/plans` | Update katalog paket (payload ID di body) | Staff (`staffMW`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:billing`) |
| `PATCH` | `/api/v1/staff/billing/plans/:id` | Update paket spesifik | Staff (`staffMW`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:billing`) |
| `PUT` | `/api/v1/staff/orgs/:id/subscription` | Assign/ubah langganan org | Staff (`staffMW`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:billing`) + Bruno (`billing/04`) |
| `GET` | `/api/v1/staff/billing/clients` | Overview langganan seluruh klien | Staff (`staffMW`) | Read | `k6-prod-read`, `bruno-e2e` | ✅ k6 |
| `GET` | `/api/v1/staff/billing/analytics` | Analitik pendapatan & billing | Staff (`billing:manage`) | Read | `bruno-e2e`, `security-rbac` (`staff_engineer` -> `403`) | ✅ k6 (`k6:e2e:billing`) |
| `POST` | `/api/v1/staff/orgs/:id/subscription/approve` | Setujui pengajuan langganan org | Staff (`staffMW`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:billing`) |
| `POST` | `/api/v1/staff/orgs/:id/subscription/reject` | Tolak pengajuan langganan org | Staff (`staffMW`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:billing`) |
| `GET` | `/api/v1/staff/orgs/:id/invoices` | Daftar invoice milik org tertentu | Staff (`staffMW`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:billing`) + Bruno (`billing/07`) |
| `POST` | `/api/v1/staff/orgs/:id/invoices` | Terbitkan invoice baru untuk org | Staff (`staffMW`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:billing`) + Bruno (`billing/05`) |
| `PATCH` | `/api/v1/staff/invoices/:id` | Edit draft invoice | Staff (`staffMW`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:billing`) |
| `POST` | `/api/v1/staff/invoices/:id/send` | Kirim invoice ke klien | Staff (`staffMW`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:billing`) + Bruno (`billing/06`) |
| `POST` | `/api/v1/staff/invoices/:id/void` | Batalkan (void) invoice | Staff (`staffMW`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:billing`) |
| `GET` | `/api/v1/staff/payments` | Antrean verifikasi pembayaran | Staff (`staffMW`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:billing`) + Bruno (`billing/08`) |
| `POST` | `/api/v1/staff/payments/:id/confirm` | Konfirmasi pembayaran (lunaskan invoice) | Staff (`staffMW`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:billing`) |
| `POST` | `/api/v1/staff/payments/:id/reject` | Tolak pembayaran beserta alasan | Staff (`staffMW`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:billing`) + Bruno (`billing/09`) |

### 2.9 Modul Maintenance & VPS (`apps/api/internal/modules/maintenance/routes.go`)

| Method | Path | Action / Fungsi | Role / Permission | Tipe | Strategi Test | Status Saat Ini |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/maintenance/tiers` | Referensi tier maintenance & VPS publik | Public | Read | `k6-prod-read`, `bruno-e2e` | ✅ k6 |
| `GET` | `/api/v1/maintenance/summary` | Ringkasan app & deploy klien | Client (`maintenance:read`) | Read | `k6-prod-read`, `bruno-e2e` | ✅ k6 |
| `GET` | `/api/v1/maintenance/apps` | Daftar aplikasi terkelola milik org | Client (`maintenance:read`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `GET` | `/api/v1/maintenance/apps/:id` | Detail aplikasi milik org | Client (`maintenance:read`) | Read | `bruno-e2e`, `security-rbac` (`404` org lain) | ✅ k6 (`k6:e2e:maintenance`) + Bruno (`maintenance/18` IDOR) |
| `GET` | `/api/v1/maintenance/apps/:id/updates` | Log pembaruan keamanan/maintenance app | Client (`maintenance:read`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `GET` | `/api/v1/maintenance/apps/:id/tickets` | Daftar tiket support aplikasi | Client (`maintenance:read`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `POST` | `/api/v1/maintenance/apps/:id/tickets` | Buat tiket support baru pada aplikasi | Client (`maintenance:request`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `GET` | `/api/v1/maintenance/deploy-requests` | Daftar pengajuan deploy VPS klien | Client (`maintenance:read`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `POST` | `/api/v1/maintenance/deploy-requests` | Ajukan request deploy baru | Client (`maintenance:request`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) + Bruno (`maintenance/05`) |
| `POST` | `/api/v1/maintenance/deploy-requests/:id/approve` | Setujui penawaran harga deploy | Client (`maintenance:request`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) + Bruno (`maintenance/09`) |
| `POST` | `/api/v1/maintenance/deploy-requests/:id/cancel` | Batalkan pengajuan deploy | Client (`maintenance:request`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `GET` | `/api/v1/staff/maintenance/summary` | Ringkasan seluruh app/server/tiket | Staff (`maintenance:manage`) | Read | `k6-prod-read`, `bruno-e2e` | ✅ k6 |
| `GET` | `/api/v1/staff/maintenance/apps` | Daftar seluruh aplikasi klien | Staff (`maintenance:manage`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `GET` | `/api/v1/staff/maintenance/apps/:id` | Detail aplikasi sisi staf | Staff (`maintenance:manage`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `GET` | `/api/v1/staff/maintenance/apps/:id/updates` | Log update aplikasi sisi staf | Staff (`maintenance:manage`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `POST` | `/api/v1/staff/maintenance/apps` | Daftarkan aplikasi terkelola baru | Staff (`maintenance:manage`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) + Bruno (`maintenance/14`) |
| `PATCH` | `/api/v1/staff/maintenance/apps/:id` | Update metadata/status aplikasi | Staff (`maintenance:manage`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `POST` | `/api/v1/staff/maintenance/apps/:id/updates` | Catat security/maintenance update | Staff (`maintenance:manage`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) + Bruno (`maintenance/15`) |
| `GET` | `/api/v1/staff/maintenance/tickets` | Antrean tiket support klien | Staff (`maintenance:manage`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `POST` | `/api/v1/staff/maintenance/tickets/:id/resolve` | Selesaikan tiket support | Staff (`maintenance:manage`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `GET` | `/api/v1/staff/maintenance/deploy-requests` | Antrean deploy request | Staff (`maintenance:manage`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `PATCH` | `/api/v1/staff/maintenance/deploy-requests/:id/readiness` | Lengkapi checklist kesiapan deploy | Staff (`maintenance:manage`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) + Bruno (`maintenance/12`) |
| `POST` | `/api/v1/staff/maintenance/deploy-requests/:id/quote` | Kirim penawaran biaya deploy | Staff (`maintenance:manage`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) + Bruno (`maintenance/07`) |
| `POST` | `/api/v1/staff/maintenance/deploy-requests/:id/reject` | Tolak deploy request | Staff (`maintenance:manage`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `POST` | `/api/v1/staff/maintenance/deploy-requests/:id/activate` | Aktivasi deploy ke VPS (wajib ready & invoice lunas) | Staff (`maintenance:manage`) | Write | `bruno-e2e` (guard `unready`/`unpaid`) | ✅ k6 (`k6:e2e:maintenance`) + Bruno (`maintenance/11,13`) |
| `GET` | `/api/v1/staff/maintenance/servers` | Daftar server VPS | Staff (`maintenance:manage`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `POST` | `/api/v1/staff/maintenance/servers` | Tambah server VPS baru | Staff (`maintenance:manage`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) + Bruno (`maintenance/03`) |
| `PATCH` | `/api/v1/staff/maintenance/servers/:id` | Update kapasitas/metadata VPS | Staff (`maintenance:manage`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `DELETE` | `/api/v1/staff/maintenance/servers/:id` | Hapus VPS (ditolak jika masih terpakai app aktif) | Staff (`maintenance:manage`) | Write | `bruno-e2e` (`in-use` guard) | ✅ k6 (`k6:e2e:maintenance`) + Bruno (`maintenance/16`) |

### 2.10 Modul Workspace Live Chat (`apps/api/internal/modules/workspace/routes.go`)

| Method | Path | Action / Fungsi | Role / Permission | Tipe | Strategi Test | Status Saat Ini |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/workspace/threads` | Daftar thread chat organisasi klien | Client (`authMW`, `orgMW`) | Read | `k6-prod-read`, `bruno-e2e` | ✅ k6 |
| `GET` | `/api/v1/workspace/messages` | Riwayat pesan pada thread klien | Client (`authMW`, `orgMW`) | Read | `bruno-e2e`, `k6-prod-read` | ✅ k6 (`k6:full` + `k6:e2e:maintenance`) |
| `POST` | `/api/v1/workspace/messages` | Kirim pesan chat klien (broadcast ke Hub SSE) | Client (`authMW`, `orgMW`) | Write | `bruno-e2e`, `staging-write` | ✅ k6 (`k6:e2e:maintenance`) |
| `GET` | `/api/v1/workspace/stream` | Stream SSE chat realtime klien | Client (`authMW`, `orgMW`) | SSE | `k6-sse` (cek leak goroutine & broadcast) | ✅ k6 (`k6:sse` + `k6:full`) |
| `GET` | `/api/v1/staff/workspace/orgs` | Daftar org di konsol chat staf | Staff (`backlog:read`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `GET` | `/api/v1/staff/workspace/threads` | Daftar thread chat sisi staf | Staff (`backlog:read`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `GET` | `/api/v1/staff/workspace/messages` | Baca riwayat pesan klien oleh staf | Staff (`backlog:read`) | Read | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `POST` | `/api/v1/staff/workspace/messages` | Kirim balasan chat dari staf | Staff (`backlog:read`) | Write | `bruno-e2e` | ✅ k6 (`k6:e2e:maintenance`) |
| `GET` | `/api/v1/staff/workspace/stream` | Stream SSE chat sisi staf | Staff (`backlog:read`) | SSE | `k6-sse` | ✅ k6 (`k6:sse` + `k6:full`) |

---

## 3. Mapping Lengkap Halaman Frontend Web (`apps/web/src/app`)

Total **30 rute halaman** di Next.js App Router:

### A. Halaman Publik (Target `tools/k6/tests/web-ssr.js` + A11y/LCP)
1. `/` — Landing Page (`k6` ✅, cek LCP/CLS & hero animation)
2. `/pricing` — Katalog Paket & Simulasi Harga (`k6` ✅)
3. `/login` — Masuk Portal (`k6` ✅, form validation + redirect return URL)
4. `/signup` — Pendaftaran Klien Baru (`k6` ✅)
5. `/forgot-password` — Permintaan Reset Password (`k6:web` + `k6:full` ✅)
6. `/auth/invite` — Terima Undangan Akun (`k6:web` + `k6:full` ✅)
7. `/auth/reset-password` — Set Password Baru (`k6:web` + `k6:full` ✅)
8. `/terms` — Syarat & Ketentuan (`k6` ✅)
9. `/privacy` — Kebijakan Privasi (`k6` ✅)

### B. Portal Klien (Target `k6:web` / `k6:full` SSR Check ✅ + E2E Browser + 375/768/1280px)
10. `/dashboard` — Ringkasan Kapasitas, Aktivitas & Quick Actions
11. `/requests` — Antrean Backlog, Reorder, Roadmap, Change Requests & Komentar
12. `/requests/new` — Form Pengajuan Request Baru
13. `/consultations/new` — Wizard Konsultasi Tertulis Baru
14. `/consultations/[id]` — Detail, Klarifikasi, & Approval Brief Konsultasi
15. `/billing` — Status Langganan, Daftar Invoice & Unggah Bukti Bayar
16. `/checkout` — Checkout Paket / Xendit
17. `/apps` — Daftar Aplikasi Terkelola & Pengajuan Deploy
18. `/apps/[id]` — Detail Aplikasi, Security Update Logs & Tiket Support
19. `/workspace` — Live Chat & Realtime Thread (`SSE`)
20. `/assets` — File & Asset Manager Organisasi
21. `/team` — Manajemen Anggota & Undangan Tim
22. `/account` — Profil Akun, Ganti Password & Preferensi Notifikasi
23. `/notifications` — Inbox Notifikasi
24. `/feedback` — Kirim & Lihat Riwayat Feedback

### C. Portal Staf / Admin (Target `k6:web` / `k6:full` SSR Check ✅ + E2E Browser + RBAC Guard)
25. `/clients` — Manajemen Daftar Organisasi Klien & Langganan
26. `/clients/[id]` — Detail Org Klien, Slot Limit, Invoice & Request
27. `/schedule` — Scheduler / Gantt Board & Antrean Kerja Engineer
28. `/admin/developers` — Manajemen Akun Staf Internal (`staff_admin` only)
29. `/admin/activity-logs` — Audit & Activity Logs + Ekspor CSV (`staff_admin` only)
30. `/admin/feedback` — Tinjauan Feedback Masuk (`staff_admin` only)

---

## 4. 7 Alur E2E & Stress Kritis (Uji Menyeluruh)

1. **Auth, Session & Rate Limiter:** `register` -> `login` -> `me` -> `logout` -> token lama `401`; 5x salah password memicu `429` lockout 15 menit; semua mutasi tanpa `X-Requested-With: app` wajib `400`.
2. **Multi-Tenant IDOR & RBAC Matrix:** Klien Org A mencoba `GET`/`PATCH`/`POST`/`DELETE` ID milik Org B pada `/requests/:id`, `/consultations/:id`, `/billing/invoices/:id`, `/maintenance/apps/:id`, `/assets/:id/content` -> wajib **`404`**. `client_member` akses `/billing/*`, `/team/invites`, `PATCH /orgs/current` -> **`403`**. `staff_engineer` akses `/staff/team`, `/staff/orgs` (POST), `/staff/billing/analytics` -> **`403`**.
3. **Backlog & Consultation Lifecycle:** Draft consultation -> submit -> staff clarify -> client clarify -> staff schedule & brief -> client approve -> request masuk backlog -> reorder -> staff confirm estimate & schedule -> active slot check -> change request -> transition done -> client review.
4. **Billing & Payment Lifecycle:** Staff create/assign subscription -> create invoice -> send invoice -> client create Xendit payment / upload manual proof -> staff confirm payment (atau webhook Xendit valid/invalid token) -> status invoice & subscription berubah.
5. **Maintenance & VPS Deploy Lifecycle:** Staff create VPS -> client create deploy request -> staff quote -> client approve -> guard activate ditolak jika belum ready/unpaid -> staff complete readiness + invoice lunas -> activate -> create app -> log security update -> client ticket -> staff resolve -> guard delete VPS ditolak saat masih dipakai app aktif.
6. **Realtime SSE Concurrency (`k6-sse`):** Buka ratusan koneksi simultan ke `/api/v1/events/stream`, `/api/v1/staff/events/stream`, `/api/v1/workspace/stream`, dan `/api/v1/staff/workspace/stream`; kirim pesan via `POST /workspace/messages`; verifikasi tidak ada panic, memory leak, atau connection drop di Caddy/Nginx.
7. **Asset Upload & Streaming:** Upload multi-part file pada `/assets` & `/staff/assets` -> verifikasi stream `/assets/:id/content` -> cek isolasi `404` lintas org -> `DELETE /staff/assets/:id`.

---

## 5. Status Cakupan Suite k6 & Catatan Production

* **Cakupan k6 Menyeluruh (100% Route & Action):**
  * `tools/k6/tests/e2e-core.js` (`pnpm k6:e2e:core`): Seluruh endpoint Health, Auth, Orgs, Team, Staff Orgs, Staff Team, Activity Logs + CSV Export, Feedback, Notifications, dan Assets.
  * `tools/k6/tests/e2e-backlog.js` (`pnpm k6:e2e:backlog`): Seluruh endpoint Client Requests, Roadmap, Change Requests, Consultations, dan Staff Backlog.
  * `tools/k6/tests/e2e-billing.js` (`pnpm k6:e2e:billing`): Seluruh endpoint Plans, Xendit Webhook guard, Subscribe, Invoices, Payment Proof, Xendit Link, dan Staff Confirm/Reject.
  * `tools/k6/tests/e2e-maintenance-workspace.js` (`pnpm k6:e2e:maintenance`): Seluruh endpoint VPS Servers, Deploy Requests, Apps, Updates, Support Tickets, dan Workspace Chat.
  * `tools/k6/tests/sse.js` (`pnpm k6:sse`): Pengujian koneksi simultan ke 4 endpoint SSE (`/events/stream`, `/staff/events/stream`, `/workspace/stream`, `/staff/workspace/stream`).
  * `tools/k6/tests/security-rbac.js` (`pnpm k6:security`): Verifikasi `401` unauth, `400` CSRF, `403` webhook & RBAC lintas 4 peran, dan `404` IDOR lintas organisasi.
  * `tools/k6/tests/web-ssr.js` (`pnpm k6:web`): Pengujian seluruh 9 rute publik + 21 rute portal Next.js SSR.
  * `tools/k6/tests/full-production.js` (`pnpm k6:full`): Orchestrator terpadu yang menggabungkan load test multi-role read-only, Web SSR, SSE concurrency, dan read-only security probe untuk pengujian production skala ribuan user (`ALLOW_PROD_LOAD=true`).
* **Catatan Eksekusi Production:**
  * Uji beban nyata ke `https://api.gilabs.id` dan `https://app.gilabs.id` dijalankan langsung oleh operator secara bertahap (`300` -> `1000` -> `2000+` VU) menggunakan `ALLOW_PROD_LOAD=true`.
  * Suite `e2e-*.js` memodifikasi state database dan diproteksi guard `ALLOW_PROD_MUTATION=true` untuk target non-localhost.
