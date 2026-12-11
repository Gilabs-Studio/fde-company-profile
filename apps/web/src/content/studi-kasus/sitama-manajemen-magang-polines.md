---
title: "Sitama: Logbook dan Bimbingan Magang Mahasiswa"
description: "Cerita pembuatan aplikasi Sitama untuk mengelola logbook harian, jadwal bimbingan, dan penilaian magang mahasiswa serta dosen di Polines Semarang."
author: Tim Engineering GiLabs
publishedAt: 2026-12-11
updatedAt: 2026-12-11
category: Portal & Pendidikan
kind: real
---

> Cerita ini berasal dari sistem yang kami bangun di GiLabs. Kami tidak menampilkan data internal atau angka performa klien.

## Mengganti buku logbook dan file revisi yang tercecer saat sidang

Sitama menyatukan pengisian logbook harian mahasiswa, penjadwalan bimbingan dosen, unggah laporan, hingga penilaian akhir dalam satu tempat. Mahasiswa dan dosen di Politeknik Negeri Semarang langsung membuka ruang kerja yang sesuai perannya tanpa tumpukan berkas cetak atau pesan pribadi yang hilang.

Setiap semester, ratusan mahasiswa vokasi menjalani praktik kerja di berbagai kota. Selama berada di perusahaan, mahasiswa wajib mencatat kegiatan harian di buku logbook dan meminta arahan berkala dari dosen pembimbing.

Masalah selalu terasa menjelang ujian akhir. Mahasiswa yang magang di luar kota memotret halaman buku logbook lalu mengirimnya lewat WhatsApp tanpa tahu sudah dibaca atau belum. Dosen yang membimbing belasan mahasiswa harus membuka puluhan file laporan bernama "Final_Revisi3" di akhir semester sambil mencari catatan nilai di kertas terpisah.

## Tumpukan buku catatan harian di meja dosen Semarang

Saat berkunjung ke kampus di Semarang, kami melihat langsung meja kerja seorang dosen pembimbing yang penuh tumpukan buku logbook cetak dan map plastik. Di dekat kotak pensil, pulpen tinta merah terus dipakai untuk mencoret lembar revisi yang menebal setiap minggu. Para mahasiswa bercerita betapa repotnya bolak-balik mengantar berkas fisik hanya untuk mengejar satu tanda tangan persetujuan.

Obrolan di bangku koridor bersama mahasiswa yang menunggu di sela jam mengajar dosen membuka mata kami soal penjadwalan. Dosen kerap berpindah ruang kelas, sedangkan mahasiswa magang terikat jam istirahat di kantor tempat praktik. Kami pun menyusun jadwal bimbingan yang bisa dipilih lewat ponsel agar keduanya bertemu tanpa menunggu terlalu lama di luar kelas.

Untuk urusan revisi laporan yang menumpuk, kami menaruh kolom komentar tepat di samping naskah laporan mahasiswa. Berkas yang dulu memenuhi meja kayu kini tersusun rapi sesuai nama bimbingan, sehingga mahasiswa bisa memperbaiki bagian yang keliru malam itu juga.

## Mengapa formulir gratis dan kelas daring biasa terasa sempit

Sebagian jurusan sempat mencoba mengumpulkan logbook lewat Google Form yang masuk ke spreadsheet. Untuk menampung tulisan satu arah, cara itu memang cepat.

Proses bimbingan magang menuntut percakapan dua arah. Dosen perlu membaca satu catatan harian, menuliskan masukan perbaikan di baris yang sama, lalu mengatur jadwal bimbingan agar tidak bentrok dengan mahasiswa lain. Lembar spreadsheet tidak dibuat untuk alur revisi seperti itu.

Aplikasi e-learning kelas juga kurang pas untuk kegiatan magang. E-learning disiapkan untuk jadwal kuliah mingguan yang seragam dalam satu kelas, sedangkan mahasiswa magang berpencar di banyak perusahaan dengan ritme bimbingan masing-masing.

## Dua ruang kerja di atas satu riwayat yang rapi

Kami merancang Sitama agar mahasiswa dan dosen berbagi data yang sama sambil membuka layar yang benar-benar relevan dengan tugasnya.

Di layar ponsel mahasiswa, yang langsung terlihat adalah kemajuan tahapan magang, pengisian logbook harian, pengajuan jadwal bimbingan, tempat unggah laporan, serta catatan revisi dan nilai akhir dari dosen. Mahasiswa cukup menulis kegiatan hari itu sepulang kerja sebelum lupa.

Di layar dosen pembimbing, daftar seluruh mahasiswa bimbingan tersaji dalam satu tampilan. Dosen cukup mengklik satu nama mahasiswa untuk melihat profil perusahaan magangnya, membaca catatan logbook terbaru, menuliskan komentar perbaikan, menyetujui jadwal bimbingan, hingga mengisi nilai performa.

