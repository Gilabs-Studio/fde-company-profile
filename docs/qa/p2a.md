# Rencana Uji & Laporan QA: P2a Core API

Dokumen ini memuat rencana uji menyeluruh sebelum penulisan kode untuk modul **P2a: Core API**, serta mencatat hasil verifikasi akhir sesuai aturan loop engineering 2.9 dan standar pelaporan 2.10.

---

## 1. Rencana Pengujian (Test Plan)

### Tabel Kasus Uji Minimum & Tambahan

| ID Kasus | Kategori | Deskripsi Kasus | Ekspektasi Hasil | Status |
| :--- | :--- | :--- | :--- | :---: |
| **TC-SEC-01** | Keamanan | Penyimpanan token sesi ke database | Token acak 32-byte hanya disimpan sebagai hash SHA-256; token mentah tidak pernah muncul di DB atau log | ✅ LULUS |
| **TC-SEC-02** | Keamanan | Hashing kata sandi argon2id | Sandi di-hash menggunakan argon2id dengan salt unik; verifikasi sandi akurat | ✅ LULUS |
| **TC-SEC-03** | Keamanan | Kebijakan sandi minimal 10 karakter | Pendaftaran atau penggantian sandi < 10 karakter ditolak dengan `VALIDATION_FAILED` | ✅ LULUS |
| **TC-SEC-04** | Keamanan | Isolasi tenant (Cross-tenant) | Pengguna org A mengakses data org B menghasilkan HTTP 404 `NOT_FOUND` (bukan 403) | ✅ LULUS |
| **TC-SEC-05** | Hak Akses | Pembatasan hak akses (RBAC) | Peran `client_member` mencoba mengundang anggota tim ditolak dengan HTTP 403 `FORBIDDEN` | ✅ LULUS |
| **TC-SEC-06** | Keamanan | Pesan generik login & lupa sandi | Upaya login atau reset email tidak terdaftar tidak membocorkan status akun | ✅ LULUS |
| **TC-SEC-07** | Keamanan | Rate limit percobaan login | Pemblokiran setelah 5x gagal berturut-turut dengan kode `RATE_LIMITED` (HTTP 429) | ✅ LULUS |
| **TC-SEC-08** | Keamanan | Org berstatus `suspended` | Pengguna dari org yang ditangguhkan ditolak dengan kode `AUTH_ORG_SUSPENDED` (HTTP 403) | ✅ LULUS |
| **TC-SEC-09** | Integritas | Proteksi client owner terakhir | Penurunan peran atau penghapusan owner terakhir pada suatu org ditolak | ✅ LULUS |
| **TC-SEC-10** | Keamanan | Reset sandi mencabut seluruh sesi | Menggunakan token reset sandi menghapus seluruh sesi aktif user | ✅ LULUS |
| **TC-SEC-11** | Konkurensi | Penomoran atomik multi-goroutine | 50 goroutine memanggil `core.Numbering.Next` secara konkuren menghasilkan angka urut unik tanpa duplikat | ✅ LULUS |
| **TC-CLI-01** | CLI | Idempoten create-staff via stdin | Perintah `server create-staff` membaca sandi dari stdin, idempoten saat dijalankan berulang | ✅ LULUS |
| **TC-MOD-01** | Layanan | Orgs helper untuk modul | `GetActiveSlotLimit`, `SetActiveSlotLimit`, dan `LockOrgForUpdate` berfungsi sesuai kontrak | ✅ LULUS |
| **TC-NOT-01** | Notifikasi | Mailer & Notifier | `LogMailer` mencetak tautan; `Notifier.Send` gagal tidak membatalkan transaksi | ✅ LULUS |
| **TC-BND-01** | Arsitektur | Batas impor arsitektur | `core` tidak mengimpor modul manapun di `internal/modules` | ✅ LULUS |

---

## 2. Panduan Performa Diterapkan
- Sesuai spesifikasi `modern-web-guidance`, modul P2a adalah modul **Backend Go API** (Database SQL, ORM, HTTP endpoints), sehingga panduan CSS/client-side JS difokuskan pada jalur frontend **P2b**.
- Kinerja query backend dioptimalkan dengan indeks eksplisit pada kolom filter (`org_id`, `token_hash`, `email`, `user_id`, `created_at`) dan pemakaian connection pool terkonfigurasi.
- Operasi penomoran atomik `core_counters` memanfaatkan `INSERT ... ON CONFLICT DO UPDATE ... RETURNING current_val` untuk menjamin keamanan multi-goroutine dengan throughput tinggi tanpa lock manual tabel.

---

## 3. Hasil Eksekusi Uji & Bukti Nyata

