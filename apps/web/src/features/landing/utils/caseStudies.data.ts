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
  { id: "crm-ai", label: "CRM & AI" },
  { id: "operations-pos", label: "Operasional & POS" },
  { id: "education-portal", label: "Portal & Pendidikan" },
];

export const CASE_STUDY_SLUGS: ReadonlyArray<CaseStudySlug> = [
  "salesview-erp-distributor-pos-crm",
  "crm-pharmaceutical-healthcare-ai",
  "fiber-monitoring-proyek-lapangan",
  "sitama-manajemen-magang-polines",
  "erp-distribusi-multi-gudang-referensi",
  "pos-hpp-multi-outlet-fnb-referensi",
];

export const CASE_STUDIES_INDEX_FAQS: ReadonlyArray<CaseStudyFaqItem> = [
  {
    question: "Apa perbedaan Implementasi Nyata dan Skenario Referensi di halaman ini?",
    answer:
      "Studi kasus berlabel Implementasi Nyata berasal dari sistem yang benar-benar dirancang dan dibangun oleh tim GiLabs beserta tangkapan layar aplikasinya. Sementara itu, Skenario Referensi adalah cetak biru arsitektur berdasarkan pola masalah yang sering kami tangani, dengan entitas fiktif agar tidak menyinggung pihak mana pun dan tanpa mengarang metrik klien.",
  },
  {
    question: "Apakah GiLabs bisa membangun ERP, CRM, atau POS custom di luar contoh di atas?",
    answer:
      "Bisa. Seluruh sistem di GiLabs dikembangkan mengikuti alur kerja bisnis Anda, bukan memaksa tim Anda mengikuti template kaku. Anda dapat memulainya secara bertahap lewat paket berlangganan bulanan dari kantor kami di Semarang maupun secara remote untuk seluruh Indonesia.",
  },
  {
    question: "Bagaimana status kepemilikan source code setelah sistem selesai dibangun?",
    answer:
      "Seluruh kode sumber, skema database, dan aset infrastruktur 100% menjadi milik perusahaan Anda. Anda bebas mengelola, mengaudit, atau melanjutkan pengembangan di server milik Anda sendiri tanpa biaya lisensi per pengguna.",
  },
  {
    question: "Berapa lama modul awal ERP atau CRM custom bisa mulai dipakai tim?",
    answer:
      "Dengan model pengembangan berlangganan bertahap, rilis progres dilakukan setiap 2 sampai 4 hari kerja sesuai kapasitas tugas aktif pada paket Starter, Growth, atau Scale. Modul inti seperti master data, transaksi harian, atau dashboard approval biasanya dapat diuji coba secara bertahap sejak minggu-minggu awal.",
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
    clientLabel: "Platform Produk & Implementasi GiLabs (Distribusi, Retail, F&B)",
    title: "SalesView: Platform ERP, POS, CRM, dan Keuangan Multi-Gudang",
    shortTitle: "SalesView ERP & POS",
    summary:
      "Sistem ERP terintegrasi yang menyatukan pencatatan pembelian, stok multi-gudang, kasir POS omnichannel, sales pipeline lapangan, hingga jurnal akuntansi otomatis dan asisten AI dalam satu basis data.",
    metaTitle: "SalesView: Studi Kasus ERP, POS & CRM Multi-Gudang",
    metaDescription:
      "Studi kasus pengembangan platform ERP, POS, CRM, dan akuntansi multi-gudang SalesView dengan auto-journal, laporan laba rugi, dan AI Business Co-Pilot.",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    keywords: [
      "jasa pembuatan ERP custom Indonesia",
      "software ERP distributor multi-gudang",
      "SalesView GiLabs",
      "sistem kasir POS dan akuntansi otomatis",
      "software house Semarang",
    ],
    businessContext:
      "Perusahaan distribusi, retail, dan F&B dengan banyak cabang sering menjalankan aplikasi kasir, spreadsheet stok gudang, alat CRM sales lapangan, dan software akuntansi secara terpisah. Akibatnya, rekonsiliasi data harian harus diinput ulang oleh tim finance dan selisih stok antar gudang sulit dilacak secara real-time.",
    challenges: [
      "Data penjualan dari kasir cabang dan order tim sales tidak langsung memotong stok gudang serta tidak otomatis membentuk jurnal akuntansi.",
      "Pemantauan stok di banyak lokasi masih bergantung pada rekap manual sehingga pengajuan purchase order (PO) ke supplier sering terlambat atau berulang.",
      "Manajemen kesulitan membaca laporan laba rugi dan kondisi piutang per cabang secara cepat tanpa menunggu tutup buku akhir bulan.",
    ],
    solutionOverview:
      "Tim engineering GiLabs membangun SalesView sebagai platform modular berbasis Next.js, TypeScript, TanStack Query, Zustand, dan arsitektur monorepo Turborepo. Setiap transaksi penjualan POS, mutasi stok antar gudang, maupun penerimaan barang langsung terhubung ke buku besar akuntansi dan dilengkapi peta sebaran klien serta asisten AI untuk pengecekan cepat.",
    modules: [
      {
        title: "Otomasi ERP & Finansial",
        items: [
          "Pencatatan buku besar real-time dan pembuatan jurnal akuntansi otomatis",
          "Laporan Laba Rugi instan per periode dan per cabang",
          "Rekonsiliasi transaksi perbankan dan pengelolaan budget multi-cabang",
        ],
      },
      {
        title: "Supply Chain & Multi-Gudang",
        items: [
          "Pelacakan inventori multi-lokasi, pergerakan stok, dan log audit",
          "Notifikasi reorder point otomatis dan alur persetujuan purchase order (PO)",
          "Manajemen supplier, pengajuan pembelian, dan pembayaran tagihan vendor",
        ],
      },
      {
        title: "POS Omnichannel & CRM Lapangan",
        items: [
          "Sistem kasir POS terintegrasi untuk cabang retail maupun outlet F&B",
          "Papan kanban sales pipeline untuk memantau aktivitas tim sales lapangan",
          "Integrasi peta Leaflet untuk pemetaan wilayah penjualan dan titik lokasi klien",
        ],
      },
      {
        title: "AI Business Co-Pilot",
        items: [
          "Asisten berbasis bahasa sehari-hari untuk cek ringkasan stok dan penjualan",
          "Pembuatan draf PO dan invoice lebih cepat melalui perintah teks",
          "Pengingat proaktif untuk stok menipis dan tagihan piutang jatuh tempo",
        ],
      },
    ],
    deliveredScope: [
      {
        label: "Domain Terintegrasi",
        value: "ERP, POS, CRM, HRIS & Finance",
        detail: "Lima alur utama operasional bisnis terhubung dalam satu platform tanpa input ulang antar departemen.",
      },
      {
        label: "Kontrol Akuntansi",
        value: "Auto-Journal Real-Time",
        detail: "Setiap transaksi stok, pembelian, dan penjualan langsung tercatat ke buku besar dan laporan laba rugi.",
      },
      {
        label: "Visibilitas Lapangan",
        value: "Multi-Gudang + Peta Leaflet",
        detail: "Audit log pergerakan stok lintas lokasi dipadukan dengan pemetaan area tim sales lapangan.",
      },
    ],
    technologies: [
      "Next.js",
      "TypeScript",
      "Zustand",
      "TanStack Query",
      "Tailwind CSS",
      "Turborepo",
      "Leaflet",
    ],
    screenshots: [
      {
        src: "/images/case-studies/salesview-erp/banner.webp",
        alt: "Tampilan ringkasan platform ERP, POS, CRM, dan Finance SalesView GiLabs",
        caption: "Ringkasan platform SalesView yang menyatukan modul ERP, POS, CRM, dan Finance.",
        width: 1600,
        height: 900,
      },
      {
        src: "/images/case-studies/salesview-erp/finance-dashboard.webp",
        alt: "Dashboard ERP dan keuangan SalesView dengan grafik laba rugi dan arus kas",
        caption: "Dashboard keuangan dan buku besar real-time dengan laporan Laba Rugi langsung.",
        width: 1600,
        height: 900,
      },
      {
        src: "/images/case-studies/salesview-erp/pos-checkout.webp",
        alt: "Antarmuka kasir POS omnichannel SalesView untuk retail dan F&B multi-cabang",
        caption: "Layar kasir POS yang terhubung langsung ke stok gudang dan pencatatan jurnal.",
        width: 1600,
        height: 900,
      },
      {
        src: "/images/case-studies/salesview-erp/crm-pipeline.webp",
        alt: "Papan kanban CRM sales pipeline pada aplikasi SalesView",
        caption: "Papan kanban pipeline penjualan untuk memantau prospek dan tim sales lapangan.",
        width: 1600,
        height: 900,
      },
      {
        src: "/images/case-studies/salesview-erp/ai-assistant.webp",
        alt: "Antarmuka chat AI Business Co-Pilot di dalam platform SalesView",
        caption: "Asisten AI Co-Pilot untuk mengecek stok menipis, ringkasan penjualan, dan draf PO.",
        width: 1600,
        height: 900,
      },
    ],
    faqs: [
      {
        question: "Apakah seluruh modul SalesView harus langsung dipakai sekaligus?",
        answer:
          "Tidak. Pola arsitektur modular memungkinkan bisnis memulai dari modul yang paling mendesak, misalnya stok multi-gudang dan pembelian terlebih dahulu, lalu menyambungkan modul kasir POS, CRM sales, dan jurnal keuangan pada fase berikutnya.",
      },
      {
        question: "Apakah sistem seperti SalesView bisa disesuaikan dengan COA akuntansi perusahaan?",
        answer:
          "Bisa. Karena source code dikembangkan khusus dan 100% menjadi milik klien, struktur Chart of Accounts (COA), aturan persetujuan PO bertingkat, serta format pajak daerah atau PPN dapat diatur mengikuti SOP keuangan perusahaan Anda.",
      },
    ],
  },
  {
    slug: "crm-pharmaceutical-healthcare-ai",
    kind: "real",
    kindLabel: "Implementasi Nyata",
    category: "crm-ai",
    categoryLabel: "CRM & AI",
    industrySlug: "pendidikan-kesehatan",
    industryName: "Pendidikan & Kesehatan",
    clientLabel: "Implementasi CRM Sektor Farmasi & Healthcare",
    title: "CRM Pharmaceutical: Sistem CRM Healthcare dengan 20+ Modul Backend dan AI",
    shortTitle: "CRM Pharmaceutical AI",
    summary:
      "Platform CRM tingkat enterprise untuk tim penjualan farmasi dan layanan kesehatan dengan 20+ modul backend Go, lead scoring, pelacakan kunjungan lapangan berbasis GPS, notifikasi WebSocket, serta integrasi AI chatbot Cerebras.",
    metaTitle: "CRM Pharmaceutical: 20+ Modul Backend & AI Chatbot",
    metaDescription:
      "Studi kasus pengembangan CRM healthcare dan farmasi dengan 20+ modul backend Go, RBAC, pelacakan kunjungan GPS, serta integrasi AI chatbot Cerebras.",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    keywords: [
      "jasa pembuatan CRM custom",
      "CRM farmasi dan healthcare Indonesia",
      "sistem visit report sales GPS",
      "aplikasi AI chatbot bisnis",
      "software house Go Next.js",
    ],
    businessContext:
      "Perusahaan distribusi farmasi dan alat kesehatan mengelola ratusan relasi rumah sakit, klinik, apotek, serta tenaga medis melalui tim sales lapangan. Tanpa CRM terpusat, riwayat kunjungan sales, status negosiasi tender, dan tindak lanjut prospek tersebar di chat pribadi serta laporan spreadsheet terpisah.",
    challenges: [
      "Manajer area sulit memverifikasi laporan kunjungan lapangan secara akurat beserta bukti foto dan koordinat lokasi.",
      "Penilaian prioritas prospek (lead) masih subjektif sehingga tim sales sering kehabisan waktu di prospek berpotensi rendah.",
      "Kebutuhan keamanan data relasi medis menuntut kontrol akses peran (RBAC) yang ketat, rotasi token autentikasi, dan audit log terstruktur.",
    ],
    solutionOverview:
      "GiLabs merancang backend berkinerja tinggi memakai bahasa Go dengan pola berlapis Handler, Service, dan Repository yang menampung 20+ modul terpisah di atas database PostgreSQL. Di sisi antarmuka, aplikasi Next.js dan TypeScript menyajikan dashboard KPI real-time, papan kanban pipeline, laporan kunjungan dengan GPS dan unggah foto ke Cloudflare R2, serta asisten AI berbasis Cerebras LLM yang membaca konteks data CRM.",
    modules: [
      {
        title: "Arsitektur Backend & Keamanan",
        items: [
          "Struktur berlapis Handler, Service, dan Repository dengan 20+ modul backend",
          "Autentikasi JWT dengan rotasi token, rate limiting multi-level, dan RBAC berbasis izin",
          "WebSocket hub untuk notifikasi real-time dan background worker pengingat jadwal",
        ],
      },
      {
        title: "Manajemen Penjualan & Lapangan",
        items: [
          "Manajemen Akun & Kontak rumah sakit, apotek, serta kategorisasi segmen",
          "Lead Management dengan sistem scoring 0-100 dan alur konversi ke deal",
          "Laporan kunjungan lapangan dengan pelacakan GPS, unggah foto, dan ekspor Excel",
        ],
      },
      {
        title: "AI & Analitik Pipeline",
        items: [
          "AI Chatbot terintegrasi Cerebras LLM yang memahami konteks data CRM",
          "Analisis tren kunjungan sales, ringkasan visit report, dan funnel penjualan",
          "Papan Kanban drag-and-drop untuk memindahkan tahapan negosiasi deal",
        ],
      },
      {
        title: "Frontend & Infrastruktur Produksi",
        items: [
          "Arsitektur feature-based TypeScript dengan TanStack Query, Zustand, dan Zod",
          "Dukungan tema gelap dan terang serta internasionalisasi (i18n)",
          "Deployment siap produksi dengan multi-stage Docker dan penyimpanan Cloudflare R2",
        ],
      },
    ],
    deliveredScope: [
      {
        label: "Skala Arsitektur",
        value: "20+ Modul Backend Go",
        detail: "Dipisahkan rapi per domain bisnis agar aman dikembangkan jangka panjang dan mudah diaudit.",
      },
      {
        label: "Kontrol Lapangan",
        value: "GPS Visit + Lead Scoring",
        detail: "Menyatukan verifikasi kunjungan lapangan dengan prioritisasi prospek berskala 0 sampai 100.",
      },
      {
        label: "Lapisan Keamanan",
        value: "RBAC + Token Rotation",
        detail: "Hak akses granular per peran pengguna, rate limiting, dan penyimpanan berkas aman di object storage.",
      },
    ],
    technologies: ["Go", "Next.js", "TypeScript", "PostgreSQL", "Cerebras AI", "Cloudflare R2"],
    screenshots: [
      {
        src: "/images/case-studies/crm-pharmaceutical/banner.webp",
        alt: "Banner antarmuka platform CRM Pharmaceutical berbasis web dan AI",
        caption: "Tampilan utama CRM Pharmaceutical untuk pengelolaan akun, pipeline, dan kunjungan.",
        width: 1600,
        height: 900,
      },
      {
        src: "/images/case-studies/crm-pharmaceutical/dashboard-light.webp",
        alt: "Dashboard metrik KPI dan statistik penjualan CRM Pharmaceutical mode terang",
        caption: "Dashboard KPI penjualan dan tren aktivitas kunjungan tim lapangan.",
        width: 1600,
        height: 900,
      },
      {
        src: "/images/case-studies/crm-pharmaceutical/sales-pipeline.webp",
        alt: "Papan Kanban sales pipeline pada sistem CRM Pharmaceutical",
        caption: "Visualisasi sales pipeline berbentuk Kanban untuk pelacakan tahapan deal.",
        width: 1600,
        height: 900,
      },
      {
        src: "/images/case-studies/crm-pharmaceutical/visit-reports.webp",
        alt: "Modul laporan kunjungan sales dengan verifikasi GPS dan foto lapangan",
        caption: "Modul laporan kunjungan dengan koordinat GPS, dokumentasi foto, dan catatan hasil.",
        width: 1600,
        height: 900,
      },
      {
        src: "/images/case-studies/crm-pharmaceutical/ai-assistant.webp",
        alt: "Antarmuka AI Chatbot Cerebras di dalam CRM Pharmaceutical",
        caption: "Integrasi AI chatbot untuk merangkum riwayat kunjungan dan insight pipeline CRM.",
        width: 1600,
        height: 900,
      },
    ],
    faqs: [
      {
        question: "Apakah modul AI chatbot pada CRM wajib mengirimkan seluruh data sensitif ke pihak luar?",
        answer:
          "Tidak. Akses AI selalu dikontrol melalui lapisan backend dengan RBAC dan penyaringan konteks, sehingga hanya ringkasan atau entitas yang diizinkan oleh hak akses pengguna yang diproses.",
      },
      {
        question: "Bisakah arsitektur CRM ini diadaptasi untuk industri B2B selain farmasi?",
        answer:
          "Sangat bisa. Alur akun, kontak, lead scoring, pipeline Kanban, dan visit report berbasis GPS sangat relevan untuk distributor bahan bangunan, FMCG, manufaktur B2B, hingga penyedia alat industri.",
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
    clientLabel: "Sistem Monitoring Proyek Infrastruktur & Telekomunikasi",
    title: "Fiber Monitoring System: Aplikasi Monitoring Instalasi Lapangan Dual-App",
    shortTitle: "Fiber Monitoring Dual-App",
    summary:
      "Monorepo dua aplikasi terhubung untuk proyek instalasi jaringan fiber optik, memisahkan dashboard manajemen proyek admin dengan antarmuka pekerja lapangan (Waspang) untuk laporan harian, foto milestone, dan pemetaan lokasi.",
    metaTitle: "Fiber Monitoring: Aplikasi Proyek Lapangan Dual-App",
    metaDescription:
      "Studi kasus arsitektur monorepo untuk monitoring proyek instalasi fiber optik dengan dashboard admin, pelaporan harian waspang, dan peta progres.",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    keywords: [
      "aplikasi monitoring proyek lapangan",
      "software kontraktor dan infrastruktur",
      "sistem laporan harian proyek",
      "jasa pembuatan web app Next.js",
    ],
    businessContext:
      "Proyek penggelaran jaringan fiber optik melibatkan banyak titik lokasi sekaligus dengan pengawas lapangan (Waspang) yang berpindah dari satu ruas ke ruas lain. Laporan kemajuan harian dan dokumentasi foto milestone yang dikirim lewat grup pesan membuat manajer proyek kesulitan memvalidasi progres riil dan dokumen berita acara.",
    challenges: [
      "Dokumentasi foto lapangan dan laporan harian sering tertumpuk di chat grup tanpa pengelompokan milestone proyek.",
      "Tim kantor membutuhkan proses persetujuan dokumen proyek yang jelas sebelum status pekerjaan dinyatakan selesai.",
      "Pekerja lapangan memerlukan antarmuka yang ringan di perangkat mobile, sedangkan admin kantor memerlukan dashboard ringkasan dan peta lokasi.",
    ],
    solutionOverview:
      "GiLabs membangun sistem berbasis monorepo Turborepo menggunakan Next.js, TypeScript, Tailwind CSS, dan Supabase. Proyek dipecah menjadi dua antarmuka khusus: aplikasi Admin untuk pembuatan proyek, penugasan tim, peta sebaran, dan workflow persetujuan dokumen, serta aplikasi Waspang yang dioptimalkan untuk pelaporan harian dan unggah foto milestone langsung dari lokasi kerja.",
    modules: [
      {
        title: "Aplikasi Dashboard Admin",
        items: [
          "Ringkasan statistik seluruh proyek aktif dan visualisasi status penyelesaian",
          "Workflow persetujuan dokumen dan monitoring laporan harian masuk",
          "Manajemen pengguna, penugasan tim proyek, dan pelacakan performa tim",
        ],
      },
      {
        title: "Aplikasi Lapangan Waspang",
        items: [
          "Tampilan detail proyek, daftar milestone, dan peta berbasis lokasi",
          "Pengisian laporan harian langsung dari perangkat mobile di lapangan",
          "Unggah dokumen serta foto milestone dengan kategorisasi terstruktur",
        ],
      },
      {
        title: "Fondasi Monorepo & Sinkronisasi",
        items: [
          "Autentikasi terpadu dan pemisahan hak akses melalui Supabase Auth",
          "Pembaruan status laporan secara real-time antara lapangan dan kantor pusat",
          "Berbagi skema validasi dan komponen inti di dalam satu repositori",
        ],
      },
    ],
    deliveredScope: [
      {
        label: "Arsitektur Aplikasi",
        value: "2 Antarmuka Terpisah (Admin & Waspang)",
        detail: "Setiap peran mendapatkan alur layar yang ringkas sesuai konteks kerja di kantor maupun di lapangan.",
      },
      {
        label: "Pelaporan Lapangan",
        value: "Milestone + Daily Report + Peta",
        detail: "Bukti foto pekerjaan langsung terkunci ke titik proyek dan milestone masing-masing.",
      },
      {
        label: "Tata Kelola Dokumen",
        value: "Approval Workflow Terstruktur",
        detail: "Menggantikan pengiriman berkas via grup chat dengan status persetujuan yang tercatat.",
      },
    ],
    technologies: ["Next.js", "TypeScript", "Supabase", "Tailwind CSS", "Turborepo"],
    screenshots: [
      {
        src: "/images/case-studies/fiber-monitoring/banner.webp",
        alt: "Ringkasan sistem Fiber Monitoring untuk proyek instalasi jaringan",
        caption: "Tampilan sistem Fiber Monitoring untuk memantau proyek instalasi infrastruktur.",
        width: 1600,
        height: 900,
      },
      {
        src: "/images/case-studies/fiber-monitoring/admin-dashboard.webp",
        alt: "Dashboard Admin Fiber Monitoring berisi statistik progres dan laporan masuk",
        caption: "Dashboard admin untuk melihat ringkasan progres, proyek aktif, dan laporan harian.",
        width: 1600,
        height: 900,
      },
      {
        src: "/images/case-studies/fiber-monitoring/map.webp",
        alt: "Peta lokasi proyek instalasi fiber optik pada aplikasi monitoring",
        caption: "Pemetaan lokasi proyek untuk memudahkan pengawasan lintas titik instalasi.",
        width: 1600,
        height: 900,
      },
      {
        src: "/images/case-studies/fiber-monitoring/project-detail.webp",
        alt: "Halaman detail proyek dan tahapan milestone pada Fiber Monitoring System",
        caption: "Detail proyek lengkap dengan milestone, dokumen, dan riwayat aktivitas tim.",
        width: 1600,
        height: 900,
      },
      {
        src: "/images/case-studies/fiber-monitoring/daily-report.webp",
        alt: "Formulir laporan harian pekerja lapangan Waspang pada perangkat mobile",
        caption: "Antarmuka pengisian laporan harian dan unggah foto progres dari lapangan.",
        width: 1600,
        height: 900,
      },
    ],
    faqs: [
      {
        question: "Apakah pola dual-app ini cocok untuk proyek konstruksi atau kontraktor sipil?",
        answer:
          "Cocok. Kontraktor bangunan, MEP, maupun pemeliharaan gedung menghadapi masalah yang sama: mandor atau pengawas lapangan butuh input cepat lewat ponsel, sementara manajemen kantor butuh rekap progres, foto bukti, dan persetujuan dokumen.",
      },
      {
        question: "Bisakah modul ini disambungkan dengan penghitungan RAB atau termin tagihan?",
        answer:
          "Bisa. Karena source code dikelola secara modular, persentase penyelesaian milestone di lapangan dapat dihubungkan langsung ke pengajuan termin pembayaran atau laporan realisasi biaya proyek.",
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
    clientLabel: "Politeknik Negeri Semarang (Aplikasi Akademik Dual-Role)",
    title: "Sitama: Platform Manajemen Magang Dual-Role Politeknik Negeri Semarang",
    shortTitle: "Sitama Polines",
    summary:
      "Platform manajemen magang untuk mahasiswa dan dosen pembimbing di Politeknik Negeri Semarang, menyederhanakan pencatatan logbook digital, penjadwalan sesi bimbingan, unggah laporan, hingga penilaian terpusat.",
    metaTitle: "Sitama: Platform Manajemen Magang Mahasiswa Polines",
    metaDescription:
      "Studi kasus pengembangan platform manajemen magang dual-role mahasiswa dan dosen di Politeknik Negeri Semarang oleh tim software house GiLabs.",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    keywords: [
      "Sitama Polines",
      "software house Semarang",
      "aplikasi manajemen magang kampus",
      "sistem informasi akademik custom",
    ],
    businessContext:
      "Proses praktik kerja lapangan atau magang mahasiswa melibatkan banyak dokumen administratif seperti pengajuan tempat, catatan logbook harian, jadwal bimbingan dengan dosen pembimbing, hingga rekap nilai akhir. Pencatatan berbasis kertas dan berkas terpisah memperlambat proses verifikasi oleh dosen maupun program studi.",
    challenges: [
      "Mahasiswa kesulitan melacak status persetujuan bimbingan dan umpan balik revisi laporan secara runtut.",
      "Dosen pembimbing perlu memeriksa banyak entri logbook mahasiswa bimbingan tanpa harus membuka puluhan file dokumen satu per satu.",
      "Jadwal bimbingan dan rekap penilaian akhir memerlukan satu alur digital yang konsisten bagi kedua peran.",
    ],
    solutionOverview:
      "Dikembangkan dengan kombinasi aplikasi mobile Dart/Flutter, backend Laravel, basis data relasional SQL, serta layanan notifikasi Firebase, Sitama memisahkan ruang kerja mahasiswa dan dosen pembimbing secara rapi dalam satu sistem dual-role yang mudah dipantau.",
    modules: [
      {
        title: "Ruang Kerja Mahasiswa",
        items: [
          "Pengajuan dan pelacakan progres tahapan magang secara real-time",
          "Pencatatan logbook aktivitas harian secara digital dan terstruktur",
          "Penjadwalan sesi bimbingan, unggah laporan, serta melihat umpan balik dan nilai",
        ],
      },
      {
        title: "Ruang Kerja Dosen Pembimbing",
        items: [
          "Daftar mahasiswa bimbingan lengkap dengan status kelengkapan logbook",
          "Tinjauan entri logbook dan pemberian catatan revisi langsung per pengajuan",
          "Pengelolaan jadwal bimbingan, penilaian performa, dan ekspor laporan progres",
        ],
      },
    ],
    deliveredScope: [
      {
        label: "Model Pengguna",
        value: "Dual-Role Mahasiswa & Dosen",
        detail: "Alur pengajuan, bimbingan, dan verifikasi tersambung dua arah dalam satu sistem.",
      },
      {
        label: "Digitalisasi Proses",
        value: "Logbook, Bimbingan & Penilaian",
        detail: "Menggantikan berkas logbook fisik dan rekap nilai manual menjadi riwayat digital yang rapi.",
      },
      {
        label: "Jejak Lokal Semarang",
        value: "Implementasi Pendidikan Tinggi",
        detail: "Menunjukkan kapabilitas tim engineering GiLabs di Semarang membangun sistem mobile dan web.",
      },
    ],
    technologies: ["Dart", "Laravel", "SQL", "Firebase"],
    screenshots: [
      {
        src: "/images/case-studies/sitama/banner.webp",
        alt: "Antarmuka aplikasi Sitama untuk manajemen bimbingan dan magang",
        caption: "Alur aksi bimbingan pada aplikasi Sitama untuk mahasiswa dan dosen.",
        width: 1200,
        height: 800,
      },
      {
        src: "/images/case-studies/sitama/student-dashboard.webp",
        alt: "Tampilan dashboard mahasiswa pada aplikasi manajemen magang Sitama",
        caption: "Dashboard mahasiswa yang merangkum progres magang dan agenda bimbingan.",
        width: 1200,
        height: 800,
      },
      {
        src: "/images/case-studies/sitama/logbook.webp",
        alt: "Halaman logbook digital mahasiswa di aplikasi Sitama",
        caption: "Halaman pengisian dan riwayat verifikasi logbook harian mahasiswa.",
        width: 1200,
        height: 800,
      },
      {
        src: "/images/case-studies/sitama/lecturer-dashboard.webp",
        alt: "Tampilan dashboard dosen pembimbing pada aplikasi Sitama",
        caption: "Dashboard dosen untuk meninjau daftar mahasiswa bimbingan dan logbook masuk.",
        width: 1200,
        height: 800,
      },
    ],
    faqs: [
      {
        question: "Apakah GiLabs menerima pembuatan portal akademik atau sistem internal di area Semarang?",
        answer:
          "Ya. Kantor tim GiLabs berbasis di Semarang dan melayani pengembangan sistem portal akademik, aplikasi administrasi institusi, maupun perangkat lunak internal bisnis baik secara tatap muka di Semarang maupun remote di seluruh Indonesia.",
      },
    ],
  },
  {
    slug: "erp-distribusi-multi-gudang-referensi",
    kind: "reference",
    kindLabel: "Skenario Referensi",
    category: "erp-inventory",
    categoryLabel: "ERP & Inventori",
    industrySlug: "distribusi-logistik",
    industryName: "Distribusi & Logistik",
    clientLabel: "Entitas Referensi: Perusahaan Distribusi Multi-Gudang & Tim Sales",
    title: "Konsolidasi ERP Multi-Gudang, Tim Sales Lapangan, dan Purchasing Distributor",
    shortTitle: "ERP Distribusi Multi-Gudang",
    summary:
      "Cetak biru implementasi ERP custom untuk distributor yang mengelola tiga gudang regional, tim sales lapangan, alur purchase order ke prinsipal, hingga rekonsiliasi piutang pelanggan dalam satu alur terintegrasi.",
    metaTitle: "Studi Kasus Referensi ERP Distribusi Multi-Gudang",
    metaDescription:
      "Skenario referensi arsitektur ERP distributor custom dari GiLabs untuk konsolidasi 3 gudang, tim sales lapangan, purchasing, dan piutang keuangan.",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    keywords: [
      "ERP distributor Indonesia",
      "jasa pembuatan ERP distributor",
      "software inventory multi gudang",
      "sistem purchasing dan sales order",
      "vendor software distributor",
    ],
    referenceDisclaimer:
      "Skenario referensi ini disusun dari pola arsitektur ERP dan distribusi yang dibangun tim engineering GiLabs. Nama entitas dan skenario operasional bersifat fiktif untuk menggambarkan penyelesaian masalah multi-gudang secara nyata tanpa menyebut klien tertentu atau mengarang metrik performa.",
    businessContext:
      "Sebuah perusahaan distribusi barang konsumsi yang beroperasi dengan 3 gudang terpisah dan belasan sales lapangan kerap kewalahan menyinkronkan ketersediaan stok sebelum menerbitkan faktur. Tim sales mencatat pesanan lewat pesan instan, admin gudang memperbarui kartu stok di spreadsheet, dan bagian purchasing baru menyadari stok habis setelah order dari toko masuk.",
    challenges: [
      "Sales lapangan sering menjual SKU yang ternyata sudah habis di gudang terdekat karena tidak ada visibilitas stok real-time.",
      "Proses penerbitan Purchase Order (PO) ke supplier, pencocokan surat jalan saat barang datang, dan verifikasi faktur tagihan supplier terpisah di beberapa berkas.",
      "Bagian keuangan kesulitan memantau piutang jatuh tempo dan batas kredit per toko sebelum sales mengambil order baru.",
    ],
    solutionOverview:
      "Mengadopsi fondasi arsitektur ERP modular seperti pada SalesView, solusi dibangun dalam satu sistem terpusat berbasis web yang juga responsif di ponsel sales. Setiap Sales Order langsung mengunci alokasi stok di gudang terkait, mengecek batas kredit pelanggan, memicu pengajuan PO saat stok menyentuh batas minimum, dan terhubung otomatis ke buku besar piutang.",
    modules: [
      {
        title: "Stok Multi-Gudang & Mutasi",
        items: [
          "Pemantauan stok tersedia vs stok teralokasi secara real-time di 3 gudang",
          "Surat jalan transfer stok antar gudang dengan riwayat pengirim dan penerima",
          "Stock opname per rak atau kategori SKU lengkap dengan log penyesuaian",
        ],
      },
      {
        title: "Purchasing & Penerimaan Barang",
        items: [
          "Peringatan reorder point otomatis berdasarkan rata-rata perputaran barang",
          "Alur pengajuan dan persetujuan Purchase Order bertingkat",
          "Pencocokan tiga arah (PO, surat jalan penerimaan barang, dan tagihan vendor)",
        ],
      },
      {
        title: "Sales Order & Kontrol Piutang",
        items: [
          "Input pesanan dari ponsel sales dengan cek stok gudang terdekat",
          "Validasi batas plafon kredit dan faktur jatuh tempo sebelum order diproses",
          "Jadwal penagihan kolektor dan laporan umur piutang per area distribusi",
        ],
      },
    ],
    deliveredScope: [
      {
        label: "Konektivitas Gudang",
        value: "3 Gudang Dalam 1 Ledger",
        detail: "Mutasi masuk, keluar, dan transfer antar gudang tercatat seragam tanpa duplikasi spreadsheet.",
      },
      {
        label: "Kontrol Pembelian",
        value: "3-Way Matching Purchasing",
        detail: "Menjaga kesesuaian jumlah barang di PO, penerimaan gudang, dan invoice vendor.",
      },
      {
        label: "Proteksi Arus Kas",
        value: "Validasi Plafon Kredit Sales",
        detail: "Mencegah pengiriman baru ke toko yang masih memiliki piutang melewati batas toleransi.",
      },
    ],
    technologies: ["Next.js", "TypeScript", "Go", "PostgreSQL", "TanStack Query", "Tailwind CSS"],
    screenshots: [
      {
        src: "/images/industries/distribusi-logistik-hero.webp",
        alt: "Ilustrasi sistem manajemen stok multi-gudang dan pengiriman untuk distributor",
        caption: "Gambaran arsitektur kontrol stok multi-gudang dan alur distribusi terpusat.",
        width: 1600,
        height: 900,
      },
      {
        src: "/images/industries/distribusi-logistik-scene-1.webp",
        alt: "Alur pengecekan stok gudang dan validasi surat jalan pengiriman",
        caption: "Simulasi alur pencocokan stok gudang dan penerbitan surat jalan.",
        width: 1200,
        height: 800,
      },
      {
        src: "/images/industries/distribusi-logistik-scene-2.webp",
        alt: "Monitoring rute pengiriman dan pemenuhan pesanan distributor",
        caption: "Pemantauan status pengiriman armada dan penagihan piutang pelanggan.",
        width: 1200,
        height: 800,
      },
    ],
    faqs: [
      {
        question: "Apakah perusahaan distribusi dengan 2 sampai 5 gudang cocok menggunakan model langganan GiLabs?",
        answer:
          "Cocok. Anda bisa memulai dari paket Growth atau Scale untuk membangun modul inti stok gudang, purchasing, dan sales order lebih dulu, kemudian menambahkan integrasi akuntansi atau aplikasi kurir secara bertahap tanpa biaya proyek puluhan hingga ratusan juta di muka.",
      },
      {
        question: "Bisakah sistem ini menghitung harga bertingkat (tiering) per kategori toko?",
        answer:
          "Bisa. Aturan harga grosir, diskon kuantitas, bonus barang, hingga harga khusus pelanggan VIP ditulis langsung ke dalam logika bisnis backend sesuai kebijakan penjualan distributor Anda.",
      },
    ],
  },
  {
    slug: "pos-hpp-multi-outlet-fnb-referensi",
    kind: "reference",
    kindLabel: "Skenario Referensi",
    category: "operations-pos",
    categoryLabel: "Operasional & POS",
    industrySlug: "fnb",
    industryName: "F&B & Kuliner",
    clientLabel: "Entitas Referensi: Jaringan Restoran & Dapur Pusat Multi-Outlet",
    title: "Sistem POS Multi-Outlet, Resep HPP Otomatis, dan Stok Dapur Pusat F&B",
    shortTitle: "POS & Resep HPP F&B",
    summary:
      "Cetak biru sistem kasir POS custom untuk bisnis kuliner multi-outlet yang menghubungkan transaksi kasir dengan pemotongan bahan baku otomatis berdasarkan resep (BOM), permintaan stok ke dapur pusat, dan laporan margin per menu.",
    metaTitle: "Studi Kasus Referensi POS Multi-Outlet & Resep HPP",
    metaDescription:
      "Skenario referensi sistem kasir POS custom untuk jaringan restoran multi-outlet dengan pemotongan stok resep HPP otomatis dan dapur pusat.",
    publishedAt: "2026-12-11",
    updatedAt: "2026-12-11",
    keywords: [
      "jasa pembuatan POS custom",
      "aplikasi kasir dan resep HPP",
      "sistem central kitchen F&B",
      "software stok bahan baku restoran",
    ],
    referenceDisclaimer:
      "Skenario referensi ini disusun berdasarkan pola alur kerja F&B dan modul POS yang dikembangkan tim GiLabs. Entitas usaha bersifat fiktif untuk menjelaskan rancangan teknis pengurangan stok resep dan HPP tanpa menyinggung merek restoran tertentu atau mengarang metrik klien.",
    businessContext:
      "Jaringan restoran atau kedai kopi dengan beberapa cabang dan satu dapur pusat (central kitchen) sering menghadapi selisih antara jumlah penjualan di kasir dan pemakaian bahan baku di gudang. Aplikasi kasir generik umumnya hanya mencatat penjualan menu jadi tanpa menghitung pemakaian gramasi bahan baku atau biaya produksi dapur pusat.",
    challenges: [
      "Pemotongan bahan baku (kopi, susu, daging, bumbu) tidak otomatis terjadi saat kasir mencetak struk penjualan menu.",
      "Permintaan kiriman bahan setengah jadi dari outlet ke dapur pusat masih dicatat manual sehingga jadwal produksi sering meleset.",
      "Pemilik usaha sulit mengetahui margin kotor per menu ketika harga bahan baku dari supplier berubah.",
    ],
    solutionOverview:
      "Arsitektur dirancang memadukan antarmuka kasir POS cepat, mesin pengurang stok berbasis Bill of Materials (resep gramasi), modul transfer stok antara central kitchen dan outlet, serta kalkulator HPP dinamis berbasis harga beli bahan baku terakhir atau rata-rata tertimbang.",
    modules: [
      {
        title: "Kasir POS & Denah Outlet",
        items: [
          "Layar kasir cepat dengan pengaturan modifier, paket menu, dan split bill",
          "Manajemen shift kasir, pencatatan selisih laci kas, dan rekap metode pembayaran",
          "Denah meja dan antrean pesanan dapur (Kitchen Display) per stasiun",
        ],
      },
      {
        title: "Resep (BOM) & HPP Otomatis",
        items: [
          "Pemetaan takaran bahan baku (gram, ml, pcs) untuk setiap menu dan ukuran",
          "Pemotongan stok bahan baku di outlet otomatis saat transaksi selesai",
          "Perhitungan ulang HPP menu otomatis mengikuti perubahan harga beli supplier",
        ],
      },
      {
        title: "Dapur Pusat & Distribusi Cabang",
        items: [
          "Permintaan bahan baku (stock request) dari tiap cabang ke dapur pusat",
          "Catatan produksi batch bahan setengah jadi dan validasi pengiriman",
          "Laporan selisih stok (variance) antara pemakaian teoretis resep dan opname fisik",
        ],
      },
    ],
    deliveredScope: [
      {
        label: "Akurasi Bahan Baku",
        value: "Auto-Deduct Per Resep",
        detail: "Setiap porsi menu terjual langsung mengurangi gramasi bahan baku terkait di gudang outlet.",
      },
      {
        label: "Alur Dapur Pusat",
        value: "Central Kitchen -> Outlet",
        detail: "Permintaan pengiriman, proses produksi batch, dan penerimaan cabang tercatat berurutan.",
      },
      {
        label: "Kontrol Margin",
        value: "HPP & Variance Opname",
        detail: "Memudahkan owner melihat selisih pemakaian bahan baku sebenarnya dibanding standar resep.",
      },
    ],
    technologies: ["Next.js", "TypeScript", "Go", "PostgreSQL", "Zustand", "Tailwind CSS"],
    screenshots: [
      {
        src: "/images/showcase/pos-floor-layout.webp",
        alt: "Tampilan sistem kasir POS dan manajemen denah meja outlet F&B GiLabs",
        caption: "Antarmuka POS dan manajemen tata letak meja untuk operasional outlet.",
        width: 1600,
        height: 900,
      },
      {
        src: "/images/industries/fnb-hero.webp",
        alt: "Ilustrasi sistem operasional restoran dan pemantauan stok bahan baku F&B",
        caption: "Integrasi transaksi outlet dengan kontrol bahan baku dan pemantauan cabang.",
        width: 1600,
        height: 900,
      },
      {
        src: "/images/industries/fnb-scene-1.webp",
        alt: "Alur pencatatan resep bahan baku dan laporan HPP outlet kuliner",
        caption: "Simulasi pelacakan pemakaian bahan baku dan selisih opname dapur.",
        width: 1200,
        height: 800,
      },
    ],
    faqs: [
      {
        question: "Apa keuntungan membangun POS custom dibanding menyewa SaaS kasir per cabang?",
        answer:
          "Pada SaaS kasir biasa, biaya langganan terus bertambah seiring jumlah cabang atau modul tambahan seperti resep HPP dan central kitchen. Dengan GiLabs, seluruh sistem dan source code menjadi aset milik Anda sepenuhnya, dan alur kerja dapat mengikuti aturan operasional unik restoran Anda.",
      },
      {
        question: "Apakah sistem bisa mencatat bahan setengah jadi seperti saus atau adonan dari dapur pusat?",
        answer:
          "Bisa. Skema resep bertingkat (sub-recipe) memungkinkan bahan mentah diolah menjadi bahan setengah jadi di dapur pusat terlebih dahulu, lalu didistribusikan ke cabang sebagai stok siap pakai.",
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
