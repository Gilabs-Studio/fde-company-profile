# QA Test Plan: In-App Notifications Inbox (`notifications-inbox`)

## 1. Scope & Tujuan
Implementasi menu dan halaman **Notifikasi** (`/notifications`) untuk portal **Engineer/Staff** maupun **Client**, mencakup:
- Penyimpanan notifikasi persisten di tabel `core_notifications` dengan mekanisme **grouping/upsert** untuk pesan chat (mencegah spam notifikasi saat klien/engineer mengirim banyak pesan beruntun).
- Redirect langsung ke konteks terkait (`target_url`, mis. `/workspace?request=<id>&org=<org_id>` untuk staff, `/workspace?request=<id>` untuk client, `/releases/<id>`, `/billing`, `/assets`, `/admin/feedback`).
- Sinkronisasi badge unread pada menu **Notifikasi** di sidebar desktop & header mobile, serta indikator unread chat per project di sidebar.
- Pembaruan real-time melalui SSE (`notification.created` dan `workspace.message`) serta auto-mark-read saat pengguna membuka channel chat yang bersangkutan.

## 2. Modern Web Guidance Review
- **`content-first-noise-reduction`**: Menggunakan halaman Inbox `/notifications` terdedikasi sebagai pusat triage multi-klien/multi-project tanpa popup/banner yang memblokir alur kerja.
- **`persistent-toast-notifications`**: Informasi notifikasi tersimpan permanen di Inbox dan perubahan status dibaca diumumkan secara aksesibel melalui live region (`role="status"`, `aria-live="polite"`).

## 3. Rencana Pengujian

### A. Backend (`apps/api`)
1. **Migrasi & Skema (`00006_create_core_notifications.sql`)**:
   - Verifikasi tabel `core_notifications` dan indeks terbentuk via `core.Migrate`.
2. **Grouping / Upsert Chat (`notifications_test.go`)**:
   - 3 pesan chat berturut-turut untuk `(recipient_user_id, group_key)` yang sama menghasilkan 1 baris unread dengan `unread_count = 3` dan `body_preview` terbaru.
   - Setelah ditandai dibaca (`read_at != nil`), pesan ke-4 membuat baris baru dengan `unread_count = 1`.
3. **Summary & Per-Group Count**:
   - `GET /api/v1/notifications/summary` mengembalikan `unread_count`, `unread_messages_count`, `by_category`, dan `unread_by_group` yang akurat.
4. **Isolasi Pengguna (Keamanan)**:
   - User B mencoba `POST /api/v1/notifications/:id/read` milik User A harus mengembalikan `404 Not Found` (bukan `403` atau `200`).
5. **Mark Read Operations**:
   - `POST /api/v1/notifications/read-group` menandai read seluruh notifikasi pada `group_key` tertentu.
   - `POST /api/v1/notifications/read-all` mendukung filter opsional `category` dan `org_id`.
6. **Integrasi Emitter Modul**:
   - `EmitNotificationToOrgMembers` & `EmitNotificationToStaff` mengecualikan `excludeUserID`, mengisi `org_name_snapshot`, dan mem-publish event SSE `notification.created`.
   - Seluruh suite test modul (`workspace`, `backlog`, `delivery`, `billing`, `core`) tetap lulus.

### B. Frontend (`apps/web`)
1. **Unit & Component Tests (`NotificationsInboxView.test.tsx`)**:
   - Keadaan **Loading** (menampilkan skeleton).
   - Keadaan **Empty** (menampilkan empty state + CTA kontekstual).
   - Keadaan **Error** (menampilkan pesan error Bahasa Indonesia + tombol Coba Lagi).
   - Keadaan **Sukses** (menampilkan badge `N pesan baru` pada chat terkelompok, label klien, filter klien khusus staff, klik item memicu `onOpenNotification`, dan tombol "Tandai dibaca" / "Tandai semua dibaca").
2. **Arsitektur & Desain Semantik**:
   - `pnpm check:boundaries` lulus tanpa pelanggaran `CROSS_FEATURE_IMPORT` atau `COMPONENT_CALLS_SERVICE_OR_HOOK`.
   - `pnpm check:semantic-css` lulus tanpa kelas warna mentah/arbitrary/inline style.
   - `pnpm verify:module-removal workspace` lulus tanpa ketergantungan lintas modul.
3. **Build Produksi**:
   - `pnpm build` (Next.js production build & Go binary build) lulus tanpa error TypeScript maupun kompilasi.

---

## 4. Hasil Verifikasi Akhir
- **`cd apps/api && go test -count=1 -p 1 ./...`**: **LULUS** (seluruh paket termasuk `internal/core`, `internal/modules/backlog`, `internal/modules/billing`, `internal/modules/delivery`, `internal/modules/workspace`).
- **`pnpm --filter web test:run`**: **LULUS** (`20 passed`, `88/88` tests, termasuk 4 test baru di `NotificationsInboxView.test.tsx`).
- **`pnpm check:semantic-css`**: **LULUS**.
- **`pnpm check:boundaries`**: **LULUS**.
- **`pnpm verify:module-removal workspace`**: **LULUS** (modul `workspace` dapat dihapus bersih tanpa merusak build/tes).
- **`pnpm build`**: **LULUS** (Next.js 16.4.6 menghasilkan rute `/notifications`, plus Go binary `apps/api/bin/server`).

