import type {
  CaseStudyCategory,
  CaseStudyData,
  CaseStudyFaqItem,
  CaseStudySlug,
} from "../types/landing.types";

export const CASE_STUDY_CATEGORIES: ReadonlyArray<{
  id: CaseStudyCategory;
  label: string;
}> = [
  { id: "all", label: "Semua Studi Kasus" },
  { id: "erp-inventory", label: "ERP & Inventori" },
  { id: "crm-ai", label: "CRM & Penjualan" },
  { id: "operations-pos", label: "Operasional & POS" },
  { id: "workflow-internal", label: "Alur Kerja & Approval" },
  { id: "education-portal", label: "Portal & Pendidikan" },
];

export const CASE_STUDY_SLUGS: ReadonlyArray<CaseStudySlug> = [
  "salesview-erp-distributor-pos-crm",
  "crm-pharmaceutical-healthcare-ai",
  "fiber-monitoring-proyek-lapangan",
  "sitama-manajemen-magang-polines",
  "sistem-sales-order-dan-penagihan-distributor",
  "pos-resep-hpp-central-kitchen-fnb",
  "sistem-purchase-requisition-approval-bertingkat",
  "manajemen-teknisi-lapangan-work-order",
  "dashboard-laporan-harian-multi-cabang",
];

export const CASE_STUDIES_INDEX_FAQS: ReadonlyArray<CaseStudyFaqItem> = [
  {
    question: "Apa bedanya Implementasi Nyata dan Skenario Referensi di halaman ini?",
    answer:
      "Implementasi Nyata adalah aplikasi yang benar-benar kami bangun bersama gambar layarnya. Skenario Referensi adalah cerita contoh dari pola masalah yang sering kami temui di lapangan, memakai usaha fiktif agar tidak menyinggung pihak mana pun dan tanpa mengarang angka hasil klien.",
  },
  {
    question: "Apakah GiLabs bisa membuatkan sistem di luar contoh yang ada di sini?",
    answer:
      "Bisa. Setiap aplikasi dibuat mengikuti cara kerja tim Anda sendiri, bukan memaksa tim Anda berubah mengikuti aplikasi jadi. Kami berbasis di Semarang dan melayani perusahaan di seluruh Indonesia.",
  },
  {
    question: "Kalau suatu saat berhenti berlangganan, apakah aplikasinya masih bisa dipakai?",
    answer:
      "Tetap bisa. Sejak awal, seluruh aplikasi dan data berjalan untuk perusahaan Anda dan 100% menjadi milik Anda tanpa biaya sewa per pengguna.",
  },
  {
    question: "Apa yang realistis selesai di bulan pertama langganan?",
    answer:
      "Di bulan pertama, kami biasanya merapikan alur kerja, menyiapkan login dan hak akses tim, mengisi data dasar, lalu meluncurkan bagian pertama yang langsung bisa dipakai. Setiap tugas diperkirakan selesai dalam 1-7 hari kerja, dan jumlah tugas yang jalan bersamaan mengikuti paket yang dipilih (Starter 1 tugas aktif, Growth 2 tugas paralel, Scale hingga 4 tugas paralel).",
  },
];

