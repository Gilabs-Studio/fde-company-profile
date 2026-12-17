import type {
  BlogCategory,
  BlogPostMeta,
  BlogSlug,
} from "../types/blog.types";

export const BLOG_CATEGORIES: ReadonlyArray<{
  id: BlogCategory;
  label: string;
}> = [
  { id: "all", label: "Semua Artikel" },
  { id: "news", label: "Berita" },
  { id: "engineering", label: "Engineering" },
  { id: "business-systems", label: "Business Systems" },
];

export const BLOG_SLUGS: ReadonlyArray<BlogSlug> = [
  "hercules-ai-app-builder-vs-software-custom-bisnis",
  "ai-app-builder-vs-daas-indonesia",
  "xqc-vibe-coding-brutal-pelajaran-software-bisnis",
  "mengenal-forward-deployed-engineer-indonesia",
  "jasa-fde-vs-software-house-indonesia",
  "jasa-forward-development-indonesia-panduan-bisnis",
  "cara-kerja-fde-untuk-perusahaan-non-tech",
  "rekrut-developer-in-house-vs-daas-indonesia",
  "mengapa-ai-generated-apps-butuh-engineer",
];

export const BLOG_POSTS: ReadonlyArray<BlogPostMeta> = [
  {
    slug: "hercules-ai-app-builder-vs-software-custom-bisnis",
    title: "Hercules AI App Builder vs Software Custom untuk Bisnis Indonesia",
    summary:
      "Ulasan objektif tentang keunggulan Hercules AI app builder untuk prototipe cepat, 4 risiko nyata bagi operasional bisnis di Indonesia, serta perbandingan praktisnya dengan pengembangan software custom bersama tim FDE GiLabs.",
    metaTitle: "Hercules AI App Builder untuk Bisnis Indonesia",
    metaDescription:
      "Review objektif Hercules AI app builder untuk bisnis Indonesia: fitur, biaya, 4 risiko operasional, dan kapan software custom lebih tepat.",
    primaryKeyword: "hercules ai app builder untuk bisnis indonesia",
    keywords: [
      "hercules ai app builder untuk bisnis indonesia",
      "hercules ai app builder",
      "zeus ai labs hercules",
      "vibe coding bisnis indonesia",
      "software custom vs ai app builder",
      "forward deployed engineer indonesia",
    ],
    category: "engineering",
    categoryLabel: "Engineering",
    author: "Tim Engineering GiLabs",
    publishedAt: "2026-12-17",
    updatedAt: "2026-12-17",
    coverImage: "/images/og-image.webp",
    coverImageAlt:
      "Perbandingan Hercules AI app builder dan software custom self-hosted bersama tim FDE GiLabs untuk bisnis Indonesia",
    faqs: [
      {
        question:
          "Apakah kode aplikasi dari Hercules AI bisa dipindahkan ke server sendiri?",
        answer:
          "Paket berbayar Hercules menyediakan fitur unduh source code (.tar.gz) dan database (JSONL), tetapi tidak mendukung hosting eksternal karena aplikasinya bergantung pada Convex dan primitif internal Hercules. Memindahkannya ke server sendiri memerlukan pembangunan ulang fondasi infrastruktur.",
      },
      {
        question:
          "Apakah data bisnis di paket Pro dan Business Hercules aman dari pelatihan AI?",
        answer:
          "Pada paket self-serve (Free, Pro, dan Business), data yang masuk dapat dipakai untuk melatih model AI. Fitur Privacy Mode baru tersedia pada paket Enterprise, dan sebagian klaim kepatuhannya bersifat self-attested.",
      },
      {
        question:
          "Kapan bisnis di Indonesia sebaiknya beralih dari Hercules ke software custom?",
        answer:
          "Software custom bersama tim FDE lebih tepat saat aplikasi mulai mengelola data sensitif, stok, arus kas, mode offline-first, perangkat lokal, atau butuh integrasi dengan Accurate, Jurnal, SAP, QRIS (Xendit/Midtrans), Faktur Pajak/Coretax, BPJS, dan WhatsApp Business.",
      },
    ],
    relatedLinks: [
      {
        href: "/blog/ai-app-builder-vs-daas-indonesia",
        label: "AI App Builder vs Developer as a Service",
        description:
          "Matriks keputusan memilih AI app builder DIY atau langganan tim FDE DaaS untuk operasional bisnis.",
      },
      {
        href: "/kalkulator-biaya-software",
        label: "Kalkulator Biaya Software Bisnis",
        description:
          "Bandingkan estimasi biaya in-house, software house proyekan, dan langganan DaaS GiLabs.",
      },
      {
        href: "/pricing",
        label: "Lihat Paket Langganan GiLabs",
        description:
          "Mulai Rp4.500.000/bulan dengan 100% kepemilikan source code dan server self-hosted milik perusahaan Anda.",
      },
    ],
  },
  {
    slug: "ai-app-builder-vs-daas-indonesia",
    title: "AI App Builder vs Developer as a Service untuk Bisnis Indonesia",
    summary:
      "Bandingkan biaya, kepemilikan kode, privasi data, dan integrasi lokal antara AI app builder DIY dan langganan Developer as a Service (FDE) di Indonesia.",
    metaTitle: "AI App Builder vs Developer as a Service Indonesia",
    metaDescription:
      "Panduan memilih AI app builder ($25-$199/bln) atau Developer as a Service mulai Rp4,5jt/bln untuk bisnis Indonesia, lengkap matriks keputusan.",
    primaryKeyword: "ai app builder vs developer as a service",
    keywords: [
      "ai app builder vs developer as a service",
      "ai app builder indonesia",
      "developer as a service indonesia",
      "vendor lock-in ai app builder",
      "forward deployed engineer indonesia",
    ],
    category: "business-systems",
    categoryLabel: "Business Systems",
    author: "Tim Engineering GiLabs",
    publishedAt: "2026-12-17",
    updatedAt: "2026-12-17",
    coverImage: "/images/og-image.webp",
    coverImageAlt:
      "Matriks perbandingan AI app builder DIY dengan langganan Developer as a Service GiLabs untuk perusahaan Indonesia",
    faqs: [
      {
        question:
          "Kapan bisnis cukup memakai AI app builder daripada berlangganan Developer as a Service?",
        answer:
          "AI app builder cukup untuk validasi ide awal, halaman promosi, atau alat catat internal bagi 2-5 pengguna tanpa data sensitif. Begitu aplikasi memegang stok gudang, kas cabang, atau integrasi lokal seperti QRIS dan Faktur Pajak, langganan Developer as a Service berbasis FDE lebih aman untuk jangka panjang.",
      },
      {
        question:
          "Apakah aplikasi yang terlanjur dibuat di AI app builder harus dibuang saat pindah ke DaaS?",
        answer:
          "Tidak. Aplikasi AI yang sudah berjalan justru menjadi acuan layar dan alur kerja paling jelas bagi Forward Deployed Engineer untuk membangun ulang sistem di repositori serta server perusahaan Anda secara bertahap dalam 1-7 hari kerja* per tugas.",
      },
      {
        question:
          "Berapa perbandingan biaya bulanan AI app builder dengan GiLabs DaaS?",
        answer:
          "AI app builder umumnya mulai dari $25 hingga $199 per bulan ditambah kredit pemakaian yang naik saat revisi atau trafik bertambah. GiLabs DaaS memakai tarif tetap Rupiah mulai Rp4.500.000/bulan (Starter), Rp8.000.000/bulan (Growth), dan Rp14.000.000/bulan (Scale) dengan 100% kepemilikan source code dan server self-hosted.",
      },
    ],
    relatedLinks: [
      {
        href: "/blog/hercules-ai-app-builder-vs-software-custom-bisnis",
        label: "Review Hercules AI App Builder untuk Bisnis",
        description:
          "Bedah fitur, biaya tersembunyi, dan 4 risiko nyata Hercules bagi operasional bisnis Indonesia.",
      },
      {
        href: "/daas-indonesia",
        label: "Layanan DaaS Indonesia",
        description:
          "Kenali skema langganan Developer as a Service GiLabs untuk membangun sistem internal tanpa lock-in.",
      },
      {
        href: "/pricing",
        label: "Daftar Paket & Harga GiLabs",
        description:
          "Pilih kapasitas Starter, Growth, atau Scale sesuai kecepatan rilis yang dibutuhkan tim Anda.",
      },
    ],
  },
  {
    slug: "xqc-vibe-coding-brutal-pelajaran-software-bisnis",
    title: "Drama Vibe Coding xQc dan Pelajaran Mahal untuk Software Bisnis",
    summary:
      "Streamer xQc viral setelah menjalankan maraton vibe coding game memakai agen AI hingga tagihan membengkak, alur kacau, dan penuh bug. Ini pelajaran praktisnya untuk pemilik bisnis.",
    metaTitle: "Drama Vibe Coding xQc: Pelajaran Mahal Software Bisnis",
    metaDescription:
      "Streamer xQc viral karena maraton vibe coding game pakai agen AI hingga tagihan membengkak dan penuh bug. Ini pelajaran pentingnya untuk pemilik bisnis.",
    primaryKeyword: "xqc vibe coding pelajaran software bisnis",
    keywords: [
      "xqc vibe coding",
      "vibe coding brutal",
      "risiko vibe coding bisnis",
      "agen ai coding",
      "forward deployed engineer indonesia",
    ],
    category: "news",
    categoryLabel: "Berita",
    author: "Tim Engineering GiLabs",
    publishedAt: "2026-12-15",
    updatedAt: "2026-12-15",
    coverImage:
      "https://media.gilabs.id/gilabs-media/fde-company-profile/xqc-vibe-coding-live-2026.webp",
    coverImageAlt:
      "xQc saat siaran langsung vibe coding game Roblox menggunakan Claude Code",
    coverCaption:
      "xQc saat siaran langsung eksperimen vibe coding game Roblox memakai Claude Code. Sumber: YouTube @xQcOW.",
    faqs: [
      {
        question: "Apa yang sebenarnya terjadi pada siaran vibe coding xQc?",
        answer:
          "Pada Desember 2026, streamer Felix xQc Lengyel mencoba membuat game dari nol di Roblox Studio hingga Unreal Engine 5 hanya dengan perintah suara dan kawanan agen AI tanpa menulis kode manual. Eksperimennya viral karena biaya pemakaian API melonjak hingga ribuan dolar, muncul bangunan acak yang tidak diminta, dan siklus perbaikan bug berulang.",
      },
      {
        question: "Apakah artinya alat AI coding tidak berguna untuk bisnis?",
        answer:
          "Alat AI sangat membantu untuk membuat draf awal, mempercepat pekerjaan berulang, dan menguji ide secara cepat. Masalah muncul ketika AI dibiarkan berjalan tanpa arsitektur yang jelas, tanpa batas biaya, dan tanpa engineer yang memverifikasi keamanan serta alur data bisnis.",
      },
      {
        question: "Bagaimana bisnis bisa mendapatkan kecepatan modern tanpa risiko vibe coding?",
        answer:
          "Perusahaan bisa memakai layanan Forward Deployed Engineer (FDE) berlangganan seperti GiLabs mulai Rp4.500.000/bulan. Tim engineer manusia tetap mengendalikan rancangan sistem, keamanan, dan kualitas rilis bertahap 1-7 hari kerja per tugas* dengan 100% kode menjadi milik perusahaan.",
      },
    ],
    relatedLinks: [
      {
        href: "/signup",
        label: "Daftar & Mulai Bersama Tim FDE GiLabs",
        description:
          "Satu langganan bulanan tetap mulai Rp4,5jt/bln tanpa kejutan tagihan token dan 100% kepemilikan kode.",
      },
      {
        href: "/fde-indonesia",
        label: "Pelajari Layanan FDE Indonesia",
        description:
          "Lihat bagaimana Forward Deployed Engineer GiLabs merapikan alur operasional menjadi software siap pakai.",
      },
      {
        href: "/kalkulator-biaya-software",
        label: "Hitung Estimasi Biaya Software",
        description:
          "Bandingkan biaya langganan GiLabs dengan rekrut tim internal atau proyek software house.",
      },
    ],
  },
  {
    slug: "mengenal-forward-deployed-engineer-indonesia",
    title: "Mengenal Forward Deployed Engineer (FDE) di Indonesia dan Kapan Bisnis Membutuhkannya",
    summary:
      "Pelajari peran Forward Deployed Engineer di Indonesia, cara kerjanya bersama tim lapangan, perbedaannya dengan engineer biasa, dan kapan model ini tepat untuk operasional bisnis Anda.",
    metaTitle: "Mengenal Forward Deployed Engineer (FDE) di Indonesia",
    metaDescription:
      "Panduan lengkap peran Forward Deployed Engineer di Indonesia, alur kerja lapangan, bedanya dengan engineer biasa, dan kapan bisnis membutuhkannya.",
    primaryKeyword: "apa itu forward deployed engineer indonesia",
    keywords: [
      "apa itu forward deployed engineer indonesia",
      "forward deployed engineer indonesia",
      "jasa fde indonesia",
      "tim engineering tersemat",
      "sistem internal bisnis indonesia",
    ],
    category: "engineering",
    categoryLabel: "Engineering",
    author: "Tim Engineering GiLabs",
    publishedAt: "2026-12-14",
    updatedAt: "2026-12-14",
    coverImage: "/images/og-image.webp",
    coverImageAlt:
      "Ilustrasi peran Forward Deployed Engineer GiLabs dalam membangun sistem operasional bisnis di Indonesia",
    faqs: [
      {
        question: "Apa perbedaan utama Forward Deployed Engineer dengan engineer konvensional?",
        answer:
          "Engineer konvensional umumnya bekerja jauh dari pengguna akhir dan menunggu dokumen kebutuhan yang panjang. Forward Deployed Engineer terjun langsung memahami alur kerja tim operasional, lalu merilis perbaikan sistem secara bertahap setiap minggu.",
      },
      {
        question: "Apakah perusahaan skala menengah di Indonesia sudah cocok memakai FDE?",
        answer:
          "Cocok, terutama jika bisnis sudah punya beberapa cabang, gudang, atau proses persetujuan yang mulai kewalahan ditangani dengan spreadsheet dan pesan grup harian.",
      },
      {
        question: "Apakah sistem yang dibangun oleh FDE tetap menjadi milik perusahaan kami?",
        answer:
          "Ya. Di GiLabs, seluruh sistem dan data yang dibangun sepenuhnya menjadi hak milik perusahaan Anda tanpa biaya sewa per pengguna atau ketergantungan pada vendor.",
      },
    ],
    relatedLinks: [
      {
        href: "/fde-indonesia",
        label: "Layanan FDE Indonesia",
        description:
          "Lihat skema langganan bulanan Forward Deployed Engineer GiLabs untuk sistem operasional bisnis.",
      },
      {
        href: "/daas-indonesia",
        label: "Layanan DaaS Indonesia",
        description:
          "Pelajari bagaimana Development as a Service membantu tim bisnis merilis fitur rutin tanpa rekrutmen panjang.",
      },
      {
        href: "/kalkulator-biaya-software",
        label: "Kalkulator Biaya Software",
        description:
          "Hitung perbandingan biaya tim in-house, proyek lepas, dan langganan bulanan secara transparan.",
      },
    ],
  },
  {
    slug: "jasa-fde-vs-software-house-indonesia",
    title: "Jasa FDE vs Software House di Indonesia: Panduan Memilih untuk Operasional Bisnis",
    summary:
      "Bandingkan layanan Forward Deployed Engineer berlangganan dan software house berbasis proyek di Indonesia dari sisi struktur biaya, kecepatan rilis, alur komunikasi, dan kepemilikan sistem.",
    metaTitle: "Jasa FDE vs Software House di Indonesia: Panduan Memilih",
    metaDescription:
      "Bandingkan jasa Forward Deployed Engineer (FDE) dan software house proyekan di Indonesia dari sisi biaya, komunikasi, kecepatan rilis, dan hak kode.",
    primaryKeyword: "jasa fde vs software house indonesia",
    keywords: [
      "jasa fde vs software house indonesia",
      "perbandingan fde dan software house",
      "jasa forward deployed engineer indonesia",
      "biaya software house indonesia",
      "langganan pengembangan software bisnis",
    ],
    category: "business-systems",
    categoryLabel: "Business Systems",
    author: "Tim Engineering GiLabs",
    publishedAt: "2026-12-14",
    updatedAt: "2026-12-14",
    coverImage: "/images/og-image.webp",
    coverImageAlt:
      "Perbandingan layanan Forward Deployed Engineer dan software house di Indonesia oleh GiLabs",
    faqs: [
      {
        question: "Kapan sebaiknya memilih software house proyekan dibanding jasa FDE?",
        answer:
          "Software house proyekan cocok bila ruang lingkup sudah pasti sejak hari pertama dan jarang berubah, misalnya situs profil perusahaan sekali jadi. Jika alur operasional terus berkembang, jasa FDE lebih aman dari pembengkakan biaya tambahan.",
      },
      {
        question: "Mengapa biaya jasa FDE bulanan sering lebih terprediksi daripada proyek borongan?",
        answer:
          "Pada proyek borongan, perubahan kebutuhan di tengah jalan biasanya memicu biaya tambahan yang sulit ditebak. Pada model FDE bulanan, biaya tetap setiap bulan dan prioritas tugas bisa disesuaikan langsung mengikuti kebutuhan lapangan.",
      },
      {
        question: "Bagaimana hak kepemilikan sistem jika kami berhenti berlangganan jasa FDE?",
        answer:
          "Seluruh hasil pekerjaan, data operasional, dan akses sistem yang sudah dibangun tetap menjadi milik penuh perusahaan Anda sehingga tim tetap bisa mengoperasikannya kapan saja.",
      },
    ],
    relatedLinks: [
      {
        href: "/fde-indonesia",
        label: "Layanan FDE Indonesia",
        description:
          "Pelajari alur kerja dan kapasitas paket Forward Deployed Engineer dari GiLabs.",
      },
      {
        href: "/kalkulator-biaya-software",
        label: "Kalkulator Biaya Software",
        description:
          "Simulasikan anggaran tahunan antara rekrut tim sendiri, proyek borongan, dan langganan bulanan.",
      },
      {
        href: "/pricing",
        label: "Harga Paket Langganan",
        description:
          "Bandingkan paket Starter, Growth, dan Scale sesuai jumlah tugas aktif yang dibutuhkan tim Anda.",
      },
    ],
  },
  {
    slug: "jasa-forward-development-indonesia-panduan-bisnis",
    title:
      "Jasa Forward Development di Indonesia: Panduan Lengkap untuk Pemilik Bisnis",
    summary:
      "Pelajari cara kerja jasa forward development di Indonesia, perbedaan dengan pengembangan proyek konvensional, estimasi biaya, dan langkah memulai untuk operasional bisnis Anda.",
    metaTitle: "Jasa Forward Development Indonesia: Panduan untuk Bisnis",
    metaDescription:
      "Panduan lengkap jasa forward development di Indonesia untuk bisnis: cara kerja di lapangan, perbandingan biaya, alur rilis mingguan, dan cara memulainya.",
    primaryKeyword: "jasa forward development indonesia",
    keywords: [
      "jasa forward development indonesia",
      "forward development bisnis indonesia",
      "jasa forward deployed engineer",
      "pengembangan sistem operasional bisnis",
      "langganan software bisnis indonesia",
    ],
    category: "engineering",
    categoryLabel: "Engineering",
    author: "Tim Engineering GiLabs",
    publishedAt: "2026-12-14",
    updatedAt: "2026-12-14",
    coverImage: "/images/og-image.webp",
    coverImageAlt:
      "Panduan jasa forward development GiLabs untuk membangun sistem operasional bisnis di Indonesia",
    faqs: [
      {
        question: "Apa yang dimaksud dengan jasa forward development?",
        answer:
          "Jasa forward development adalah layanan pengembangan sistem di mana tim teknis bekerja langsung bersama tim operasional Anda. Solusi dirancang dari masalah nyata di lapangan dan dirilis bertahap setiap minggu.",
      },
      {
        question:
          "Berapa lama sampai sistem pertama bisa dipakai oleh tim kami?",
        answer:
          "Versi awal yang sudah bisa dipakai untuk satu alur kerja prioritas umumnya selesai dalam satu hingga dua minggu pertama, lalu terus disempurnakan mengikuti masukan pengguna di lapangan.",
      },
      {
        question:
          "Apakah perusahaan kami perlu menyiapkan dokumen spesifikasi teknis yang rumit sebelum mulai?",
        answer:
          "Tidak perlu. Cukup ceritakan proses kerja yang paling sering menghambat tim saat ini, lalu tim kami membantu memetakan alur, prioritas fitur, dan jadwal rilisnya bersama Anda.",
      },
    ],
    relatedLinks: [
      {
        href: "/fde-indonesia",
        label: "Layanan FDE Indonesia",
        description:
          "Pelajari skema langganan Forward Deployed Engineer GiLabs untuk membangun sistem operasional bisnis.",
      },
      {
        href: "/kalkulator-biaya-software",
        label: "Kalkulator Biaya Software",
        description:
          "Simulasikan perbandingan anggaran antara rekrut tim sendiri, proyek borongan, dan langganan bulanan.",
      },
      {
        href: "/cara-kerja",
        label: "Cara Kerja GiLabs",
        description:
          "Lihat alur kerja mingguan dari pemetaan masalah lapangan hingga sistem dipakai tim operasional.",
      },
    ],
  },
  {
    slug: "cara-kerja-fde-untuk-perusahaan-non-tech",
    title:
      "Cara Kerja Forward Deployed Engineer di Perusahaan Non-Tech Indonesia",
    summary:
      "Lihat bagaimana Forward Deployed Engineer bekerja di perusahaan distribusi, manufaktur, logistik, dan retail tanpa mewajibkan Anda memiliki divisi IT internal terlebih dahulu.",
    metaTitle: "Cara Kerja FDE di Perusahaan Non-Tech Indonesia",
    metaDescription:
      "Pelajari cara kerja Forward Deployed Engineer di perusahaan non-tech Indonesia, dari pemetaan proses lapangan hingga rilis sistem mingguan tanpa divisi IT.",
    primaryKeyword:
      "cara kerja forward deployed engineer di perusahaan non tech",
    keywords: [
      "cara kerja forward deployed engineer di perusahaan non tech",
      "fde perusahaan non tech indonesia",
      "sistem operasional manufaktur dan distribusi",
      "digitalisasi bisnis tanpa tim it",
      "otomasi operasional cabang",
    ],
    category: "business-systems",
    categoryLabel: "Business Systems",
    author: "Tim Engineering GiLabs",
    publishedAt: "2026-12-14",
    updatedAt: "2026-12-14",
    coverImage: "/images/og-image.webp",
    coverImageAlt:
      "Alur kerja Forward Deployed Engineer GiLabs bersama tim operasional perusahaan non-tech di Indonesia",
    faqs: [
      {
        question:
          "Apakah perusahaan tanpa tim IT internal bisa memakai layanan FDE?",
        answer:
          "Bisa. Model FDE justru dirancang untuk perusahaan non-tech yang ingin merapikan operasional tanpa harus merekrut manajer proyek atau kepala teknologi terlebih dahulu.",
      },
      {
        question:
          "Bagaimana komunikasi harian jika tim operasional kami tidak terbiasa dengan istilah teknis?",
        answer:
          "Semua diskusi dilakukan dengan bahasa operasional sehari-hari, seperti alur surat jalan, stok gudang, persetujuan pembelian, atau laporan penjualan. Tim FDE menerjemahkan kebutuhan tersebut menjadi sistem yang siap pakai.",
      },
      {
        question:
          "Apakah proses pengenalan sistem akan mengganggu aktivitas kerja tim lapangan?",
        answer:
          "Tidak. Sistem diperkenalkan secara bertahap mulai dari satu bagian yang paling mendesak, disertai pendampingan singkat agar tim lapangan nyaman beradaptasi tanpa menghentikan operasional harian.",
      },
    ],
    relatedLinks: [
      {
        href: "/fde-indonesia",
        label: "Layanan FDE Indonesia",
        description:
          "Ketahui bagaimana tim Forward Deployed Engineer GiLabs mendampingi operasional bisnis setiap minggu.",
      },
      {
        href: "/studi-kasus",
        label: "Studi Kasus Klien",
        description:
          "Baca contoh nyata sistem operasional yang sudah dibangun untuk distribusi, ritel, dan manufaktur.",
      },
      {
        href: "/industry",
        label: "Solusi Per Industri",
        description:
          "Temukan pola sistem bisnis yang relevan untuk sektor distribusi, logistik, manufaktur, dan layanan.",
      },
    ],
  },
  {
    slug: "rekrut-developer-in-house-vs-daas-indonesia",
    title:
      "Rekrut Developer In-House vs DaaS di Indonesia: Perbandingan Biaya dan Kecepatan",
    summary:
      "Bandingkan biaya penuh merekrut tim developer internal di Indonesia dengan model Development as a Service (DaaS), termasuk waktu rekrutmen, risiko pergantian karyawan, dan hasil kerja bulanan.",
    metaTitle: "Rekrut Developer In-House vs DaaS di Indonesia",
    metaDescription:
      "Bandingkan biaya rekrut developer in-house vs Development as a Service (DaaS) di Indonesia, mulai dari gaji, THR, waktu onboarding, hingga kecepatan rilis.",
    primaryKeyword: "rekrut developer in house vs daas indonesia",
    keywords: [
      "rekrut developer in house vs daas indonesia",
      "biaya rekrut developer indonesia",
      "development as a service indonesia",
      "perbandingan tim in house dan daas",
      "langganan tim engineering bisnis",
    ],
    category: "business-systems",
    categoryLabel: "Business Systems",
    author: "Tim Engineering GiLabs",
    publishedAt: "2026-12-14",
    updatedAt: "2026-12-14",
    coverImage: "/images/og-image.webp",
    coverImageAlt:
      "Perbandingan biaya rekrut developer internal dan layanan DaaS GiLabs untuk bisnis di Indonesia",
    faqs: [
      {
        question:
          "Biaya tersembunyi apa yang sering terlewat saat merekrut developer in-house?",
        answer:
          "Selain gaji bulanan, perusahaan perlu menghitung biaya rekrutmen, tunjangan wajib seperti BPJS dan THR, perangkat kerja, waktu adaptasi dua hingga tiga bulan, serta risiko kehilangan pengetahuan jika karyawan mengundurkan diri.",
      },
      {
        question:
          "Kapan perusahaan sebaiknya tetap merekrut tim in-house sendiri?",
        answer:
          "Tim in-house lebih tepat ketika teknologi adalah produk utama yang Anda jual setiap hari dan Anda sudah punya pemimpin teknis berpengalaman untuk membimbing tim tersebut.",
      },
      {
        question:
          "Bisakah kami mulai dengan DaaS lalu beralih ke tim internal di kemudian hari?",
        answer:
          "Bisa. Karena seluruh sistem, data, dan dokumentasi menjadi milik penuh perusahaan Anda, proses serah terima ke tim internal di masa depan dapat dilakukan dengan rapi kapan pun bisnis siap.",
      },
    ],
    relatedLinks: [
      {
        href: "/kalkulator-biaya-software",
        label: "Kalkulator Biaya Software",
        description:
          "Hitung langsung perbandingan biaya tahunan tim internal dan langganan bulanan sesuai skala bisnis Anda.",
      },
      {
        href: "/daas-indonesia",
        label: "Layanan DaaS Indonesia",
        description:
          "Pelajari bagaimana Development as a Service menghadirkan kapasitas engineering siap pakai setiap bulan.",
      },
      {
        href: "/pricing",
        label: "Harga Paket Langganan",
        description:
          "Lihat pilihan paket bulanan GiLabs yang transparan tanpa biaya tersembunyi.",
      },
    ],
  },
  {
    slug: "mengapa-ai-generated-apps-butuh-engineer",
    title:
      "Mengapa Aplikasi Hasil AI dan Vibe Coding Tetap Butuh Engineer untuk Operasional Bisnis",
    summary:
      "Kenali risiko tersembunyi aplikasi bisnis buatan AI tanpa pendampingan engineer, mulai dari kebocoran data pelanggan, kesalahan perhitungan transaksi, hingga sistem yang sulit dikembangkan.",
    metaTitle: "Mengapa Aplikasi Hasil AI Tetap Butuh Engineer Bisnis",
    metaDescription:
      "Pahami risiko aplikasi bisnis hasil AI dan vibe coding tanpa engineer: keamanan data, akurasi transaksi, dan cara merapikannya agar siap dipakai tim nyata.",
    primaryKeyword: "risiko aplikasi hasil vibe coding tanpa engineer",
    keywords: [
      "risiko aplikasi hasil vibe coding tanpa engineer",
      "aplikasi ai butuh engineer",
      "keamanan aplikasi buatan ai",
      "perbaikan sistem hasil vibe coding",
      "forward deployed engineer untuk aplikasi ai",
    ],
    category: "engineering",
    categoryLabel: "Engineering",
    author: "Tim Engineering GiLabs",
    publishedAt: "2026-12-14",
    updatedAt: "2026-12-17",
    coverImage: "/images/og-image.webp",
    coverImageAlt:
      "Ilustrasi pengamanan dan penyempurnaan aplikasi hasil AI oleh tim engineer GiLabs untuk operasional bisnis",
    faqs: [
      {
        question:
          "Apakah aplikasi buatan AI sama sekali tidak boleh dipakai di perusahaan?",
        answer:
          "Boleh untuk uji coba ide cepat atau contoh tampilan awal. Namun sebelum dipakai mengelola transaksi nyata, stok, atau data pelanggan, sistem tersebut perlu diperiksa dan diperkuat oleh engineer berpengalaman.",
      },
      {
        question:
          "Apa risiko terbesar jika aplikasi hasil vibe coding langsung dipakai banyak karyawan?",
        answer:
          "Risiko paling umum adalah celah hak akses yang membuat data sensitif terbuka, kesalahan hitung saat beberapa orang menginput bersamaan, serta perbaikan satu bagian yang tanpa sengaja merusak fitur lain.",
      },
      {
        question:
          "Bisakah GiLabs merapikan prototipe AI yang sudah telanjur kami buat?",
        answer:
          "Bisa. Tim Forward Deployed Engineer kami dapat mengaudit prototipe yang sudah ada, mengamankan data dan alur bisnisnya, lalu menjadikannya sistem operasional yang stabil dan mudah dikembangkan.",
      },
    ],
    relatedLinks: [
      {
        href: "/fde-indonesia",
        label: "Layanan FDE Indonesia",
        description:
          "Kenali bagaimana Forward Deployed Engineer mengubah prototipe menjadi sistem operasional yang aman.",
      },
      {
        href: "/daas-indonesia",
        label: "Layanan DaaS Indonesia",
        description:
          "Dapatkan pendampingan pengembangan rutin agar aplikasi bisnis tetap stabil saat tim berkembang.",
      },
      {
        href: "/cara-kerja",
        label: "Cara Kerja GiLabs",
        description:
          "Pelajari tahapan audit, perbaikan, dan rilis mingguan yang menjaga kualitas sistem Anda.",
      },
    ],
  },
];

export function isValidBlogSlug(slug: string): slug is BlogSlug {
  return BLOG_SLUGS.includes(slug as BlogSlug);
}

export function getBlogPostBySlug(slug: string): BlogPostMeta | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
