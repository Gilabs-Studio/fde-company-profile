---
title: "Aplikasi Pengajuan Belanja dan Persetujuan Atasan"
description: "Skenario referensi aplikasi pengajuan pembelian internal dan persetujuan atasan bertingkat dengan cek sisa anggaran divisi sebelum PO terbit."
author: Tim Engineering GiLabs
publishedAt: 2026-12-11
updatedAt: 2026-12-11
category: Alur Kerja & Approval
kind: reference
---

## Menghentikan formulir pengajuan belanja yang hilang di meja atasan

Aplikasi pengajuan belanja dan persetujuan atasan menggantikan formulir kertas serta pesan WhatsApp menjadi satu jalur jelas yang langsung mengecek sisa anggaran divisi. Karyawan melihat status permintaannya kapan saja, atasan menyetujui lewat ponsel, dan bagian keuangan tidak lagi kaget melihat anggaran jebol di akhir bulan.

Di pabrik atau kantor skala menengah, permintaan beli barang muncul setiap hari. Produksi butuh suku cadang mesin, gudang meminta palet kayu, dan kantor umum mengajukan perlengkapan kerja.

Masalah selalu berulang karena prosesnya masih bergantung pada dua jalur: chat WhatsApp ke bagian pembelian atau kertas formulir rangkap di meja kepala bagian. Begitu kepala bagian dinas luar kota dua hari, kertasnya tertimbun map lain. Karyawan menelepon bagian pembelian tiap siang menanyakan status permintaannya, sementara atasan menandatangani belanja satu per satu tanpa melihat sisa dana divisi bulan berjalan.

## Map kertas di meja kosong dan tagihan akhir bulan

Setiap Selasa siang, staf gudang pabrik menaruh map kertas pengajuan suku cadang di sudut meja manajer yang sedang dinas ke luar kota. Karena mesin produksi harus segera jalan, kepala bengkel tetap memesan onderdil lewat telepon agar pekerjaan sore lancar. Tanda tangan persetujuan baru menyusul seminggu kemudian saat manajer menemukan map itu di balik tumpukan brosur pemasok.

Kebiasaan tersebut membuat tim keuangan terkejut pada tanggal tiga puluh, ketika mereka membuka amplop tagihan bengkel mesin yang jauh melampaui anggaran bulanan. Di meja rapat, para kepala bagian saling melempar pandangan karena merasa hanya menyetujui belanja kecil, padahal potongan pengeluaran itu menumpuk tanpa sepengetahuan direktur.

Saat kami mendampingi mereka memindahkan alur pengajuan ke ponsel, kunci utamanya ada pada pembagian batas nilai yang jelas. Begitu belanja rutin cukup lewat kepala gudang dan pengajuan bernilai besar langsung mengirim pesan ke ponsel pimpinan, staf pabrik berhenti menggantungkan nasib mesin pada map di meja kosong.

## Mengapa Google Sheets bersama tidak aman untuk tanda tangan belanja

Sebagian kantor mencoba memindahkan daftar pengajuan ke Google Sheets bersama. Cara itu cepat terasa sempit begitu menyangkut persetujuan uang.

Di lembar spreadsheet, siapa saja yang mendapat tautan file bisa mengetik status menjadi disetujui tanpa jejak autentikasi yang sah. Lembar tabel yang sama juga tidak mampu menahan sisa anggaran secara otomatis, sehingga dua pengajuan besar di minggu yang sama bisa sama-sama lolos sebelum tagihan vendor datang.

Membuka file spreadsheet banyak kolom di layar ponsel staf pabrik pun merepotkan dan sering berujung baris terhapus tanpa sengaja. Membeli software perusahaan raksasa pun terasa berlebihan karena perusahaan hanya ingin menertibkan pengajuan belanja tanpa membongkar sistem akuntansi yang sudah berjalan.

## Satu portal ringan dari pengajuan sampai barang tiba

Kami menyusun alur pengajuan belanja internal yang gampang diisi lewat komputer kantor maupun ponsel di lantai produksi, namun ketat menjaga aturan anggaran.

Karyawan mengisi formulir singkat dengan kategori kebutuhan (rutin, perbaikan darurat, atau alat baru), perkiraan harga, foto contoh barang, dan target tanggal pakai. Berdasarkan divisi dan besarnya rupiah, aplikasi otomatis meneruskan pengajuan ke daftar penyetuju yang berwenang.

Sebelum atasan menekan tombol setuju, sisa anggaran divisi bulan tersebut langsung terlihat di layar yang sama. Begitu disetujui, dananya langsung ditahan supaya tidak terpakai ganda oleh pengajuan lain yang masuk belakangan.

Setelah persetujuan lengkap, bagian pembelian memasukkan dua sampai tiga penawaran harga pemasok secara berdampingan lalu mencetak pesanan resmi (PO). Saat barang tiba, gudang mencatat penerimaannya di dokumen yang sama sehingga seluruh riwayat penawaran, tanda tangan, dan penerimaan tersimpan rapi.