export const CASE_STUDIES: ReadonlyArray<CaseStudyData> = [
  {
    slug: "salesview-erp-distributor-pos-crm",
    kind: "real",
    kindLabel: "Implementasi Nyata",
    category: "erp-inventory",
    categoryLabel: "ERP & Inventori",
    industrySlug: "distribusi-logistik",
    industryName: "Distribusi & Logistik",
    clientLabel: "Aplikasi Bisnis GiLabs untuk Distribusi, Retail, dan F&B",
    primaryKeyword: "platform ERP POS CRM terintegrasi",
    title: "SalesView: Aplikasi Gudang, Kasir, dan Keuangan",
    shortTitle: "SalesView",
    summary:
      "Satu aplikasi yang menyambungkan belanja barang, stok banyak gudang, kasir cabang, catatan sales lapangan, sampai pembukuan keuangan otomatis tanpa salin ulang data.",
    metaTitle: "SalesView: Aplikasi Gudang, Kasir & Keuangan",
    metaDescription:
      "Cerita di balik SalesView, aplikasi bisnis yang menyatukan stok banyak gudang, kasir cabang, catatan tim sales, dan pembukuan keuangan otomatis.",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    keywords: [
      "platform ERP POS CRM terintegrasi",
      "jasa pembuatan ERP custom Indonesia",
      "aplikasi stok banyak gudang",
      "pembukuan keuangan otomatis",
      "SalesView GiLabs",
    ],
    technologies: ["Web App", "Kasir POS", "Peta Lokasi", "Asisten AI"],
    screenshots: [
      {
        src: "/images/case-studies/salesview-erp/banner.webp",
        alt: "Tampilan ringkasan aplikasi bisnis SalesView GiLabs",
        caption: "Ringkasan SalesView yang menyatukan gudang, kasir, sales, dan keuangan.",
        width: 1920,
        height: 1080,
      },
      {
        src: "/images/case-studies/salesview-erp/finance-dashboard.webp",
        alt: "Halaman keuangan SalesView dengan grafik laba rugi dan arus kas",
        caption: "Halaman keuangan dan laporan laba rugi yang langsung terisi dari transaksi.",
        width: 1871,
        height: 1031,
      },
      {
        src: "/images/case-studies/salesview-erp/pos-checkout.webp",
        alt: "Layar kasir POS SalesView untuk cabang retail dan kuliner",
        caption: "Layar kasir yang langsung memotong stok gudang saat transaksi selesai.",
        width: 1871,
        height: 1031,
      },
      {
        src: "/images/case-studies/salesview-erp/crm-pipeline.webp",
        alt: "Papan tahapan penjualan CRM pada aplikasi SalesView",
        caption: "Papan pantau tahapan penjualan untuk melihat kerja tim sales lapangan.",
        width: 1871,
        height: 1031,
      },
      {
        src: "/images/case-studies/salesview-erp/ai-assistant.webp",
        alt: "Layar chat asisten AI di dalam aplikasi SalesView",
        caption: "Asisten chat untuk mengecek stok menipis, ringkasan omzet, dan draf pesanan.",
        width: 1871,
        height: 1031,
      },
    ],
    faqs: [
      {
        question: "Apakah semua bagian SalesView harus langsung dipakai sejak hari pertama?",
        answer:
          "Tidak perlu. Anda bisa mulai dari bagian yang paling bikin repot dulu, misalnya stok gudang dan pembelian barang. Setelah tim nyaman, baru sambungkan kasir, sales lapangan, dan laporan keuangan.",
      },
      {
        question: "Bisakah format laporan keuangannya mengikuti kebiasaan tim finance kami?",
        answer:
          "Bisa. Nama pos biaya, aturan persetujuan belanja, sampai perhitungan pajak disesuaikan dengan kebiasaan pembukuan di perusahaan Anda.",
      },
    ],
  },
  {
    slug: "crm-pharmaceutical-healthcare-ai",
    kind: "real",
    kindLabel: "Implementasi Nyata",
    category: "crm-ai",
    categoryLabel: "CRM & Penjualan",
    industrySlug: "pendidikan-kesehatan",
    industryName: "Pendidikan & Kesehatan",
    clientLabel: "Aplikasi Tim Penjualan Farmasi & Alat Kesehatan",
    primaryKeyword: "CRM sales lapangan farmasi",
    title: "CRM Farmasi: Mengatur Kunjungan Sales Lapangan",
    shortTitle: "CRM Farmasi",
    summary:
      "Aplikasi untuk tim sales farmasi dan alat kesehatan agar jadwal kunjungan ke rumah sakit dan apotek, bukti lokasi, progres penawaran, serta rangkuman harian rapi dalam satu layar.",
    metaTitle: "CRM Farmasi: Kunjungan Sales & Penjualan Lapangan",
    metaDescription:
      "Cerita pembuatan aplikasi CRM untuk tim sales farmasi dan kesehatan dengan pencatatan kunjungan GPS, foto bukti, papan penawaran, dan asisten chat.",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    keywords: [
      "CRM sales lapangan farmasi",
      "jasa pembuatan CRM custom",
      "aplikasi laporan kunjungan sales GPS",
      "pencatatan penjualan rumah sakit apotek",
      "CRM healthcare Indonesia",
    ],
    technologies: ["Web App", "Pelacakan Lokasi", "Notifikasi Langsung", "Asisten AI"],
    screenshots: [
      {
        src: "/images/case-studies/crm-pharmaceutical/banner.webp",
        alt: "Tampilan utama aplikasi CRM Farmasi untuk tim penjualan kesehatan",
        caption: "Halaman utama untuk mengelola daftar rumah sakit, apotek, dan kunjungan.",
        width: 1920,
        height: 1080,
      },
      {
        src: "/images/case-studies/crm-pharmaceutical/dashboard-light.webp",
        alt: "Ringkasan angka penjualan dan aktivitas kunjungan tim lapangan",
        caption: "Ringkasan angka penjualan dan aktivitas kunjungan tim lapangan harian.",
        width: 1920,
        height: 1080,
      },
      {
        src: "/images/case-studies/crm-pharmaceutical/sales-pipeline.webp",
        alt: "Papan tahapan penawaran pada aplikasi CRM Farmasi",
        caption: "Papan tahapan penawaran untuk melihat deal mana yang sedang berjalan.",
        width: 1868,
        height: 963,
      },
      {
        src: "/images/case-studies/crm-pharmaceutical/visit-reports.webp",
        alt: "Halaman laporan kunjungan sales dengan lokasi dan foto lapangan",
        caption: "Laporan kunjungan lengkap dengan titik lokasi, foto bukti, dan catatan pertemuan.",
        width: 1868,
        height: 963,
      },
      {
        src: "/images/case-studies/crm-pharmaceutical/ai-assistant.webp",
        alt: "Layar asisten chat untuk merangkum catatan kunjungan CRM",
        caption: "Asisten chat yang membantu manajer membaca ringkasan kunjungan timnya.",
        width: 1868,
        height: 963,
      },
    ],
    faqs: [
      {
        question: "Apakah data pelanggan dan rumah sakit aman dari akses orang yang tidak berhak?",
        answer:
          "Aman. Setiap akun diatur hak aksesnya sesuai jabatan dan wilayah kerja. Sales area A hanya bisa melihat daftar pelanggan di areanya sendiri.",
      },
      {
        question: "Bisakah aplikasi serupa dipakai untuk tim sales di luar bidang farmasi?",
        answer:
          "Sangat bisa. Alur daftar kunjungan, bukti lokasi, dan papan penawaran sangat cocok juga untuk distributor bahan bangunan, makanan, atau penjual mesin industri.",
      },
    ],
  },
  {
    slug: "fiber-monitoring-proyek-lapangan",
    kind: "real",
    kindLabel: "Implementasi Nyata",
    category: "operations-pos",
    categoryLabel: "Operasional & POS",
    industrySlug: "properti-konstruksi",
    industryName: "Properti & Konstruksi",
    clientLabel: "Aplikasi Pemantau Proyek Infrastruktur & Jaringan",
    primaryKeyword: "aplikasi monitoring proyek lapangan",
    title: "Fiber Monitoring: Pantau Proyek Lapangan Tanpa Grup WA",
    shortTitle: "Fiber Monitoring",
    summary:
      "Dua tampilan terpisah untuk kantor dan pengawas lapangan agar laporan harian, foto tahapan kerja, peta lokasi proyek, dan persetujuan dokumen tidak lagi tercecer di grup chat.",
    metaTitle: "Fiber Monitoring: Pantau Proyek Lapangan Tanpa Chat",
    metaDescription:
      "Cerita pembuatan aplikasi pemantau proyek instalasi jaringan dengan tampilan khusus pengawas lapangan, laporan harian, foto bukti, dan peta lokasi.",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    keywords: [
      "aplikasi monitoring proyek lapangan",
      "aplikasi kontraktor infrastruktur",
      "laporan harian proyek lapangan",
      "dokumentasi foto proyek",
    ],
    technologies: ["Web Kantor", "Aplikasi Lapangan", "Peta Proyek"],
    screenshots: [
      {
        src: "/images/case-studies/fiber-monitoring/banner.webp",
        alt: "Ringkasan aplikasi Fiber Monitoring untuk proyek pemasangan jaringan",
        caption: "Tampilan ringkasan untuk memantau seluruh proyek pemasangan di lapangan.",
        width: 1919,
        height: 896,
      },
      {
        src: "/images/case-studies/fiber-monitoring/admin-dashboard.webp",
        alt: "Halaman admin kantor berisi statistik progres dan laporan harian masuk",
        caption: "Halaman admin kantor untuk melihat proyek aktif dan laporan yang baru masuk.",
        width: 1919,
        height: 896,
      },
      {
        src: "/images/case-studies/fiber-monitoring/map.webp",
        alt: "Peta lokasi titik proyek pemasangan jaringan",
        caption: "Peta lokasi titik kerja agar manajer langsung tahu sebaran progres di lapangan.",
        width: 1919,
        height: 895,
      },
      {
        src: "/images/case-studies/fiber-monitoring/project-detail.webp",
        alt: "Halaman detail tahapan dan dokumen satu proyek",
        caption: "Detail satu proyek lengkap dengan tahapan kerja, foto bukti, dan dokumen.",
        width: 1919,
        height: 897,
      },
      {
        src: "/images/case-studies/fiber-monitoring/daily-report.webp",
        alt: "Formulir laporan harian pengawas di layar ponsel",
        caption: "Tampilan sederhana untuk pengawas mengirim laporan harian dari ponsel.",
        width: 1919,
        height: 894,
      },
    ],
    faqs: [
      {
        question: "Apakah cara kerja ini cocok untuk kontraktor bangunan atau proyek sipil?",
        answer:
          "Cocok sekali. Mandor atau pengawas di proyek bangunan punya kebutuhan yang sama: kirim foto dan catatan harian lewat HP dengan cepat, sementara kantor butuh dokumen yang rapi untuk penagihan.",
      },
      {
        question: "Bisa tidak disambungkan dengan hitungan RAB atau tagihan termin?",
        answer:
          "Bisa. Saat progres tahapan di lapangan disetujui kantor, data itu bisa langsung memicu pengajuan tagihan termin ke pemilik proyek.",
      },
    ],
  },
  {
    slug: "sitama-manajemen-magang-polines",
    kind: "real",
    kindLabel: "Implementasi Nyata",
    category: "education-portal",
    categoryLabel: "Portal & Pendidikan",
    industrySlug: "pendidikan-kesehatan",
    industryName: "Pendidikan & Kesehatan",
    clientLabel: "Politeknik Negeri Semarang",
    primaryKeyword: "sistem manajemen magang kampus",
    title: "Sitama: Logbook dan Bimbingan Magang Mahasiswa",
    shortTitle: "Sitama Polines",
    summary:
      "Aplikasi khusus mahasiswa dan dosen pembimbing di Politeknik Negeri Semarang agar catatan magang harian, jadwal bimbingan, unggah laporan, dan nilai tersimpan rapi di satu tempat.",
    metaTitle: "Sitama: Manajemen Logbook & Bimbingan Magang Polines",
    metaDescription:
      "Cerita pembuatan aplikasi Sitama untuk mengelola logbook harian, jadwal bimbingan, dan penilaian magang mahasiswa serta dosen di Polines Semarang.",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    keywords: [
      "sistem manajemen magang kampus",
      "Sitama Polines",
      "software house Semarang",
      "aplikasi logbook bimbingan mahasiswa",
    ],
    technologies: ["Aplikasi Ponsel", "Portal Pembimbing", "Notifikasi"],
    screenshots: [
      {
        src: "/images/case-studies/sitama/banner.webp",
        alt: "Tampilan aplikasi Sitama untuk jadwal bimbingan magang",
        caption: "Halaman bimbingan pada aplikasi Sitama untuk mahasiswa dan dosen.",
        width: 1920,
        height: 1080,
      },
      {
        src: "/images/case-studies/sitama/student-dashboard.webp",
        alt: "Halaman utama mahasiswa di aplikasi Sitama",
        caption: "Halaman mahasiswa yang merangkum progres magang dan jadwal bimbingan.",
        width: 720,
        height: 1600,
      },
      {
        src: "/images/case-studies/sitama/logbook.webp",
        alt: "Halaman catatan logbook harian mahasiswa di aplikasi Sitama",
        caption: "Catatan kegiatan harian mahasiswa yang langsung bisa diperiksa dosen.",
        width: 720,
        height: 1600,
      },
      {
        src: "/images/case-studies/sitama/lecturer-dashboard.webp",
        alt: "Halaman dosen pembimbing pada aplikasi Sitama",
        caption: "Halaman dosen untuk memeriksa daftar mahasiswa bimbingan dan memberi nilai.",
        width: 720,
        height: 1600,
      },
    ],
    faqs: [
      {
        question: "Apakah GiLabs menerima pembuatan aplikasi untuk kampus atau lembaga di Semarang?",
        answer:
          "Ya. Kantor kami ada di Semarang, jadi tim bisa berdiskusi tatap muka langsung di lokasi maupun secara daring untuk lembaga pendidikan dan instansi di kota lain.",
      },
    ],
  },
  {
    slug: "sistem-sales-order-dan-penagihan-distributor",
    kind: "reference",
    kindLabel: "Skenario Referensi",
    category: "erp-inventory",
    categoryLabel: "ERP & Inventori",
    industrySlug: "distribusi-logistik",
    industryName: "Distribusi & Logistik",
    clientLabel: "Contoh Usaha: Distributor Barang & Tim Sales Kanvas",
    primaryKeyword: "sistem sales order dan penagihan distributor",
    title: "Aplikasi Pesanan Sales dan Penagihan Piutang",
    shortTitle: "Sales Order & Penagihan",
    summary:
      "Cerita contoh bagaimana distributor merapikan pesanan dari HP sales, menahan order toko yang menunggak, dan memantau setoran kolektor tanpa bolak-balik tanya di WhatsApp.",
    metaTitle: "Aplikasi Pesanan Sales & Tagihan Piutang Distributor",
    metaDescription:
      "Skenario referensi aplikasi pesanan sales lapangan dan penagihan piutang distributor dengan cek batas kredit toko serta jadwal rute kolektor.",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    keywords: [
      "sistem sales order dan penagihan distributor",
      "aplikasi sales kanvas dan kolektor",
      "kontrol batas kredit toko",
      "pantau piutang distributor",
    ],
    referenceDisclaimer:
      "Cerita ini adalah skenario contoh berdasarkan pola masalah distributor yang sering kami temui. Nama usaha bersifat fiktif agar tidak menyinggung siapa pun dan tanpa mengarang angka hasil klien.",
    technologies: ["Web Kantor", "Aplikasi Ponsel Sales", "Pelacakan Piutang"],
    screenshots: [
      {
        src: "/images/industries/distribusi-logistik-hero.webp",
        alt: "Ilustrasi pengelolaan pesanan penjualan dan pengiriman distributor",
        caption: "Gambaran alur pesanan sales lapangan, cek stok aman, dan penagihan toko.",
        width: 1000,
        height: 624,
      },
      {
        src: "/images/industries/distribusi-logistik-scene-1.webp",
        alt: "Alur pengecekan batas kredit toko sebelum surat jalan terbit",
        caption: "Pengecekan batas kredit toko secara otomatis sebelum barang dikirim.",
        width: 1000,
        height: 624,
      },
      {
        src: "/images/industries/distribusi-logistik-scene-2.webp",
        alt: "Pemantauan rute penagihan kolektor dan faktur jatuh tempo",
        caption: "Daftar tagihan harian kolektor beserta pencatatan tunai, transfer, dan giro.",
        width: 1000,
        height: 624,
      },
    ],
    faqs: [
      {
        question: "Bisa tidak aplikasi otomatis menahan pesanan kalau toko masih punya tagihan lewat jatuh tempo?",
        answer:
          "Bisa. Pesanan akan tertahan dulu dan masuk ke layar manajer penjualan. Kalau manajer setuju memberi kelonggaran khusus, barulah admin gudang bisa mencetak surat jalan.",
      },
      {
        question: "Kalau toko bayar cicil atau pakai giro mundur, apakah kolektor bisa langsung catat?",
        answer:
          "Bisa. Kolektor tinggal pilih pembayaran sebagian, unggah foto bukti transfer, atau catat nomor dan tanggal cair giro agar bagian keuangan tidak perlu menyalin dari buku catatan.",
      },
    ],
  },
  {
    slug: "pos-resep-hpp-central-kitchen-fnb",
    kind: "reference",
    kindLabel: "Skenario Referensi",
    category: "operations-pos",
    categoryLabel: "Operasional & POS",
    industrySlug: "fnb",
    industryName: "F&B & Kuliner",
    clientLabel: "Contoh Usaha: Jaringan Restoran & Dapur Pusat",
    primaryKeyword: "POS resep HPP central kitchen",
    title: "Kasir Cabang, Stok Resep, dan Dapur Pusat",
    shortTitle: "POS & Resep Dapur Pusat",
    summary:
      "Cerita contoh sistem kasir untuk usaha kuliner banyak cabang yang langsung memotong bahan baku sesuai takaran resep, mengatur kiriman dari dapur pusat, dan menghitung modal per porsi.",
    metaTitle: "Aplikasi Kasir Cabang, Resep HPP & Dapur Pusat",
    metaDescription:
      "Skenario referensi aplikasi kasir untuk usaha kuliner banyak cabang dengan potong stok sesuai takaran resep, kiriman dapur pusat, dan hitung modal porsi.",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    keywords: [
      "POS resep HPP central kitchen",
      "jasa pembuatan POS custom",
      "aplikasi dapur pusat restoran",
      "stok bahan baku kuliner",
    ],
    referenceDisclaimer:
      "Cerita ini adalah skenario contoh berdasarkan pola operasional kuliner banyak cabang yang sering kami bahas dengan pemilik usaha. Entitas bersifat fiktif dan tanpa mengarang angka hasil klien.",
    technologies: ["Kasir Cabang", "Stok Bahan Baku", "Dapur Pusat"],
    screenshots: [
      {
        src: "/images/showcase/pos-floor-layout.webp",
        alt: "Tampilan kasir dan denah meja outlet kuliner",
        caption: "Layar kasir dan pengaturan meja yang cepat dipakai saat jam ramai.",
        width: 1600,
        height: 900,
      },
      {
        src: "/images/industries/fnb-hero.webp",
        alt: "Ilustrasi operasional restoran dan kontrol bahan baku cabang",
        caption: "Penjualan di kasir langsung tersambung ke pemakaian bahan baku cabang.",
        width: 1000,
        height: 624,
      },
      {
        src: "/images/industries/fnb-scene-1.webp",
        alt: "Pencatatan resep bahan baku dan selisih stok dapur",
        caption: "Perbandingan pemakaian bahan menurut resep dengan hasil hitung stok dapur.",
        width: 1000,
        height: 624,
      },
    ],
    faqs: [
      {
        question: "Apa bedanya punya kasir buatan sendiri dibanding sewa aplikasi kasir bulanan per cabang?",
        answer:
          "Kalau sewa aplikasi jadi, makin banyak cabang dan fitur tambahan seperti resep atau dapur pusat, biayanya makin membengkak tiap bulan. Dengan sistem milik sendiri, tidak ada biaya tambahan per cabang baru dan alurnya persis mengikuti cara kerja dapur Anda.",
      },
      {
        question: "Kalau dapur pusat bikin bumbu dasar atau adonan sendiri, apakah bisa dicatat?",
        answer:
          "Bisa. Bahan mentah yang dimasak menjadi bumbu dasar di dapur pusat dicatat dulu hasil jadinya, lalu dikirim ke cabang sebagai bahan siap pakai.",
      },
    ],
  },
  {
    slug: "sistem-purchase-requisition-approval-bertingkat",
    kind: "reference",
    kindLabel: "Skenario Referensi",
    category: "workflow-internal",
    categoryLabel: "Alur Kerja & Approval",
    industrySlug: "manufaktur",
    industryName: "Manufaktur",
    clientLabel: "Contoh Usaha: Pabrik & Perusahaan Skala Menengah",
    primaryKeyword: "sistem purchase requisition approval bertingkat",
    title: "Aplikasi Pengajuan Belanja dan Persetujuan Atasan",
    shortTitle: "Pengajuan Belanja & Approval",
    summary:
      "Cerita contoh cara mengganti pengajuan belanja lewat WhatsApp dan formulir kertas menjadi satu tempat yang langsung mengecek sisa anggaran divisi sebelum pesanan ke supplier terbit.",
    metaTitle: "Aplikasi Pengajuan Belanja & Persetujuan Bertingkat",
    metaDescription:
      "Skenario referensi aplikasi pengajuan pembelian internal dan persetujuan atasan bertingkat dengan cek sisa anggaran divisi sebelum PO terbit.",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    keywords: [
      "sistem purchase requisition approval bertingkat",
      "aplikasi pengajuan pembelian internal",
      "kontrol anggaran divisi",
      "persetujuan belanja perusahaan",
    ],
    referenceDisclaimer:
      "Cerita ini adalah skenario contoh berdasarkan pola pengadaan internal perusahaan yang sering kami tangani. Entitas perusahaan bersifat fiktif dan tanpa mengarang angka hasil klien.",
    technologies: ["Portal Pengajuan", "Persetujuan Ponsel", "Kontrol Anggaran"],
    screenshots: [
      {
        src: "/images/industries/manufaktur-hero.webp",
        alt: "Ilustrasi alur pengajuan pembelian dan operasional pabrik",
        caption: "Pengajuan belanja dari tiap divisi masuk ke jalur persetujuan yang jelas.",
        width: 1000,
        height: 624,
      },
      {
        src: "/images/industries/manufaktur-scene-1.webp",
        alt: "Pengecekan sisa anggaran divisi sebelum pesanan terbit",
        caption: "Atasan dan bagian keuangan melihat sisa anggaran sebelum menekan setuju.",
        width: 1000,
        height: 624,
      },
      {
        src: "/images/industries/manufaktur-scene-2.webp",
        alt: "Pelacakan status barang datang dan riwayat persetujuan",
        caption: "Pelacakan pesanan sampai barang benar-benar tiba di gudang.",
        width: 1000,
        height: 624,
      },
    ],
    faqs: [
      {
        question: "Apakah aturan persetujuan bisa dibedakan antara belanja rutin dan beli mesin mahal?",
        answer:
          "Bisa. Misalnya belanja alat tulis di bawah nominal tertentu cukup disetujui kepala bagian, sedangkan beli suku cadang mahal otomatis diteruskan ke keuangan dan direktur.",
      },
      {
        question: "Kalau atasan sedang di luar kota, apakah pengajuan jadi macet?",
        answer:
          "Tidak. Atasan mendapat pemberitahuan di ponsel berisi rincian barang dan sisa anggaran, lalu bisa langsung menyetujui atau meminta revisi dari mana saja.",
      },
    ],
  },
  {
    slug: "manajemen-teknisi-lapangan-work-order",
    kind: "reference",
    kindLabel: "Skenario Referensi",
    category: "workflow-internal",
    categoryLabel: "Alur Kerja & Approval",
    industrySlug: "jasa-profesional",
    industryName: "Jasa Profesional",
    clientLabel: "Contoh Usaha: Perusahaan Jasa Servis & Perawatan Alat",
    primaryKeyword: "aplikasi manajemen teknisi lapangan",
    title: "Aplikasi Jadwal Teknisi dan Bukti Servis",
    shortTitle: "Manajemen Teknisi Lapangan",
    summary:
      "Cerita contoh aplikasi untuk usaha jasa servis AC, genset, atau alat industri agar jadwal teknisi, foto sebelum-sesudah, tanda tangan pelanggan, dan stok suku cadang di mobil servis selalu cocok.",
    metaTitle: "Aplikasi Jadwal Teknisi Lapangan & Bukti Servis",
    metaDescription:
      "Skenario referensi aplikasi jadwal teknisi lapangan dengan daftar cek pekerjaan, foto sebelum-sesudah, tanda tangan pelanggan, dan stok sparepart.",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    keywords: [
      "aplikasi manajemen teknisi lapangan",
      "aplikasi jadwal servis teknisi",
      "stok sparepart mobil servis",
      "berita acara servis digital",
    ],
    referenceDisclaimer:
      "Cerita ini adalah skenario contoh berdasarkan pola kerja tim teknisi lapangan yang sering kami temui. Entitas usaha bersifat fiktif dan tanpa mengarang angka hasil klien.",
    technologies: ["Jadwal Kantor", "Aplikasi Teknisi", "Berita Acara PDF"],
    screenshots: [
      {
        src: "/images/industries/jasa-profesional-hero.webp",
        alt: "Ilustrasi pengaturan jadwal dan pembagian tugas teknisi lapangan",
        caption: "Papan jadwal harian untuk membagi tugas teknisi sesuai area dan keahlian.",
        width: 1000,
        height: 624,
      },
      {
        src: "/images/industries/jasa-profesional-scene-1.webp",
        alt: "Pengisian daftar cek servis dan foto bukti pekerjaan teknisi",
        caption: "Teknisi mengisi daftar cek, ambil foto hasil kerja, dan minta tanda tangan di layar.",
        width: 1000,
        height: 624,
      },
      {
        src: "/images/showcase/visit-planner-map.webp",
        alt: "Peta sebaran lokasi kunjungan teknisi lapangan",
        caption: "Peta lokasi pelanggan dan riwayat perawatan setiap unit mesin.",
        width: 1600,
        height: 900,
      },
    ],
    faqs: [
      {
        question: "Kalau teknisi kerja di ruang mesin bawah tanah yang sinyalnya susah, bagaimana?",
        answer:
          "Formulir bisa dirancang agar catatan dan foto tersimpan dulu di HP teknisi, lalu otomatis terkirim begitu teknisi keluar ke area yang ada sinyalnya.",
      },
      {
        question: "Bisakah riwayat servis dicatat per nomor seri mesin pelanggan?",
        answer:
          "Bisa. Jadi setiap kali ada keluhan, admin langsung tahu kapan mesin itu terakhir diservis, suku cadang apa yang diganti, dan apakah masih dalam masa garansi.",
      },
    ],
  },
  {
    slug: "dashboard-laporan-harian-multi-cabang",
    kind: "reference",
    kindLabel: "Skenario Referensi",
    category: "operations-pos",
    categoryLabel: "Operasional & POS",
    industrySlug: "retail",
    industryName: "Retail",
    clientLabel: "Contoh Usaha: Jaringan Bisnis 20+ Cabang",
    primaryKeyword: "dashboard laporan harian multi cabang",
    title: "Laporan Harian Banyak Cabang Tanpa Rekap Excel",
    shortTitle: "Laporan Harian Multi-Cabang",
    summary:
      "Cerita contoh portal laporan tutup toko untuk jaringan puluhan cabang yang mengganti kirim file Excel lewat grup chat menjadi form rapi, rekap otomatis, dan pengingat cabang yang belum lapor.",
    metaTitle: "Dashboard Laporan Harian Banyak Cabang Tanpa Excel",
    metaDescription:
      "Skenario referensi portal laporan harian untuk usaha puluhan cabang yang menggantikan kirim file Excel di grup chat menjadi rekap otomatis tiap pagi.",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    keywords: [
      "dashboard laporan harian multi cabang",
      "aplikasi laporan tutup toko cabang",
      "pengganti laporan Excel banyak cabang",
      "pantau operasional banyak outlet",
    ],
    referenceDisclaimer:
      "Cerita ini adalah skenario contoh berdasarkan pola operasional bisnis banyak cabang yang sering berkonsultasi dengan kami. Entitas bersifat fiktif dan tanpa mengarang angka hasil klien.",
    technologies: ["Portal Cabang", "Rekap Otomatis", "Notifikasi Pengingat"],
    screenshots: [
      {
        src: "/images/showcase/sales-overview-analytics.webp",
        alt: "Ringkasan laporan harian seluruh cabang di satu layar",
        caption: "Satu layar ringkasan untuk melihat capaian seluruh cabang setiap pagi.",
        width: 1600,
        height: 900,
      },
      {
        src: "/images/industries/retail-hero.webp",
        alt: "Ilustrasi pemantauan operasional toko retail banyak cabang",
        caption: "Pemantauan setoran tunai, non-tunai, dan selisih kas per gerai.",
        width: 1000,
        height: 624,
      },
      {
        src: "/images/industries/retail-scene-1.webp",
        alt: "Pengisian laporan tutup kasir oleh kepala cabang",
        caption: "Form tutup shift yang langsung mengecek kecocokan angka sebelum dikirim.",
        width: 1000,
        height: 624,
      },
    ],
    faqs: [
      {
        question: "Kalau format laporan cabang besar dan booth kecil agak berbeda, apakah bisa diatur?",
        answer:
          "Bisa. Kolom isian bisa dibedakan per jenis cabang, sementara angka utamanya seperti omzet, setoran, dan biaya harian tetap masuk ke rekap pusat yang sama.",
      },
      {
        question: "Kalau cabang sudah punya aplikasi kasir sendiri, apakah harus ganti kasir dulu?",
        answer:
          "Tidak harus. Angka penjualan dari kasir lama bisa tetap dipakai atau diunggah singkat, sedangkan bukti setoran, pengeluaran harian, dan catatan kendala diisi lewat portal ini.",
      },
    ],
  },
];

export function isValidCaseStudySlug(slug: string): slug is CaseStudySlug {
  return CASE_STUDY_SLUGS.includes(slug as CaseStudySlug);
}

export function getCaseStudyBySlug(slug: CaseStudySlug): CaseStudyData {
  const found = CASE_STUDIES.find((item) => item.slug === slug);
  return found ?? CASE_STUDIES[0];
}

export function getRelatedCaseStudies(
  currentSlug: CaseStudySlug,
  limit = 3
): ReadonlyArray<CaseStudyData> {
  const current = getCaseStudyBySlug(currentSlug);
  const others = CASE_STUDIES.filter((item) => item.slug !== currentSlug);
  const sameCategory = others.filter((item) => item.category === current.category);
  const remaining = others.filter((item) => item.category !== current.category);
  return [...sameCategory, ...remaining].slice(0, limit);
}