Begitu dosen menuliskan komentar atau mengubah status jadwal, pemberitahuan langsung masuk ke ponsel mahasiswa. Tidak perlu lagi menanyakan kabar pengajuan lewat chat pribadi berkali-kali.

## Urutan bimbingan dari masuk perusahaan sampai nilai keluar

```flow
Mahasiswa masuk ke akun dan melengkapi data perusahaan tempat magang
Setiap hari mahasiswa menulis kegiatan pada halaman logbook digital
Mahasiswa mengajukan jadwal bimbingan dan mengunggah draf laporan
Dosen pembimbing memeriksa logbook lalu menuliskan catatan masukan
Dosen menyetujui jadwal bimbingan dan mencatat hasil pertemuan
Di akhir masa magang, dosen menginput nilai dan rekap progres tersimpan rapi
```

Koordinator program studi juga merasakan dampaknya di akhir semester. Tidak ada lagi urusan mengejar satu per satu dosen untuk menanyakan mahasiswa mana yang belum selesai bimbingan atau belum mendapat nilai.

## Saat jadwal dosen bergeser atau file laporan perlu diulang

Kegiatan kampus jarang berjalan lurus tanpa perubahan mendadak. Tiga situasi paling umum sudah disiapkan jalan keluarnya di dalam aplikasi.

Ketika dosen mendadak ada rapat jurusan, dosen tinggal mengganti status jadwal bimbingan menjadi dijadwalkan ulang beserta jam pengganti. Mahasiswa di tempat magang langsung mendapat kabar di ponsel sehingga tidak telanjur menempuh perjalanan jauh ke kampus.

Untuk mencegah mahasiswa menumpuk catatan dua minggu lalu menulisnya sekaligus dalam semalam sebelum sidang, setiap entri logbook mengunci tanggal pengisian sebenarnya. Mahasiswa terdorong menulis rutin harian, dan dosen mudah memantau kedisiplinan bimbingannya.

Saat mahasiswa mengunggah draf laporan yang masih keliru format, dosen menulis komentar revisi langsung pada pengajuan tersebut. Mahasiswa tinggal mengunggah versi perbaikan di tempat yang sama tanpa menumpuk belasan file di chat atau email.

## Kapan folder Drive dan kalender biasa masih cukup

Kalau sebuah lembaga baru mengelola lima atau sepuluh peserta magang dalam setahun tanpa kewajiban catatan harian yang panjang, folder bersama di Google Drive dan jadwal kalender biasa masih jauh lebih praktis.

Portal khusus seperti Sitama baru terasa manfaatnya saat peserta magang atau program pelatihan berjumlah puluhan hingga ratusan orang setiap periode, melibatkan banyak pembimbing, dan jurusan membutuhkan bukti aktivitas harian serta nilai yang tersusun rapi untuk laporan lembaga.

## Pendekatan bertahap jika dibangun lewat langganan GiLabs

> Urutan fase di bawah adalah ilustrasi untuk membantu perencanaan, bukan janji tenggat. Kecepatan nyata bergantung pada paket yang dipilih, kesiapan data, dan kecepatan tinjauan tim Anda.

Kampus, lembaga pelatihan, atau perusahaan yang mengurus program magang maupun onboarding karyawan baru bisa membangun portal serupa secara bertahap. Di GiLabs, setiap tugas diestimasi 1-7 hari kerja sesuai kapasitas paket (Starter 1 tugas aktif, Growth 2 tugas paralel, Scale hingga 4 tugas paralel).

Di fase pertama, kami menyiapkan akun terpisah untuk peserta dan pembimbing, pemetaan siapa membimbing siapa, data tempat magang, serta halaman logbook harian. Fase kedua menambahkan pengajuan jadwal bimbingan, unggah dokumen laporan, dan kolom komentar revisi. Fase ketiga melengkapi penilaian terstruktur sesuai bobot lembaga, pemberitahuan pengingat otomatis, serta rekap progres untuk koordinator.

Untuk portal dua peran seperti ini, paket Starter sudah cukup nyaman membawa modul demi modul hingga siap dipakai, sedangkan paket Growth mempercepat pembangunan aplikasi ponsel dan panel pembimbing secara bersamaan.

## Empat hal yang perlu Anda bawa saat diskusi awal

Supaya aplikasinya langsung mengikuti aturan program Anda, cukup siapkan empat bahan ini: daftar pihak yang ikut memakai aplikasi termasuk bila ada mentor dari perusahaan tempat magang, format buku harian beserta komponen nilai resmi, aturan syarat mendaftar ujian akhir, serta daftar data awal seperti nama program studi dan mitra penempatan.
