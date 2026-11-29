# Daftar Periksa UX GiLabs Portal (Standar Aturan 2.5)

Dokumen ini adalah daftar periksa baku yang wajib digunakan oleh setiap pengembang dan AI coding agent dalam memverifikasi antarmuka pengguna (UI/UX) GiLabs Portal (`app.gilabs.id`) melalui browser asli (MCP Chrome DevTools).

---

## 1. Empat Keadaan Data Async (Wajib Ada)
Untuk setiap komponen atau halaman yang mengambil data asinkron dari API:
- [ ] **Loading State:** Menampilkan skeleton beranimasi halus (`animate-pulse`) yang menyerupai bentuk konten asli, bukan sekadar spinner kosong di tengah layar.
- [ ] **Empty State:** Jika data kosong (array panjang 0 atau belum ada record), tampilkan pesan informatif, ilustrasi/ikon semantik, serta tombol ajakan bertindak (CTA).
- [ ] **Error State:** Jika fetch API gagal, tampilkan pesan error yang ramah (bahasa Indonesia) dan sediakan tombol "Coba Lagi" (`onRetry`).
- [ ] **Success State:** Data ter-render lengkap, proporsional, tanpa layout shift (CLS < 0.1).

---

## 2. Formulir & Validasi Input
- [ ] Validasi Zod inline per field: pesan kesalahan spesifik berbahasa Indonesia (misal: "Nama item wajib diisi", bukan "Required").
- [ ] Tombol submit dinonaktifkan (`disabled`) saat request sedang dikirim (`isPending`), dengan indikator teks "Menyimpan...".
- [ ] Fokus otomatis (`focus()`) berpindah ke field pertama yang mengalami error validasi saat submit gagal.
- [ ] Data yang sudah diketik pengguna di dalam form tidak boleh hilang jika mutasi gagal.

---

## 3. Aksesibilitas (A11y) & Navigasi Keyboard
- [ ] Seluruh kontrol interaktif (tombol, input, link, tab) dapat diakses penuh hanya menggunakan tombol `Tab`, `Enter`, `Space`, dan `Escape`.
- [ ] Fokus visual terlihat jelas: memiliki ring fokus semantik (`focus-visible:ring-2 focus-visible:ring-focus-ring`).
- [ ] Dialog / Modal: fokus terkurung di dalam dialog, tombol `Escape` menutup dialog, dan saat ditutup fokus kembali ke tombol pemicu.
- [ ] Kontras warna memenuhi rasio minimum WCAG AA (4.5:1 untuk teks normal, 3:1 untuk elemen non-teks dan border kontrol).
- [ ] Target sentuh (touch target) berukuran minimal 44x44 piksel pada perangkat mobile.
- [ ] Menghormati preferensi pengguna `prefers-reduced-motion: reduce` (animasi dan transisi diringkas).

---

## 4. Responsivitas Layar (Mobile-First)
Verifikasi visual pada 3 resolusi wajib:
- [ ] **375 px (Mobile Portrait):** Layout mengalir ke bawah, drawer/sheet mobile aktif, tidak ada elemen meluap secara horizontal (`overflow-x` tidak memotong layar).
- [ ] **768 px (Tablet):** Grid beradaptasi 2 kolom, tata letak menu proporsional.
- [ ] **1280 px (Desktop):** Sidebar tetap, grid 3-4 kolom, konten tertampung rapi dengan lebar maksimum yang nyaman dibaca.
- [ ] Tabel data yang lebar harus menggulir di dalam kontainernya sendiri (`overflow-x-auto`), tidak mendorong seluruh lebar viewport halaman.

---

## 5. Format Standar GiLabs (Bahasa & Angka)
- [ ] Uang: Format Rupiah `id-ID` tanpa desimal (misal: `Rp15.000.000`), hanya dihasilkan via helper terpusat `shared/lib/format`.
- [ ] Tanggal & Waktu: Format `id-ID` zona waktu `Asia/Jakarta` (WIB) via helper bersama.
- [ ] Status dan label memakai komponen `StatusPill` / `Badge` semantik yang konsisten.

---

## 6. Sesi & Penanganan Error Rute
- [ ] Sesi habis atau respons 401 mengarahkan pengguna secara otomatis ke `/login?redirect=...` dengan URL tujuan tersimpan.
- [ ] Rute terlarang menampilkan halaman 403 yang ramah.
- [ ] Rute tidak ditemukan menampilkan halaman 404 yang menyediakan link kembali ke Beranda atau Dashboard.
- [ ] Setiap rute dilindungi oleh Error Boundary agar error parsial tidak merusak seluruh aplikasi.