## Perjalanan pengajuan belanja dari staf sampai gudang

```flow
Karyawan mengisi formulir pengajuan barang beserta perkiraan biaya dan alasan kebutuhan
Kepala divisi menerima notifikasi di ponsel lalu memeriksa urgensi pekerjaan
Bagian keuangan melihat sisa anggaran divisi dan menahan dana sesuai nilai pengajuan
Bagian pembelian mengumpulkan lalu membandingkan penawaran harga dari beberapa pemasok
Setelah pemasok dipilih, dokumen pesanan resmi diterbitkan dan dikirim ke pemasok
Gudang mencatat kedatangan barang dan mencocokkannya dengan pesanan tadi
Seluruh riwayat tersimpan rapi untuk dicocokkan saat tagihan pemasok tiba
```

Karyawan tidak perlu lagi menebak-nebak apakah pengajuannya sudah dibaca atau belum, dan bagian pembelian punya bukti lengkap mengapa memilih pemasok tertentu bila suatu hari ditanya direksi.

## Menghadapi kondisi darurat dan revisi di tengah jalan

Operasional pabrik jarang berjalan lurus tanpa pengecualian. Tiga kondisi berikut sering muncul dan sudah disiapkan penanganannya.

Jika mesin produksi mendadak rusak di tengah shift malam, pengajuan berlabel darurat masuk jalur pemberitahuan cepat disertai kolom penjelasan insiden. Produksi tetap bisa segera diperbaiki tanpa melanggar tata kelola, lalu akhir bulan bagian keuangan dapat memfilter seluruh belanja darurat dalam satu daftar khusus.

Bila direksi mengubah batas nominal tanda tangan persetujuan tahun depan, admin berwenang tinggal memperbarui angka batas tersebut dari panel pengaturan tanpa menunggu programmer mengubah aplikasi. Dokumen lama tetap mempertahankan aturan saat dokumen itu dibuat.

Saat atasan merasa jumlah barang atau merek yang diajukan kurang pas, atasan memilih minta revisi disertai catatan singkat. Pengaju tinggal memperbaiki bagian yang diminta tanpa harus mengetik ulang seluruh formulir dari awal.

## Kapan izin lisan dan kas kecil masih lebih praktis

Kalau tim kantor Anda baru di bawah dua puluh orang, semua belanja cukup izin lisan langsung ke pemilik usaha, dan pembayarannya memakai kas kecil harian, Anda belum butuh aplikasi persetujuan bertingkat seperti ini.

Sistem seperti ini baru terasa besar manfaatnya ketika divisi sudah terpisah, bagian pembelian dan keuangan dipegang orang berbeda, perusahaan mewajibkan perbandingan harga pemasok, dan pemilik mulai lelah mendengar kabar anggaran jebol setiap akhir bulan.

## Cara membangunnya bertahap lewat langganan

> Urutan fase di bawah adalah ilustrasi untuk membantu perencanaan, bukan janji tenggat. Kecepatan nyata bergantung pada paket yang dipilih, kesiapan data, dan kecepatan tinjauan tim Anda.

Karena tidak mengharuskan pergantian sistem pembukuan yang ada, aplikasi pengajuan belanja cepat terasa manfaatnya lewat langganan GiLabs. Setiap tugas diestimasi 1-7 hari kerja sesuai kapasitas slot paket (Starter 1 tugas aktif, Growth 2 tugas paralel, Scale hingga 4 tugas paralel).

Fase pertama menyiapkan akun tiap jabatan dan divisi, formulir pengajuan belanja, serta jalur persetujuan bertingkat lengkap dengan pemberitahuan ke ponsel dan halaman pantau status. Fase kedua mengaktifkan kontrol anggaran divisi (sisa dana, dana tertahan, dana terpakai), alur revisi berjejak, dan rekap riwayat untuk tim keuangan. Fase ketiga menyambungkan ruang kerja bagian pembelian untuk membandingkan penawaran pemasok, mencetak dokumen pesanan PDF, dan mencatat penerimaan barang di gudang.

Paket Starter sudah nyaman untuk mengganti kertas dan chat secara teratur, sementara paket Growth mempercepat penyambungan alur persetujuan dengan kontrol anggaran sekaligus.

## Empat dokumen sederhana untuk memulai

Anda cukup mengumpulkan empat hal yang memang sudah ada di meja kerja kantor: daftar divisi beserta aturan siapa menyetujui belanja per rentang rupiah, daftar pos biaya yang dipakai tim keuangan untuk memantau anggaran, aturan kapan bagian pembelian wajib mencari dua atau tiga penawaran pemasok, serta contoh dokumen pesanan (PO) yang biasa dikirim ke pemasok.
