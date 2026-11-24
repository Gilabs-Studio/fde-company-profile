# Konvensi Data (Data Conventions)

Dokumen ini mendefinisikan standar skema basis data PostgreSQL, tipe data, konvensi penamaan tabel, dan isolasi multi-tenant pada GiLabs Portal.

---

## 1. Penamaan Tabel & Prefiks
Setiap tabel diawali prefiks modul terkait untuk mencegah benturan skema:
* `core_`: Tabel fondasi inti (pengguna, org, membership, sesi, audit log, counters).
* `bl_`: Tabel modul backlog & request task.
* `dl_`: Tabel modul delivery & catatan rilis.
* `bill_`: Tabel modul billing, langganan, dan invoice.
* Maksimal ~8 tabel per modul untuk menjaga arsitektur tetap sederhana dan terfokus.

---

## 2. Kolom Standar & Tipe Data
1. **Primary Key:**
   * Kolom `id TEXT PRIMARY KEY` berisi UUIDv7 terurut waktu (`uuid.NewV7()`).
2. **Tenant ID:**
   * Setiap tabel yang datanya dimiliki klien WAJIB memiliki kolom `org_id TEXT NOT NULL` dengan indeks:
     `CREATE INDEX idx_<tabel>_org_id ON <tabel>(org_id);`
3. **Mata Uang:**
   * Tipe `BIGINT` Rupiah penuh. Dilarang menggunakan `FLOAT` atau `DOUBLE` untuk mencegah distorsi pembulatan finansial.
4. **Waktu:**
   * Waktu teknis: `TIMESTAMPTZ` disimpan dalam format UTC di database.
   * Tanggal bisnis: `DATE` dihitung berdasarkan zona waktu `Asia/Jakarta` (WIB).
5. **Soft Delete:**
   * Kolom `deleted_at` hanya digunakan untuk data master yang memerlukan arsip. Transaksi, invoice, dan log audit tidak pernah dihapus (menggunakan status `void` atau dibatalkan).

---

## 3. Migrasi Database (Goose)
* Menggunakan goose dengan file SQL murni (`.sql`) yang di-embed langsung ke dalam biner Go.
* Setiap modul memiliki tabel tracking versi mandiri: `goose_<modul>` (misal: `goose_core`, `goose_backlog`, `goose_delivery`, `goose_billing`, `goose_example`).
* AutoMigrate GORM dilarang.
* Migrasi yang sudah dirilis bersifat tidak boleh diubah (immutable), hanya boleh ditambah file migrasi baru berikutnya.