### A. Pengujian Unit & Integrasi Backend (`go test -v -race ./...`)
```bash
=== RUN   TestArgon2idPasswordHashing
--- PASS: TestArgon2idPasswordHashing (0.28s)
=== RUN   TestRateLimiter
--- PASS: TestRateLimiter (0.00s)
=== RUN   TestSessionTokenHashStoredInDB
--- PASS: TestSessionTokenHashStoredInDB (0.21s)
=== RUN   TestCoreTenantIsolation
--- PASS: TestCoreTenantIsolation (0.14s)
=== RUN   TestLastOwnerProtection
--- PASS: TestLastOwnerProtection (0.16s)
=== RUN   TestPasswordResetRevokesSessions
--- PASS: TestPasswordResetRevokesSessions (0.37s)
=== RUN   TestAtomicNumberingParallel50Goroutines
--- PASS: TestAtomicNumberingParallel50Goroutines (0.24s)
=== RUN   TestOrgsServiceForModules
--- PASS: TestOrgsServiceForModules (0.04s)
=== RUN   TestCreateStaffCLIIdempotent
--- PASS: TestCreateStaffCLIIdempotent (0.23s)
=== RUN   TestOrgSuspendedRejectsAuth
--- PASS: TestOrgSuspendedRejectsAuth (0.30s)
=== RUN   TestPasswordTooShortRejected
--- PASS: TestPasswordTooShortRejected (0.03s)
=== RUN   TestArchitectureImportBoundaries
--- PASS: TestArchitectureImportBoundaries (0.00s)
=== RUN   TestArchitectureImportBoundaries_IntentionalViolations
--- PASS: TestArchitectureImportBoundaries_IntentionalViolations (0.00s)
PASS
ok  	gilabs.id/portal/api/internal	(cached)
ok  	gilabs.id/portal/api/internal/core	3.202s
ok  	gilabs.id/portal/api/internal/modules/example	1.168s
ok  	gilabs.id/portal/api/internal/platform/config	1.050s
ok  	gilabs.id/portal/api/internal/platform/db	1.116s
ok  	gilabs.id/portal/api/internal/platform/httpx	1.115s
ok  	gilabs.id/portal/api/internal/platform/migrator	1.180s
```

### B. Pengujian Koleksi Bruno CLI (`pnpm qa:api`)
Pipeline otomatis memigrasikan skema core dan modul, melakukan seeding akun staf QA lewat CLI, menyalakan server di background port 8085, dan menjalankan 15 request Bruno secara rekursif:
```bash
core/01_auth_me_unauthorized (401 Unauthorized) - 14 ms [PASS]
core/02_staff_orgs_unauthorized (401 Unauthorized) - 3 ms [PASS]
core/03_team_members_unauthorized (401 Unauthorized) - 3 ms [PASS]
core/04_auth_login_validation (400 Bad Request) - 3 ms [PASS]
core/05_auth_login_invalid (401 Unauthorized) - 67 ms [PASS]
core/06_auth_login_success (200 OK) - 66 ms [PASS]
core/07_auth_me_success (200 OK) - 3 ms [PASS]
core/08_staff_orgs_authenticated (200 OK) - 10 ms [PASS]
core/09_auth_password_forgot (200 OK) - 3 ms [PASS]
core/10_auth_invite_not_found (404 Not Found) - 4 ms [PASS]
core/11_auth_logout (200 OK) - 5 ms [PASS]
example/create_item (201 Created) - 4 ms [PASS]
example/list_items (200 OK) - 3 ms [PASS]
health (200 OK) - 2 ms [PASS]
ready (200 OK) - 2 ms [PASS]

Requests: 15 Passed (15 Total)
Assertions: 48 Passed (48 Total)
Status: ✓ PASS
```

### C. Pengujian CLI `server create-staff`
```bash
$ echo "StaffSecret2026" | go run cmd/server/main.go create-staff --email="newstaff@gilabs.id" --name="New Staff Member"
Enter staff password (min 10 characters): 
Staff user successfully created/updated: New Staff Member (newstaff@gilabs.id, role: staff_admin)

$ echo "StaffSecret2026Updated" | go run cmd/server/main.go create-staff --email="newstaff@gilabs.id" --name="New Staff Member Updated" --role="staff_engineer"
Enter staff password (min 10 characters): 
Staff user successfully created/updated: New Staff Member Updated (newstaff@gilabs.id, role: staff_engineer)
```

---

## 4. Keputusan & Asumsi Desain
- **Hash Sesi SHA-256:** Sesi berumur 30 hari absolut dan batas idle 7 hari. Token 32-byte acak dibuat saat login, dan hanya nilai hash SHA-256 yang disimpan di database `core_sessions`.
- **Isolasi Tenant 404:** Akses data anggota/undangan milik organisasi lain dibatasi oleh scope `TenantScope(orgID)` dan mengembalikan HTTP 404 `NOT_FOUND` untuk mencegah kebocoran informasi.
- **Proteksi Pemilik Terakhir:** Organisasi wajib memiliki minimal 1 `client_owner`. Upaya penurunan peran atau penghapusan owner terakhir ditolak dengan HTTP 409 `CONFLICT`.
- **Pengiriman Email Non-blocking:** `Notifier.Send` mendispatch email di background goroutine sehingga kegagalan mailer tidak menggagalkan mutasi data pemanggil.
