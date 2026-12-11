---
title: "Kasir Cabang, Stok Resep, dan Dapur Pusat"
description: "Skenario referensi aplikasi kasir untuk usaha kuliner banyak cabang dengan potong stok sesuai takaran resep, kiriman dapur pusat, dan hitung modal porsi."
author: Tim Engineering GiLabs
publishedAt: 2026-12-11
updatedAt: 2026-12-11
category: Operasional & POS
kind: reference
---

## Mengikat tombol kasir langsung ke takaran bahan di dapur

Aplikasi kasir cabang, stok resep, dan dapur pusat memotong stok bahan baku di gudang cabang otomatis setiap kali kasir menutup pesanan. Pemilik usaha kuliner banyak cabang langsung melihat selisih pemakaian bahan menurut resep terhadap hitung fisik dapur, lengkap dengan angka modal per porsi yang ikut berubah saat harga belanja naik.

Begitu kedai kopi atau rumah makan membuka cabang keempat dan kelima, hampir semua pemilik mulai membangun satu dapur pusat. Bahan mentah dibeli dalam jumlah besar, dimasak jadi bumbu dasar, saus, atau adonan, lalu dikirim ke tiap outlet.

Masalah muncul justru saat depan kasir terlihat ramai. Setiap hari kasir mencatat ratusan porsi terjual, tetapi saat akhir minggu tim dapur menghitung ulang sisa bahan di kulkas cabang, jumlahnya selalu meleset. Susu habis lebih cepat dan stok daging selisih terus.

Pemilik sulit memastikan sumber masalahnya. Mungkin takaran koki di cabang terlalu boros, ada bahan basi yang tidak dicatat, atau timbangan kiriman dari dapur pusat memang kurang sejak awal. Di tengah harga cabai, daging, dan susu yang terus bergerak, menghitung ulang modal menu di Excel juga sering tertunda berbulan-bulan sampai untung menipis tanpa terasa.

## Timbangan sambal pagi dan sisa susu sore hari

Pukul lima subuh di dapur pusat, uap panas dari panci besar menyergap tim yang sedang menyendok sambal dasar ke wadah plastik cabang. Seorang juru masak menimbang bumbu di atas timbangan duduk yang bernoda minyak, lalu menempelkan selotip kertas bertuliskan tujuan kirim. Kadang satu sendok sayur tambahan masuk begitu saja karena mobil pengantar sudah membunyikan klakson.

Sorenya pukul empat di cabang, kepala outlet berdiri di depan kulkas berembun sambil memegang papan jalan. Layar kasir mencatat puluhan gelas kopi susu terjual, tetapi dua karton susu di rak bawah masih utuh. Ia menatap layar ponsel sambil menggaruk kepala, bingung mencocokkan angka penjualan dengan sisa bahan di kulkas.

Kami baru paham bahwa hitungan modal per porsi selalu meleset jika takaran dapur pusat dan tuangan staf bar memakai patokan berbeda. Begitu ukuran wadah kiriman terhubung langsung dengan takaran resep harian, tim sore berhenti menebak-nebak penyebab selisih susu.

## Mengapa aplikasi kasir sewaan biasa mulai membatasi

Aplikasi kasir siap pakai di pasaran sudah sangat baik untuk menerima pembayaran di depan. Saat usaha kuliner mulai punya dapur pusat dan resep bertingkat, tiga kendala ini sering muncul.

Pertama, biaya langganan di banyak aplikasi kasir melonjak drastis begitu pemilik ingin membuka fitur resep dan dapur pusat, apalagi tagihannya dikalikan jumlah cabang setiap bulan. Kedua, tidak semua kasir paham resep bertingkat: dapur pusat mengolah sepuluh kilo cabai mentah menjadi delapan kilo sambal dasar, lalu mengirim dua kilo ke tiap outlet, dan tiap porsi makanan di outlet memotong dua puluh lima gram sambal dasar tersebut.

Ketiga, soal konversi satuan beli dan satuan resep. Dapur membeli sirup per karton, menyimpan per botol, lalu barista menuangnya per mililiter. Menghitung konversi itu secara manual di kertas atau Excel sangat cepat menimbulkan salah hitung.

## Menyambungkan kasir, dapur cabang, dan dapur pusat

Kami merancang satu aplikasi terpadu yang mengikuti perjalanan bahan baku sejak masuk dapur pusat sampai disajikan ke meja pembeli.

Layar kasir cabang dibuat cepat untuk jam ramai, mendukung pesanan makan di tempat dan bungkus, pilihan varian seperti ukuran gelas atau level pedas, pisah tagihan, serta tutup shift lengkap dengan hitung uang tunai laci.

