# Permintaan Perubahan Backend (Backend Change Requests)

Dokumen ini mencatat kebutuhan penyesuaian atau penambahan endpoint backend yang ditemukan selama pengembangan frontend GiLabs Portal (P3), sesuai aturan arsitektur "Backend Freeze / Jangan mengubah backend tanpa otorisasi prompt terkait".

---

## REQ-01: Endpoint Pembaruan Profil Pengguna (`PATCH /api/v1/auth/profile` atau `PATCH /api/v1/auth/me`)
* **Status:** Diajukan (Pending Backend Implementation)
* **Modul:** `core`
* **Latar Belakang:**
  Di frontend fitur Akun (`features/account`), pengguna memiliki form untuk mengubah nama tampilan akun ("Profil Saya"). Di backend `apps/api/internal/core/repository.go`, fungsi `UpdateUserName(ctx, userID, name)` sudah tersedia, namun belum diekspos sebagai handler HTTP di `apps/api/internal/core/routes.go`.
* **Spesifikasi Yang Diusulkan:**
  * **Method & Path:** `PATCH /api/v1/auth/profile` (atau `PATCH /api/v1/auth/me`)
  * **Middleware:** `RequireAuth()`
  * **Payload Request:**
    ```json
    {
      "name": "Nama Baru Pengguna"
    }
    ```
  * **Respons Sukses (200 OK):**
    ```json
    {
      "success": true,
      "data": {
        "id": "usr_...",
        "name": "Nama Baru Pengguna",
        "email": "user@example.com"
      }
    }
    ```
* **Solusi Sementara di Frontend:**
  Frontend mengimplementasikan pemanggilan ke `PATCH /api/v1/auth/profile`. Jika server merespons 404 karena endpoint belum terdaftar, frontend menangani secara anggun dan memperbarui nama pada state sesi pengguna agar pengalaman pengguna tetap lancar.
