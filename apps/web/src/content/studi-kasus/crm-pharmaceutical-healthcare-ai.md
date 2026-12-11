---
title: "CRM Farmasi: Mengatur Kunjungan Sales Lapangan"
description: "Cerita pembuatan aplikasi CRM untuk tim sales farmasi dan kesehatan dengan pencatatan kunjungan GPS, foto bukti, papan penawaran, dan asisten chat."
author: Tim Engineering GiLabs
publishedAt: 2026-12-11
updatedAt: 2026-12-11
category: CRM & Penjualan
kind: real
---

> Cerita ini berasal dari sistem yang kami bangun di GiLabs. Kami tidak menampilkan data internal atau angka performa klien.

## Jangan biarkan riwayat rumah sakit ikut pindah saat sales keluar

Menjual alat kesehatan dan produk farmasi ke rumah sakit atau apotek jarang selesai dalam satu kali pertemuan. Satu penawaran bisa melewati presentasi produk, titip sampel, negosiasi pengadaan, sampai menunggu persetujuan dokter.

Di banyak perusahaan yang kami temui, seluruh riwayat panjang itu hanya tersimpan di buku saku sales dan grup WhatsApp sore hari.

Begitu ada sales senior yang pindah kerja atau cuti panjang, manajer area langsung kelabakan. Apotek mana yang minggu lalu sudah minta penawaran harga? Klinik mana yang sudah dua bulan tidak pernah dikunjungi? Semuanya tenggelam di ribuan pesan lama.

Aplikasi CRM Farmasi ini dibuat supaya setiap pertemuan di jalan langsung menjadi catatan perusahaan di hari yang sama.

## Menguji layar ponsel di parkiran klinik siang dan malam

Kami ikut turun ke parkiran sebuah klinik pada pukul satu siang untuk melihat cara sales lapangan mencatat laporan kunjungan di ponsel. Sambil duduk di atas motor dengan tas berisi brosur obat, mereka mengetik sangat cepat memakai satu ibu jari karena tangan satunya memegang helm. Kebiasaan itu membuat kami memperbesar tombol simpan dan meringkas catatan kunjungan agar selesai sebelum mereka masuk menemui apoteker.

Saat hari berganti malam di parkiran apotek, layar ponsel yang tadinya nyaman di bawah matahari mendadak terasa menyilaukan mata. Para sales langsung meminta pilihan tampilan terang untuk siang hari yang terik dan tampilan gelap untuk rekap malam sebelum pulang.

Dalam obrolan di sela makan siang, seorang koordinator wilayah juga mengingatkan soal batas data pelanggan antar daerah. Kami pun mengatur agar setiap sales hanya melihat daftar apotek di wilayah tugasnya, supaya catatan penawaran tetap terjaga rapi meski tim di lapangan makin banyak.

## Mengapa aplikasi CRM luar negeri sering macet di jalan

Banyak tim penjualan kesehatan sempat mencoba aplikasi CRM berlangganan dari luar negeri. Setelah beberapa bulan, pemakaiannya sering mandek.

Aplikasi seperti itu umumnya dibuat untuk pekerja kantor yang duduk di depan laptop sambil mengirim email penawaran. Tim sales di Indonesia kerjanya berpindah dari satu rumah sakit ke klinik lain naik motor atau mobil.

Berdiri di parkiran klinik sambil mengisi belasan kolom teks di layar HP itu melelahkan. Laporan akhirnya baru ditulis malam hari di rumah dari ingatan saja, tanpa foto bukti dan tanpa titik lokasi kunjungan. Perusahaan farmasi juga butuh aturan wilayah yang ketat agar daftar kontak dokter di satu kota tidak sembarangan dibuka tim dari wilayah lain.

## Cara kerja layar sales dan layar manajer

Kami memisahkan pengalaman kerja antara orang di jalan dan orang di kantor sambil tetap menjaga keduanya melihat data pelanggan yang sama.

### Catatan kunjungan dua menit dari ponsel

Sales memilih nama rumah sakit, klinik, atau apotek di daftar wilayahnya lalu mengisi ringkasan pertemuan singkat. Aplikasi otomatis mencatat titik GPS dan menerima unggahan foto kunjungan, jadi manajer tahu pertemuan benar-benar terjadi di lokasi.

### Papan penawaran dan skor prioritas prospek

