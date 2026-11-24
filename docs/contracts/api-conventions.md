# Konvensi API (API Conventions)

Dokumen ini mendefinisikan standar endpoint HTTP, format respons, kode error, header keamanan, dan protokol sesi pada GiLabs Portal.

---

## 1. Awalan Rute & Versi
* Seluruh endpoint API diawali dengan `/api/v1`.
* SPA frontend dan API backend disajikan dari origin yang sama (`app.gilabs.id`). API di-proxy melalui `/api/v1` sehingga tidak memerlukan konfigurasi CORS browser.

---

## 2. Format Envelope Respons JSON
Seluruh respons JSON dari server dibungkus dalam format envelope konsisten:

### A. Respons Sukses
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "page": 1,
    "per_page": 20,
    "total": 142
  }
}
```

### B. Respons Error
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_FAILED",
    "message_id": "Nama item wajib diisi.",
    "message_en": "Item name is required.",
    "fields": {
      "name": "wajib diisi"
    }
  }
}
```

---

## 3. Katalog Kode Error
Kode error berupa string konstan berformat `UPPER_SNAKE_CASE`:
* `INTERNAL_ERROR` (500)
* `BAD_REQUEST` (400)
* `VALIDATION_FAILED` (400)
* `UNAUTHORIZED` (401)
* `FORBIDDEN` (403)
* `NOT_FOUND` (404)
* `CONFLICT` (409)
* `RATE_LIMITED` (429)
* `AUTH_INVALID_CREDENTIALS` (401)
* `AUTH_ORG_SUSPENDED` (403)
* `BACKLOG_SLOT_FULL` (400)

---

## 4. Header & Keamanan
1. **Header Mutasi:**
   * Setiap request mutasi (`POST`, `PUT`, `PATCH`, `DELETE`) dengan sesi cookie wajib menyertakan header:
     `X-Requested-With: app`
2. **Sesi:**
   * Login menggunakan cookie `HttpOnly; Secure; SameSite=Lax`.
   * Database hanya menyimpan hash dari token sesi 32-byte acak (bukan token mentah).
   * Header `Authorization: Bearer <token>` didukung untuk pengujian otomatis CLI (Bruno).
3. **Header Keamanan Standar:**
   * `X-Content-Type-Options: nosniff`
   * `X-Frame-Options: DENY`
   * `Referrer-Policy: strict-origin-when-cross-origin`
   * `Content-Security-Policy: default-src 'self'; frame-ancestors 'none'`
