# Kontrak Perizinan & Peran (Permissions & Roles)

Dokumen ini mendefinisikan matriks peran (*roles*) dan daftar izin (*permissions*) yang berlaku di seluruh GiLabs Portal.

---

## 1. Daftar Peran (Roles)

Sistem membedakan dua tingkatan pengguna: **Staf Internal GiLabs** dan **Klien (Tenant)**.

### A. Peran Staf (`core_users.staff_role`)
1. **`staff_admin`**: Administrator internal GiLabs dengan hak penuh untuk mengelola organisasi klien, kuota slot aktif, katalog paket, suspensi tenant, dan membaca log audit global.
2. **`staff_engineer`**: Tim rekayasa GiLabs dengan hak untuk memproses request backlog klien, membuat catatan rilis, dan meninjau invoice/pembayaran.

### B. Peran Klien (`core_memberships.role`)
1. **`client_owner`**: Pemilik organisasi klien dengan wewenang mengelola profil usaha, mengundang atau menghapus anggota tim, mengubah peran anggota, melihat invoice, mengunggah bukti bayar, dan mengelola request.
2. **`client_member`**: Anggota tim organisasi klien dengan wewenang membuat dan memantau request backlog, memberikan komentar, serta membaca catatan rilis yang telah terbit.

---

## 2. Matriks Peran ke Izin (Permission Matrix)

| Izin (Permission) | Deskripsi | `staff_admin` | `staff_engineer` | `client_owner` | `client_member` |
| :--- | :--- | :---: | :---: | :---: | :---: |
| `org:read` | Membaca data profil organisasi sendiri | ✅ | ✅ | ✅ | ✅ |
| `org:update` | Mengubah nama/profil organisasi sendiri | ✅ | ❌ | ✅ | ❌ |
| `team:read` | Melihat daftar anggota tim organisasi | ✅ | ✅ | ✅ | ✅ |
| `team:invite` | Mengundang anggota tim baru | ✅ | ❌ | ✅ | ❌ |
| `team:manage` | Mengubah peran atau menghapus anggota tim | ✅ | ❌ | ✅ | ❌ |
| `staff:access` | Mengakses konsol dan endpoint staf | ✅ | ✅ | ❌ | ❌ |
| `staff:orgs:manage` | Membuat/mengubah status organisasi klien | ✅ | ❌ | ❌ | ❌ |
| `staff:audit:read` | Membaca log audit sistem | ✅ | ✅ | ❌ | ❌ |
| `backlog:create` | Membuat request backlog baru | ✅ | ✅ | ✅ | ✅ |
| `backlog:review` | Menerima rilis atau meminta revisi request | ✅ | ❌ | ✅ | ✅ |
| `billing:manage` | Mengunggah bukti bayar atau melihat invoice | ✅ | ❌ | ✅ | ❌ |

---

## 3. Penegakan Izin di Backend
- **Middleware:**
  - `RequireAuth()`: Memverifikasi sesi valid (memeriksa idle 7 hari dan batas absolut 30 hari).
  - `RequireStaff()`: Memverifikasi pengguna memiliki `staff_role != ""`.
  - `RequirePermission(perm)`: Memeriksa apakah pengguna memiliki izin spesifik.
- **Isolasi Tenant:** Setiap request klien dibatasi oleh `TenantScope(orgID)`. Akses terhadap entitas organisasi lain menghasilkan respons **HTTP 404** guna menjaga privasi keberadaan data.
