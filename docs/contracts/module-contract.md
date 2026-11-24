# Kontrak Modul (Module Contract)

Dokumen ini mendefinisikan kontrak arsitektur dan aturan isolasi untuk modul bisnis di GiLabs Portal. Modul bisnis saat ini mencakup: `backlog` (P4a), `delivery` (P4b), dan `billing` (P4c), serta modul contoh `example` (P1).

---

## 1. Anatomi Modul Backend
Setiap modul di `apps/api/internal/modules/<id>/` wajib memiliki struktur berikut:

```text
apps/api/internal/modules/<id>/
├── module.go        # Mengimplementasikan interface module.Module
├── domain.go        # Definisi struct entitas & input/output DTO
├── repository.go    # Data access layer dengan isolasi TenantScope
├── service.go       # Logika bisnis modul
├── handler.go       # Handler HTTP Gin dengan response envelope httpx
├── routes.go        # Pendaftaran rute HTTP modul
├── permissions.go   # Daftar RBAC permissions yang didefinisikan modul
├── seed.go          # Data seed opsional modul
├── migrations/      # File SQL migrasi goose murni (di-embed ke biner)
│   └── 00001_*.sql
└── *_test.go        # Unit & integration tests modul
```

---

## 2. Interface Module (Go)
Setiap modul wajib mengimplementasikan interface `gilabs.id/portal/api/internal/platform/module.Module`:

```go
type Module interface {
    ID() string
    Migrations() (embed.FS, string)
    RegisterRoutes(rg *gin.RouterGroup, db *gorm.DB)
    Permissions() []Permission
    Seed(ctx context.Context, db *gorm.DB) error
}
```

Modul didaftarkan secara terpusat hanya di satu tempat: `apps/api/internal/modules/registry.go`.

---

## 3. Aturan Isolasi & Arah Impor
1. **Arah Impor Backend:**
   * Modul boleh mengimpor `core` dan `platform`.
   * `core` dilarang mengimpor `modules`.
   * Modul dilarang mengimpor modul lain.
   * Tidak boleh ada Foreign Key (FK) database antar modul atau JOIN database lintas modul.
   * Referensi ke data modul lain disimpan sebagai `TEXT` biasa beserta snapshot nama saat relasi dibuat.
2. **Isolasi Multi-Tenant:**
   * Semua query repository yang mengakses tabel milik klien wajib dibungkus dengan `db.TenantScope(orgID)`.
   * Akses terhadap record milik org lain menghasilkan respons 404 (Not Found), bukan 403, agar keberadaan data tidak bocor ke tenant lain.
3. **Penghapusan Modul Bersih:**
   * Menghapus modul = menghapus folder backend `apps/api/internal/modules/<id>`, menghapus folder frontend `apps/web/src/features/<id>`, dan menghapus 1 baris registrasi di backend `registry.go` serta rute frontend.
   * Seluruh tes dan build sisa modul harus tetap lulus 100%, dibuktikan dengan `node scripts/verify-module-removal.mjs <id>`.