Di balik layar kasir, setiap menu tersambung ke daftar takaran bahan bakunya termasuk bahan setengah jadi kiriman dapur pusat. Begitu pembayaran selesai, stok bahan baku cabang langsung terpotong otomatis sesuai gramasi menunya.

Kepala cabang mengajukan permintaan stok untuk besok lewat layar yang sama, dapur pusat mencatat hasil masakan harian dan mengirim barang, lalu cabang memeriksa kesesuaian jumlah saat barang tiba. Saat nota belanja baru dari pemasok masuk dengan harga naik, modal per porsi seluruh menu terkait langsung terbarui otomatis.

## Langkah bahan baku dari dapur pusat ke meja pelanggan

```flow
Dapur pusat membeli bahan mentah dan mencatat hasil olahan bahan setengah jadi
Setiap cabang mengirim daftar permintaan bahan harian ke dapur pusat
Dapur pusat mengirim barang dan cabang mengecek jumlah yang benar-benar datang
Kasir mencatat pesanan pelanggan beserta ukuran porsi dan tambahan menu
Aplikasi memotong stok bahan cabang otomatis sesuai takaran resep menu terjual
Pemilik melihat modal per porsi terkini dan selisih antara resep dengan stok fisik
```

Evaluasi mingguan bersama kepala cabang berubah jauh lebih tenang karena semua pihak melihat angka pemakaian teoretis dan hasil hitung fisik berdampingan.

## Menghadapi kejadian sehari-hari di dapur dan kasir

Jam sibuk di restoran selalu membawa pengecualian yang harus dicatat tanpa menghambat pelayanan.

Kalau ada susu tumpah, bahan basi, atau produk jatuh di cabang, staf dapur langsung mencatat pembuangan bahan rusak beserta alasan singkatnya. Catatan ini membuat laporan selisih stok bersih dari dugaan salah takar atau kebocoran.

Saat barang kiriman dari dapur pusat tiba dengan kondisi kemasan pecah atau timbangannya kurang, kepala cabang menuliskan angka yang benar-benar diterima di layar serah terima sambil melampirkan foto bukti, sehingga stok cabang tidak pernah tercatat lebih besar dari kenyataan.

Untuk urusan beda satuan, aturan konversi dari karton atau kilogram ke mililiter dan gram cukup disimpan sekali di awal. Staf gudang tinggal memasukkan angka nota pemasok seperti biasa tanpa perlu memegang kalkulator.

## Kapan aplikasi kasir standar masih lebih masuk akal

Kalau Anda baru mengelola satu gerai, menjual produk jadi tanpa racikan resep gramasi seperti kue titipan atau minuman kemasan, dan belum punya dapur produksi terpisah, pakai saja aplikasi kasir standar yang cepat dipasang hari ini.

Membangun kasir plus resep dan dapur pusat milik sendiri baru terasa menguntungkan saat cabang sudah lebih dari tiga lokasi, dapur pusat rutin mengirim bahan olahan tiap hari, selisih stok terasa memakan laba, dan Anda ingin terbebas dari biaya sewa tambahan tiap kali membuka cabang baru.

## Cara membangunnya bertahap lewat langganan

> Urutan fase di bawah adalah ilustrasi untuk membantu perencanaan, bukan janji tenggat. Kecepatan nyata bergantung pada paket yang dipilih, kesiapan data, dan kecepatan tinjauan tim Anda.

Kami selalu menyarankan perpindahan cabang dilakukan pelan-pelan, satu outlet dulu sebelum ke semua gerai. Di GiLabs, pekerjaan dipecah menjadi tugas kecil berestimasi 1-7 hari kerja per tugas sesuai slot paket (Starter 1 tugas aktif, Growth 2 tugas paralel, Scale hingga 4 tugas paralel).

Fase pertama menyiapkan daftar bahan beserta konversi satuannya, daftar menu dan tambahan varian, serta layar kasir dan tutup shift untuk diuji pada satu cabang percontohan. Fase kedua menyalakan pencatatan resep per menu, pemotongan bahan otomatis per transaksi, serta halaman hitung stok fisik dan laporan selisih dapur. Fase ketiga menyambungkan permintaan barang ke dapur pusat, catatan hasil masak harian, bukti kirim-terima, serta pantauan modal per porsi terkini.

Paket Growth membantu pekerjaan layar kasir dan modul dapur pusat berjalan beriringan lebih cepat.

## Empat hal yang perlu disiapkan dari dapur

Supaya hitungan resepnya langsung akurat saat mulai diuji, siapkan empat bahan ini: daftar bahan baku utama beserta satuan beli dan satuan terkecil pemakaiannya di dapur, takaran resep standar untuk menu terlaris termasuk topping berbayar, kebiasaan kirim barang dari dapur pusat ke cabang beserta cara mencatat barang rusak di jalan, serta jadwal rutin hitung stok fisik di cabang.
