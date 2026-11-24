# Standar Pengalaman Pengguna (UX Standards)

Dokumen ini mendefinisikan standar UX wajib untuk seluruh halaman dan alur interaksi di GiLabs Portal.

---

## 1. Empat Keadaan Data Async
Setiap visualisasi data yang bergantung pada operasi async wajib memiliki 4 keadaan:
1. **Loading:** Menggunakan skeleton UI proporsional (`animate-pulse`) yang menjaga tata letak konten.
2. **Empty:** Menampilkan pesan informatif, grafis semantik, dan satu tombol CTA utama.
3. **Error:** Memberikan pesan masalah dalam bahasa Indonesia dan tombol coba lagi (`onRetry`).
4. **Success:** Menampilkan data secara proporsional tanpa layout shift (CLS < 0.1).

---

## 2. Formulir & Interaksi Mikro
* Validasi Zod inline per input field dengan pesan kesalahan berbahasa Indonesia yang jelas.
* Submit button dinonaktifkan (`disabled`) saat pengiriman sedang berlangsung.
* Fokus berpindah ke field pertama yang error saat submit gagal.
* Data input pengguna tidak hilang saat terjadi kegagalan transmisi.
* Elemen yang dapat diklik memiliki kursor `cursor-pointer` dan micro-interaction penekanan (`active:scale-[0.98]`).

---

## 3. Aksesibilitas (WCAG AA)
* Seluruh fitur dapat dioperasikan penuh dengan keyboard.
* Indikator fokus visual tampak jelas (`focus-visible`).
* Rasio kontras warna minimal 4.5:1 untuk teks normal dan 3:1 untuk elemen kontrol / non-teks.
* Target sentuh minimal 44x44px untuk perangkat layar sentuh.
* Dukungan penuh `prefers-reduced-motion` untuk meminimalkan animasi bagi pengguna yang sensitif.

---

## 4. Format Data Regional
* **Mata Uang:** Format Rupiah (`id-ID`) bulat tanpa desimal (contoh: `Rp7.500.000`).
* **Tanggal:** Format `id-ID` menurut zona waktu `Asia/Jakarta` (WIB).
* Teks antarmuka menggunakan Bahasa Indonesia ramah, kalimat aktif, dan bebas dari istilah teknis backend yang membingungkan klien.
