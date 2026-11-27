# Laporan QA: Fitur Default Konsultasi Tim Developer, Copywriting Sederhana, & Tambah Fitur untuk Engineer

## 1. Ringkasan Implementasi
1. **Fitur Default Konsultasi & Copywriting Sederhana di `/requests/new` ([CreateRequestPageView.tsx](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/web/src/features/requests/components/CreateRequestPageView.tsx))**:
   - Daftar fitur awal secara default sudah terisi satu item **Diskusi Fitur Bareng Tim Developer** (`kind: "question"`, deskripsi: *"Tim kami bantu rancang fitur yang paling pas dengan kebutuhan usaha Anda."*).
   - Klien dapat langsung mengirim project tanpa bingung memecah fitur, menambah fitur baru, mengatur urutan prioritas, atau menghapus item bawaan (tersedia tombol cepat **Pakai Diskusi Bareng Tim** saat daftar kosong).
   - Copywriting seluruh halaman dan modal diringkas ke bahasa Indonesia awam yang *to the point* tanpa istilah teknis (*Daftar Fitur*, *Contoh Gambar*, *Gaya Tampilan*, *3 Warna Utama* dengan label *Dasar / Kartu / Tombol*, *Contoh Tampilan*, tanpa teks *Markdown* maupun *FDE*).
   - Menambahkan guard IME (`e.nativeEvent.isComposing || e.keyCode === 229`) pada shortcut `Enter` di modal tambah fitur dan composer chat.
2. **Aktifkan Kembali & Sesuaikan Tambah Fitur untuk Engineer**:
   - **Backend ([routes.go](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/api/internal/modules/backlog/routes.go), [handler.go](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/api/internal/modules/backlog/handler.go), [service.go](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/api/internal/modules/backlog/service.go))**:
     - `POST /api/v1/staff/requests/:id/roadmap` menggunakan izin `PermBacklogSchedule` (dimiliki `staff_engineer` dan `staff_admin`) sehingga engineer dapat menambahkan fitur hasil konsultasi beserta tanggal mulai/selesai opsional (termasuk rollup jadwal ke parent project), sementara pembuatan project baru dan pengubahan urutan prioritas tetap dibatasi hanya untuk klien.
   - **Frontend ([WorkspaceView.tsx](file:///home/kevin/Documents/GiLabs/Projects/daas-gilabs/apps/web/src/features/workspace/components/WorkspaceView.tsx))**:
     - Menampilkan tombol sekunder **Tambah Fitur** di header workspace untuk engineer (di samping **Deliver Source Code**) selama status project belum `done`/`cancelled`.
     - Modal **Tambah Fitur** untuk engineer menyertakan kolom jadwal opsional **Mulai (opsional)** & **Selesai (opsional)** lengkap dengan validasi rentang tanggal, sementara tampilan klien tetap ringkas.
     - Copywriting workspace klien disederhanakan (*Daftar Fitur*, *Chat*, *Tim Developer*, dan contoh prompt chat yang natural).

## 2. Hasil Verifikasi
| Pemeriksaan | Cakupan | Hasil |
| --- | --- | --- |
| `cd apps/api && go test -count=1 ./...` | Seluruh package Go termasuk `TestRolePermissionsAndApprovalFlow` (staff `AddRoadmapItem` dengan rollup jadwal + proteksi reorder/delete) | Lulus |
| `pnpm --filter web typecheck` | TypeScript strict check (`tsc --noEmit`) | Lulus |
| `pnpm --filter web test:run` | 17 file Vitest, 76 tes (termasuk `CreateRequestPageView.test.tsx`, `WorkspaceView.test.tsx`, `AuthWhatsappForms.test.tsx`) | Lulus (76/76) |
| `node scripts/check-semantic-css.mjs` | Kepatuhan token CSS semantik di `apps/web/src` | Lulus |
| `node scripts/check-feature-boundaries.mjs` | Batas arsitektur `routes -> features -> shared` | Lulus |
| `pnpm --filter web build` | Build produksi Next.js seluruh rute | Lulus |
| `node scripts/verify-module-removal.mjs backlog` | Penghapusan bersih modul `backlog` | Lulus |
| `node scripts/verify-module-removal.mjs workspace` | Penghapusan bersih modul `workspace` | Lulus |
| `pnpm qa:api` | Koleksi Bruno CLI (45 request, 150 assertion) | Lulus (150/150) |
| Graphify (`graphify-out/graph.json`) | Pembaruan graf AST (`2330 nodes, 7159 edges`) | Lulus |
