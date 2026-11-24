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

---

## REQ-02: Perbaikan Kompilasi Uji Modul Billing (`billing_test.go`)
* **Status:** Diajukan (Parallel Prompt P4c Bug)
* **Modul:** `modules/billing`
* **Latar Belakang:**
  File `apps/api/internal/modules/billing/billing_test.go` yang dikerjakan paralel memuat error kompilasi: import `"fmt"` tidak terpakai dan pemanggilan `[]migrator.Module{mod}` di mana tipe seharusnya adalah `[]module.Module{mod}` atau `migrator.RunAll(sqlDB, []module.Module{mod})`.
* **Rekomendasi Perbaikan:**
  Ubah import `"gilabs.id/portal/api/internal/platform/module"` dan gunakan `[]module.Module{mod}` serta hapus import `"fmt"`.

---

## REQ-03: TypeScript TS6133 Parameter Tak Terpakai pada `request.service.ts`
* **Status:** Diperbaiki Sementara (Fixed for build)
* **Modul:** `features/requests` (P4a)
* **Latar Belakang:**
  Fungsi `getCapacity(scope?: ServiceScope)` di `apps/web/src/features/requests/services/request.service.ts` tidak membaca argumen `scope`, menyebabkan TypeScript compiler error TS6133 di bawah flag strict `noUnusedParameters`.
---

## REQ-04: Konflik Wildcard Gin Router pada `/staff/orgs/:id` vs `/staff/orgs/:orgId/...`
* **Status:** Diajukan (Parallel Prompt P4b Bug)
* **Modul:** `modules/delivery` (P4b) dan `modules/backlog` (P4a)
* **Latar Belakang:**
  Router Gin menggunakan Radix Tree yang menolak penggunaan nama wildcard berbeda pada kedalaman segment yang sama (`panic: ':orgId' conflicts with existing wildcard ':id'`). Package `core` telah mendaftarkan `/staff/orgs/:id`, sehingga modul `delivery` dan `backlog` wajib memakai parameter wildcard bernama `:id` (misal `/staff/orgs/:id/releases` dan `/staff/orgs/:id/requests`) bukan `:orgId`.
* **Rekomendasi Perbaikan:**
  Ubah rute staf di `delivery/routes.go` dan `backlog/routes.go` menjadi `/staff/orgs/:id/...` dan baca via `c.Param("id")`.
---

## REQ-05: TypeScript Compilation Errors pada Modul Billing Frontend (`features/billing`)
* **Status:** Diajukan (Parallel Prompt P4c Bug)
* **Modul:** `features/billing` (P4c)
* **Latar Belakang:**
  Terdapat dua kesalahan kompilasi TypeScript pada `features/billing`:
  1. `apps/web/src/features/billing/components/InvoiceList.tsx:187`: Props `variant="danger"` pada `<Button>` tidak valid (Button hanya menerima `destructive`, bukan `danger`).
  2. `apps/web/src/features/billing/hooks/useStaffBilling.ts:7`: Import `InvoiceFilterParams` dinyatakan namun tidak pernah digunakan, memicu error TS6196 (`noUnusedLocals`).
* **Rekomendasi Perbaikan:**
  Ubah `variant="destructive"` pada `InvoiceList.tsx:187` dan hapus import `InvoiceFilterParams` di `useStaffBilling.ts`.