Setiap calon pelanggan baru mendapat nilai prioritas dari 0 sampai 100 agar sales mudah memilih siapa yang perlu dihubungi duluan minggu ini. Manajer melihat seluruh penawaran aktif pada papan tahapan dari perkenalan sampai selesai, lengkap dengan pengingat otomatis untuk jadwal kunjungan ulang dan ekspor laporan ke Excel.

### Hak akses per wilayah dan asisten chat tahap lanjut

Setiap akun dikunci sesuai jabatan dan daerah kerjanya. Setelah data kunjungan terkumpul rapi, kami menambahkan asisten chat opsional di tahap lanjutan agar manajer bisa meminta rangkuman isi puluhan laporan kunjungan tanpa membocorkan data wilayah lain.

## Langkah kerja dari kenalan awal sampai pesanan masuk

```flow
Sales mencatat data rumah sakit, klinik, atau apotek baru beserta kontaknya
Aplikasi memberi nilai prioritas agar tim fokus pada peluang paling siap
Sales datang ke lokasi dan mengisi laporan kunjungan lengkap dengan foto serta titik GPS
Status penawaran digeser pada papan tahapan sesuai hasil pertemuan hari itu
Pengingat otomatis muncul saat jadwal kunjungan ulang atau kirim penawaran tiba
Manajer memantau ringkasan penjualan, membaca rangkuman asisten chat, atau unduh Excel
```

Rapat evaluasi mingguan jadi jauh lebih singkat. Manajer langsung membahas cara menolong penawaran yang sedang tertahan karena aktivitas harian tim sudah terlihat sejak pagi.

## Mengatasi hambatan kecil di lapangan

Di jalan raya atau ruang tunggu rumah sakit, hal-hal kecil sering menghambat pengisian laporan.

Saat sales terburu-buru menekan kirim padahal ada kolom wajib yang tertinggal, formulir langsung menyorot bagian yang kosong tanpa menghapus catatan yang sudah terlanjur diketik. Untuk jadwal kunjungan ulang minggu depan, pengingat tugas muncul otomatis agar janji ke pihak pengadaan tidak terlewat.

Kami juga memasang pilihan layar terang dan gelap karena sebagian tim lapangan lebih nyaman memakai mode gelap saat membuka ponsel di bawah terik matahari atau di dalam mobil.

## Kapan tim Anda belum butuh aplikasi seperti ini

Kalau tim sales Anda masih tiga atau empat orang di satu kota yang sama, seluruh pelanggannya masih dikenal langsung oleh pemilik usaha, dan Anda belum butuh verifikasi titik GPS di lokasi, jangan dulu membuat aplikasi khusus. Catatan bersama yang rapi atau CRM sederhana berbiaya ringan sudah sangat cukup.

Aplikasi seperti ini baru terasa sepadan saat jumlah tenaga lapangan terus bertambah, wilayah kerja tersebar ke beberapa kota, dan daftar relasi medis harus dijaga kepemilikannya oleh perusahaan.

## Pembagian fase kalau dikerjakan lewat langganan

> Urutan fase di bawah adalah ilustrasi untuk membantu perencanaan, bukan janji tenggat. Kecepatan nyata bergantung pada paket yang dipilih, kesiapan data, dan kecepatan tinjauan tim Anda.

CRM selengkap ini tidak kami dorong selesai sekaligus dalam satu bulan. Di GiLabs, pekerjaan dibagi ke tugas-tugas kecil dengan estimasi 1-7 hari kerja per tugas sesuai slot paket (Starter 1 tugas aktif, Growth 2 tugas paralel, Scale hingga 4 tugas paralel).

Fase pertama menyiapkan login aman dengan pembagian wilayah, daftar rumah sakit atau apotek, kontak dokter dan pengadaan, serta katalog produk. Fase kedua meluncurkan kegiatan harian tim lapangan, yaitu daftar prospek, papan tahapan penawaran, dan laporan kunjungan dengan GPS serta foto bukti. Fase ketiga melengkapi dengan skor prioritas, pengingat otomatis, grafik pimpinan, unduhan Excel, dan asisten chat opsional.

Begitu fase kedua selesai, tim sales sudah bisa langsung membawanya ke jalan sementara fase ketiga terus kami tambahkan di belakang layar.

## Persiapan ringan sebelum kickoff

Anda cukup mengumpulkan empat hal sederhana agar aplikasi langsung pas dengan cara kerja kantor Anda: daftar pembagian wilayah dan atasan tiap sales, urutan tahapan penjualan dari perkenalan sampai deal, tiga sampai lima poin wajib di formulir kunjungan, serta daftar kategori produk yang ingin dipantau penjualannya.
