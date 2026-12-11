---
title: "Fiber Monitoring: Pantau Proyek Lapangan Tanpa Grup WA"
description: "Cerita pembuatan aplikasi pemantau proyek instalasi jaringan dengan tampilan khusus pengawas lapangan, laporan harian, foto bukti, dan peta lokasi."
author: Tim Engineering GiLabs
publishedAt: 2026-12-11
updatedAt: 2026-12-11
category: Operasional & POS
kind: real
---

> Cerita ini berasal dari sistem yang kami bangun di GiLabs. Kami tidak menampilkan data internal atau angka performa klien.

## Mengeluarkan foto proyek dari grup WhatsApp yang penuh obrolan

Fiber Monitoring memisahkan layar admin kantor dan layar pengawas lapangan agar laporan harian, foto tahapan kerja, dan persetujuan dokumen proyek tidak lagi tercecer di grup chat. Begitu pengawas mengambil foto di pinggir jalan, admin kantor langsung melihatnya tersimpan rapi di proyek dan tahapan yang tepat.

Proyek penggelaran kabel fiber optik berjalan di banyak titik sekaligus. Setiap hari pengawas lapangan memantau galian, penarikan kabel, penyambungan, sampai perapian akhir.

Dulu hampir semua foto bukti kerja dikirim lewat grup WhatsApp. Sekilas memang terasa gampang. Masalah selalu meledak saat akhir bulan waktu admin harus menyusun dokumen serah terima ke pemberi proyek.

Foto galian ruas A bercampur dengan foto tiang ruas B dan obrolan makan siang. Admin kantor menghabiskan berjam-jam menggulir chat lama sambil menebak tanggal dan lokasi foto. Satu foto tahapan saja hilang atau buram, pencairan pembayaran proyek bisa ikut mundur.

## Jempol berdebu di pinggir jalan dan sinyal satu batang

Pengujian paling berkesan terjadi di pinggir jalan berdebu pukul dua siang, tepat di samping galian tiang kabel. Seorang pengawas lapangan yang memakai rompi proyek mencoba mengirim foto pekerjaan dengan tangan masih kotor terkena tanah. Dari situ kami sadar tombol kamera harus dibuat besar dan berjarak lega agar mudah ditekan tanpa salah pencet.

Ketika tim bergerak ke ruas jalan yang jauh dari pusat kota, sinyal ponsel sering turun hingga tinggal satu batang. Laporan sempat tertahan di tengah jalan, sehingga kami membuat penampung sementara di ponsel agar foto tahapan tetap tersimpan lalu terkirim otomatis begitu koneksi membaik.

Keesokan paginya, kami duduk di sebelah admin kantor yang baru menyeduh kopi sambil memeriksa deretan foto proyek dari hari sebelumnya. Melihat beliau sering bingung membedakan foto awal dan hasil akhir, kami menata tampilan foto secara berurutan sesuai tahapan kerja di lapangan.

## Kenapa menyuruh pengawas isi Excel di HP selalu gagal

Banyak kontraktor mencoba mengatasi kekacauan chat dengan menyuruh pengawas mengisi Excel di ponsel lalu mengunggah foto ke folder Google Drive. Cara itu hampir tidak pernah bertahan lebih dari dua minggu.

Berdiri di pinggir jalan yang panas dengan tangan kotor sambil mencubit layar HP kecil untuk mengisi sel Excel dan menyalin tautan foto satu per satu sangat menyiksa. Pengawas akhirnya menunda laporan sampai malam. Begitu sampai rumah sudah kelelahan, laporannya lupa dikirim atau fotonya tertukar.

Aplikasi pengelola tugas kantor juga kurang pas dipakai di proyek seperti ini. Aplikasi kantor dibuat untuk pekerja meja yang berdiskusi lewat kolom komentar, sedangkan pengawas lapangan butuh melihat peta lokasi titik kerja dan mengunggah foto tahapan dalam beberapa ketukan saja.

## Memisahkan layar kantor dan layar jalan

Waktu merancang Fiber Monitoring, kami membagi dua tampilan yang berbeda total sambil tetap menyambungkannya ke satu sumber data yang sama.

Admin di kantor duduk di depan layar lebar, sehingga mereka melihat ringkasan progres seluruh proyek aktif, daftar laporan harian masuk, peta lokasi proyek, pembagian tugas tim, serta antrean dokumen yang perlu disetujui.

Pengawas lapangan memegang ponsel di lokasi kerja. Layarnya dibuat pendek dan bersih: hanya menampilkan proyek yang memang menjadi tugasnya, daftar tahapan yang perlu dilaporkan, tombol unggah foto berkategori, dan form lapor kendala di lapangan.

Peta proyek ikut menjadi layar favorit pemilik usaha. Pagi hari sebelum rapat, pemilik cukup membuka peta untuk melihat titik mana yang sudah tuntas, titik mana yang masih dikerjakan, dan titik mana yang tertahan hambatan di jalan.

## Rangkaian kerja dari proyek dibuka sampai serah terima

```flow
Admin kantor membuat proyek baru, menyusun tahapan baku, dan menunjuk pengawas
Pengawas membuka daftar proyek dan titik peta lokasinya lewat ponsel di lapangan
Setiap hari pengawas mengirim catatan progres dan foto tahapan sesuai kategorinya
Laporan langsung tampil di layar admin kantor lengkap dengan posisi proyek di peta
Admin memeriksa kelengkapan foto dan dokumen, lalu memberi persetujuan atau minta ulang
Progres proyek tercatat utuh dan siap dipakai sebagai dokumen serah terima
```

Admin kantor tidak perlu lagi menelepon pengawas malam hari hanya untuk menanyakan foto Selasa kemarin itu diambil di ruas jalan sebelah mana.

## Menjaga aplikasi tetap jalan di pinggir kota

Lapangan selalu punya kendala tak terduga. Tiga hal berikut kami siapkan agar pengawas dan admin tidak terhenti di tengah proyek.

Saat sinyal internet di area pinggir kota melemah, tampilan ponsel tetap ringan dan gambar diperkecil seperlunya sebelum dikirim supaya proses unggah tidak terus gagal di tengah jalan.

Jika foto yang dikirim ternyata buram atau salah sudut, admin cukup menandai dokumen tersebut sebagai perlu perbaikan dengan catatan singkat. Keesokan paginya pengawas langsung tahu persis foto tahapan mana yang harus diambil ulang.

Untuk mencegah pengawas salah mengunggah foto ke proyek lain saat sedang terburu-buru, aplikasinya membatasi layar ponsel hanya menampilkan proyek yang ditugaskan kepadanya saja.

## Kapan folder biasa dan grup chat masih aman dipakai

Kalau kontraktor Anda baru mengerjakan satu atau dua proyek kecil secara bergantian, lokasinya berdekatan, dan admin masih sempat merapikan foto setiap sore sebelum pulang, Anda belum butuh aplikasi khusus. Cukup sepakati aturan penamaan folder dan jam kirim foto harian.

Aplikasi pemantau seperti ini baru sangat terasa manfaatnya saat proyek berjalan bersamaan di banyak titik jalan, jumlah pengawas lebih dari tiga orang, dan pemberi proyek mewajibkan bukti foto per tahapan yang lengkap sebelum tagihan dibayar.

## Cara membangunnya bertahap lewat langganan

> Urutan fase di bawah adalah ilustrasi untuk membantu perencanaan, bukan janji tenggat. Kecepatan nyata bergantung pada paket yang dipilih, kesiapan data, dan kecepatan tinjauan tim Anda.

Lewat langganan di GiLabs, pembangunan dibagi ke tugas kecil berestimasi 1-7 hari kerja per tugas. Jumlah tugas paralel mengikuti paket pilihan Anda: Starter 1 tugas aktif, Growth 2 tugas paralel, dan Scale hingga 4 tugas paralel.

Fase pertama selalu diarahkan untuk menghentikan kekacauan grup chat lebih dulu, yaitu dengan menyiapkan akun admin serta pengawas, daftar proyek dan tahapan bakunya, serta form laporan harian dengan unggah foto dari HP. Fase kedua melengkapi layar kantor dengan ringkasan progres, peta titik kerja, dan alur persetujuan dokumen. Fase ketiga menyempurnakan laporan performa tim, rekap dokumen serah terima siap cetak, serta pengingat jika ada proyek yang belum melapor hari itu.

Paket Growth membantu layar ponsel pengawas dan layar pantau kantor dibangun bersamaan lebih cepat.

## Empat bahan awal dari proyek Anda

Untuk mulai berdiskusi, Anda cukup membawa empat hal dari operasional sekarang: daftar tahapan baku yang selalu berulang di tiap proyek, contoh laporan harian serta berita acara yang diminta pemberi kerja, pembagian tugas antara koordinator, admin, dan pengawas, serta aturan apakah pengawas boleh melihat semua proyek atau hanya tugasnya sendiri.
