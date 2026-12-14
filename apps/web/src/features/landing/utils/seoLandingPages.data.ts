export type LeanSeoPageId = "daas-indonesia" | "fde-indonesia";

export interface LeanSeoComparisonRow {
  topic: string;
  gilabs: string;
  traditional: string;
}

export interface LeanSeoUseCaseItem {
  title: string;
  description: string;
  proofLabel?: string;
  proofHref?: string;
}

export interface LeanSeoProofLink {
  title: string;
  description: string;
  href: string;
}

export interface LeanSeoFaqItem {
  question: string;
  answer: string;
}

export interface LeanSeoPlanSummary {
  code: "starter" | "growth" | "scale";
  name: string;
  priceIDR: number;
  capacity: string;
  responseSla: string;
}

export interface LeanSeoCrossLink {
  label: string;
  href: string;
}

export interface LeanSeoPageContent {
  id: LeanSeoPageId;
  path: `/${LeanSeoPageId}`;
  breadcrumbName: string;
  serviceName: string;
  meta: {
    title: string;
    description: string;
    ogAlt: string;
  };
  hero: {
    headlineLead: string;
    headlineHighlight: string;
    headlineTail?: string;
    description: string;
    primaryCtaLabel: string;
    primaryCtaHref: string;
    secondaryCtaLabel: string;
    secondaryCtaHref: string;
  };
  comparison: {
    headingLead: string;
    headingHighlight: string;
    gilabsColumnTitle: string;
    traditionalColumnTitle: string;
    rows: ReadonlyArray<LeanSeoComparisonRow>;
  };
  useCases: {
    headingLead: string;
    headingHighlight: string;
    items: ReadonlyArray<LeanSeoUseCaseItem>;
    proofHeading: string;
    proofLinks: ReadonlyArray<LeanSeoProofLink>;
  };
  pricing: {
    headingLead: string;
    headingHighlight: string;
    footnote: string;
    ownershipNote: string;
    plans: ReadonlyArray<LeanSeoPlanSummary>;
    calculatorLink: LeanSeoCrossLink;
    pricingLink: LeanSeoCrossLink;
    relatedPageLink: LeanSeoCrossLink;
  };
  faq: {
    headingLead: string;
    headingHighlight: string;
    items: ReadonlyArray<LeanSeoFaqItem>;
  };
}

export const LEAN_SEO_PLANS: ReadonlyArray<LeanSeoPlanSummary> = [
  {
    code: "starter",
    name: "Starter",
    priceIDR: 4500000,
    capacity: "1 tugas* aktif",
    responseSla: "Respons maks. 2 hari kerja",
  },
  {
    code: "growth",
    name: "Growth",
    priceIDR: 8000000,
    capacity: "2 tugas* aktif paralel",
    responseSla: "Respons maks. 1 hari kerja",
  },
  {
    code: "scale",
    name: "Scale",
    priceIDR: 14000000,
    capacity: "Hingga 4 tugas* aktif paralel",
    responseSla: "Jalur prioritas, hari kerja sama",
  },
];

const SHARED_PROOF_LINKS: ReadonlyArray<LeanSeoProofLink> = [
  {
    title: "SalesView: Aplikasi Gudang, Kasir, dan Keuangan",
    description:
      "Menyatukan pembelian barang, stok multi-gudang, kasir cabang, catatan sales, dan pembukuan otomatis.",
    href: "/studi-kasus/salesview-erp-distributor-pos-crm",
  },
  {
    title: "CRM Farmasi: Kunjungan Sales Lapangan",
    description:
      "Mengatur jadwal kunjungan ke rumah sakit dan apotek, bukti lokasi, serta papan tahapan penawaran.",
    href: "/studi-kasus/crm-pharmaceutical-healthcare-ai",
  },
  {
    title: "Fiber Monitoring: Laporan Proyek Lapangan",
    description:
      "Memisahkan layar kantor dan pengawas lapangan untuk foto tahapan kerja, peta titik proyek, dan dokumen.",
    href: "/studi-kasus/fiber-monitoring-proyek-lapangan",
  },
  {
    title: "Sitama Polines: Manajemen Magang Kampus",
    description:
      "Portal logbook harian, jadwal bimbingan, unggah laporan, dan penilaian mahasiswa di Politeknik Negeri Semarang.",
    href: "/studi-kasus/sitama-manajemen-magang-polines",
  },
];

export const LEAN_SEO_PAGES: Record<LeanSeoPageId, LeanSeoPageContent> = {
  "daas-indonesia": {
    id: "daas-indonesia",
    path: "/daas-indonesia",
    breadcrumbName: "DaaS Indonesia",
    serviceName: "Developer as a Service (DaaS) Indonesia - GiLabs",
    meta: {
      title: "Developer as a Service Indonesia (DaaS) Mulai Rp4,5jt/bln",
      description:
        "Developer as a Service Indonesia dari GiLabs mulai Rp4,5jt/bulan. Bangun software bisnis bertahap, estimasi 1-7 hari kerja, 100% kode milik Anda.",
      ogAlt: "GiLabs Developer as a Service Indonesia - PT Griya Innovations Labs",
    },
    hero: {
      headlineLead: "Developer as a Service di Indonesia, ",
      headlineHighlight: "tanpa rekrut dari nol.",
      description:
        "PT Griya Innovations Labs (Semarang) menyediakan tim pengembang software berlangganan bulanan untuk bisnis di seluruh Indonesia. Daftar permintaan Anda dikerjakan bertahap, estimasi 1-7 hari kerja per tugas*, dan 100% source code menjadi milik perusahaan Anda.",
      primaryCtaLabel: "Daftar Sekarang",
      primaryCtaHref: "/signup",
      secondaryCtaLabel: "Hitung estimasi biaya",
      secondaryCtaHref: "/kalkulator-biaya-software",
    },
    comparison: {
      headingLead: "Bedanya DaaS GiLabs dengan ",
      headingHighlight: "cara lama.",
      gilabsColumnTitle: "Langganan DaaS GiLabs",
      traditionalColumnTitle: "Proyek Putus atau Rekrut Sendiri",
      rows: [
        {
          topic: "Biaya bulanan tetap",
          gilabs:
            "Mulai Rp4.500.000/bulan tanpa komitmen tahunan, biaya rekrutmen, atau tagihan perubahan mendadak.",
          traditional:
            "Biaya awal proyek besar atau gaji tetap tim penuh waktu meski beban kerja naik turun.",
        },
        {
          topic: "Prioritas bisa berubah",
          gilabs:
            "Daftar tugas di backlog bisa diatur ulang kapan saja mengikuti kebutuhan operasional terbaru.",
          traditional:
            "Perubahan alur kerja di tengah jalan memicu adendum kontrak dan negosiasi ulang.",
        },
        {
          topic: "Rilis bertahap terukur",
          gilabs:
            "Setiap tugas* ditargetkan selesai dalam 1-7 hari kerja agar tim Anda segera merasakan manfaatnya.",
          traditional:
            "Harus menunggu berbulan-bulan sebelum aplikasi bisa dicoba oleh staf operasional.",
        },
        {
          topic: "Kepemilikan aset penuh",
          gilabs:
            "100% source code, database, dan server berada di bawah kendali perusahaan Anda sejak hari pertama.",
          traditional:
            "Sering terkunci pada lisensi bulanan per pengguna atau kode yang tidak diserahkan utuh.",
        },
      ],
    },
    useCases: {
      headingLead: "Sistem yang biasa dikerjakan lewat ",
      headingHighlight: "layanan DaaS.",
      items: [
        {
          title: "Aplikasi gudang, kasir cabang, dan pembukuan",
          description:
            "Menghubungkan pembelian, stok beberapa gudang, penjualan kasir, sampai laporan keuangan harian tanpa salin ulang data.",
          proofLabel: "Lihat studi kasus SalesView",
          proofHref: "/studi-kasus/salesview-erp-distributor-pos-crm",
        },
        {
          title: "Pencatatan tim sales dan kunjungan lapangan",
          description:
            "Jadwal kunjungan, bukti lokasi dan foto dari ponsel, serta pantauan penawaran yang sedang berjalan.",
          proofLabel: "Lihat studi kasus CRM Farmasi",
          proofHref: "/studi-kasus/crm-pharmaceutical-healthcare-ai",
        },
        {
          title: "Laporan harian proyek dan operasional lapangan",
          description:
            "Pengawas mengirim foto progres dari lokasi kerja sementara kantor memantau dokumen dan peta proyek.",
          proofLabel: "Lihat studi kasus Fiber Monitoring",
          proofHref: "/studi-kasus/fiber-monitoring-proyek-lapangan",
        },
        {
          title: "Portal internal, persetujuan, dan administrasi",
          description:
            "Pengajuan pembelian bertingkat, hak akses per jabatan, hingga portal layanan untuk mitra atau institusi pendidikan.",
          proofLabel: "Lihat studi kasus Sitama Polines",
          proofHref: "/studi-kasus/sitama-manajemen-magang-polines",
        },
      ],
      proofHeading: "Implementasi nyata yang sudah dibangun GiLabs",
      proofLinks: SHARED_PROOF_LINKS,
    },
    pricing: {
      headingLead: "Satu biaya bulanan, ",
      headingHighlight: "transparan sejak awal.",
      footnote:
        "*1 tugas adalah satu fitur atau modul terukur dengan estimasi pengerjaan 1-7 hari kerja.",
      ownershipNote:
        "100% kepemilikan source code, database, dan server milik klien. Biaya server serta layanan pihak ketiga dibayar langsung oleh klien.",
      plans: LEAN_SEO_PLANS,
      calculatorLink: {
        label: "Bandingkan di Kalkulator Biaya",
        href: "/kalkulator-biaya-software",
      },
      pricingLink: {
        label: "Lihat Detail Paket",
        href: "/pricing",
      },
      relatedPageLink: {
        label: "Butuh tim yang turun langsung ke operasional? Pelajari FDE Indonesia",
        href: "/fde-indonesia",
      },
    },
    faq: {
      headingLead: "Pertanyaan umum seputar ",
      headingHighlight: "DaaS Indonesia.",
      items: [
        {
          question: "Apa bedanya DaaS GiLabs dengan Device as a Service?",
          answer:
            "Di GiLabs, DaaS berarti Developer as a Service, yaitu layanan berlangganan tim pengembang software untuk membangun dan merawat aplikasi bisnis Anda. Layanan ini berbeda dengan Device as a Service yang menyewakan perangkat keras seperti laptop atau komputer kantor.",
        },
        {
          question: "Berapa lama satu permintaan fitur selesai dikerjakan?",
          answer:
            "Setiap tugas* yang sudah disepakati ruang lingkupnya memiliki estimasi selesai 1-7 hari kerja. Permintaan besar kami pecah menjadi beberapa tugas kecil agar tim Anda bisa langsung menguji hasil kerja secara bertahap.",
        },
        {
          question: "Apakah kode dan data tetap menjadi milik kami jika berhenti berlangganan?",
          answer:
            "Ya. 100% source code, database, dan server menjadi milik perusahaan Anda sejak awal. Aplikasi tetap berjalan normal tanpa biaya sewa per pengguna, sedangkan biaya server atau layanan pihak ketiga dibayar langsung oleh klien ke penyedianya.",
        },
        {
          question: "Apakah layanan DaaS GiLabs hanya untuk perusahaan di Semarang?",
          answer:
            "Tidak. Kantor kami berada di Semarang (PT Griya Innovations Labs), tetapi kami melayani perusahaan di seluruh Indonesia secara remote melalui portal kerja dan rapat terjadwal, serta kunjungan on-site sesuai kebutuhan.",
        },
        {
          question: "Bagaimana cara memilih antara paket Starter, Growth, dan Scale?",
          answer:
            "Perbedaan utamanya ada pada jumlah tugas* yang dikerjakan bersamaan dan kecepatan respons: Starter (Rp4.500.000/bulan) untuk 1 tugas* aktif, Growth (Rp8.000.000/bulan) untuk 2 tugas* aktif paralel, dan Scale (Rp14.000.000/bulan) untuk hingga 4 tugas* aktif paralel.",
        },
      ],
    },
  },

  "fde-indonesia": {
    id: "fde-indonesia",
    path: "/fde-indonesia",
    breadcrumbName: "FDE Indonesia",
    serviceName: "Jasa Forward Deployed Engineer (FDE) Indonesia - GiLabs",
    meta: {
      title: "Jasa FDE & Forward Deployed Engineer Indonesia",
      description:
        "Jasa FDE dan Forward Deployed Engineer Indonesia dari GiLabs. Layanan forward development software bisnis mulai Rp4,5jt/bulan, 100% kode milik Anda.",
      ogAlt: "GiLabs Jasa FDE dan Forward Deployed Engineer Indonesia - PT Griya Innovations Labs",
    },
    hero: {
      headlineLead: "Jasa Forward Deployed Engineer yang paham ",
      headlineHighlight: "alur kerja bisnis Anda.",
      description:
        "Lewat jasa FDE dan jasa forward development Indonesia dari GiLabs, engineer tidak menunggu dokumen tebal di balik layar. Tim kami berdiskusi langsung dengan pemilik dan kepala divisi Anda, menerjemahkan masalah harian di lapangan menjadi software siap pakai, dan mengirim hasilnya tiap 1-7 hari kerja per tugas*.",
      primaryCtaLabel: "Daftar Sekarang",
      primaryCtaHref: "/signup",
      secondaryCtaLabel: "Hitung estimasi biaya",
      secondaryCtaHref: "/kalkulator-biaya-software",
    },
    comparison: {
      headingLead: "Bedanya jasa FDE GiLabs dengan ",
      headingHighlight: "software house biasa.",
      gilabsColumnTitle: "Jasa FDE GiLabs",
      traditionalColumnTitle: "Software House Konvensional",
      rows: [
        {
          topic: "Komunikasi tanpa perantara berlapis",
          gilabs:
            "Engineer langsung berbicara dengan tim operasional Anda untuk melihat alur kerja nyata sebelum membangun fitur.",
          traditional:
            "Kebutuhan sering berpindah dari sales ke analis lalu ke programmer sehingga maksud awal mudah meleset.",
        },
        {
          topic: "Solusi mengikuti cara kerja tim",
          gilabs:
            "Aplikasi disesuaikan dengan alur gudang, kasir, sales, atau persetujuan yang benar-benar dipakai staf Anda.",
          traditional:
            "Tim Anda dipaksa mengubah kebiasaan kerja mengikuti template kaku milik vendor.",
        },
        {
          topic: "Pengiriman cepat & terus diperbaiki",
          gilabs:
            "Setiap tugas* dirilis dalam 1-7 hari kerja, diuji langsung di operasional, lalu disempurnakan di putaran berikutnya.",
          traditional:
            "Baru ketahuan tidak cocok saat seluruh proyek selesai di akhir bulan ke-4 atau ke-6.",
        },
        {
          topic: "Remote atau on-site sesuai kebutuhan",
          gilabs:
            "Jasa Forward Deployed Engineer Indonesia berbasis di Semarang dan melayani seluruh kota secara remote, dengan opsi kunjungan on-site bila diperlukan.",
          traditional:
            "Kunjungan lapangan dan penyesuaian setelah serah terima biasanya dikenakan biaya terpisah yang tinggi.",
        },
      ],
    },
    useCases: {
      headingLead: "Kapan bisnis Anda butuh ",
      headingHighlight: "jasa Forward Deployed Engineer.",
      items: [
        {
          title: "Operasional tersebar di gudang, cabang, dan lapangan",
          description:
            "Saat catatan stok, kasir, dan laporan harian masih tercecer di spreadsheet dan grup chat sehingga rawan selisih.",
          proofLabel: "Lihat studi kasus SalesView",
          proofHref: "/studi-kasus/salesview-erp-distributor-pos-crm",
        },
        {
          title: "Tim sales butuh aplikasi yang benar-benar dipakai",
          description:
            "FDE merancang layar ponsel yang ringkas untuk kunjungan lapangan agar staf tidak terbebani input data berulang.",
          proofLabel: "Lihat studi kasus CRM Farmasi",
          proofHref: "/studi-kasus/crm-pharmaceutical-healthcare-ai",
        },
        {
          title: "Pengawasan proyek membutuhkan bukti foto dan peta",
          description:
            "Memisahkan kebutuhan pengawas di lapangan dan admin di kantor agar dokumen proyek rapi untuk penagihan.",
          proofLabel: "Lihat studi kasus Fiber Monitoring",
          proofHref: "/studi-kasus/fiber-monitoring-proyek-lapangan",
        },
        {
          title: "Belum memiliki manajer produk atau kepala IT internal",
          description:
            "Anda cukup menyampaikan masalah bisnis yang ingin dibereskan; tim jasa forward development Indonesia kami membantu memecahnya menjadi urutan tugas yang jelas.",
          proofLabel: "Lihat semua studi kasus",
          proofHref: "/studi-kasus",
        },
      ],
      proofHeading: "Contoh implementasi nyata & panduan FDE untuk bisnis",
      proofLinks: [
        ...SHARED_PROOF_LINKS,
        {
          title: "Mengenal Forward Deployed Engineer (FDE) di Indonesia untuk Bisnis",
          description:
            "Panduan lengkap peran FDE di lapangan, cara kerjanya, serta bedanya dengan engineer biasa dan konsultan IT.",
          href: "/blog/mengenal-forward-deployed-engineer-indonesia",
        },
        {
          title: "Jasa FDE vs Software House di Indonesia: Mana yang Cocok?",
          description:
            "Perbandingan jujur biaya bulanan, kecepatan rilis, alur komunikasi, dan kepemilikan kode untuk bisnis Anda.",
          href: "/blog/jasa-fde-vs-software-house-indonesia",
        },
      ],
    },
    pricing: {
      headingLead: "Akses jasa FDE lewat paket ",
      headingHighlight: "langganan bulanan.",
      footnote:
        "*1 tugas adalah satu fitur atau modul terukur dengan estimasi pengerjaan 1-7 hari kerja.",
      ownershipNote:
        "100% source code, database, dan server dimiliki klien. Biaya server dan layanan pihak ketiga dibayar langsung oleh perusahaan Anda.",
      plans: LEAN_SEO_PLANS,
      calculatorLink: {
        label: "Hitung perbandingan di Kalkulator Biaya",
        href: "/kalkulator-biaya-software",
      },
      pricingLink: {
        label: "Bandingkan Semua Paket",
        href: "/pricing",
      },
      relatedPageLink: {
        label: "Ingin tahu model langganan tim pengembang kami? Lihat DaaS Indonesia",
        href: "/daas-indonesia",
      },
    },
    faq: {
      headingLead: "Pertanyaan umum seputar ",
      headingHighlight: "jasa FDE Indonesia.",
      items: [
        {
          question: "Apa bedanya jasa FDE dengan software house proyekan biasa?",
          answer:
            "Pada software house tradisional, Anda biasanya diminta menyiapkan dokumen spesifikasi lengkap di depan lalu menunggu hingga proyek selesai. Lewat jasa Forward Deployed Engineer Indonesia di GiLabs, tim kami terlibat langsung memetakan alur kerja staf Anda, memecah solusi menjadi tugas kecil 1-7 hari kerja, dan memastikan fitur benar-benar terpakai di operasional.",
        },
        {
          question: "Apakah layanan jasa forward development Indonesia GiLabs harus on-site setiap hari?",
          answer:
            "Tidak harus. Sebagian besar kolaborasi berjalan remote melalui portal kerja dan sesi koordinasi rutin agar biaya tetap efisien mulai Rp4.500.000/bulan. Kami berbasis di Semarang dan melayani seluruh Indonesia, termasuk kunjungan on-site sesuai kebutuhan pemetaan operasional.",
        },
        {
          question: "Bagaimana jika tim kami tidak mengerti istilah teknis pembuatan aplikasi?",
          answer:
            "Justru di situ peran jasa FDE. Anda cukup menjelaskan proses kerja saat ini, laporan yang dibutuhkan, atau titik yang sering menghambat staf. Tim kami menerjemahkannya menjadi rancangan layar dan urutan pengerjaan dalam bahasa bisnis yang mudah dipahami.",
        },
        {
          question: "Berapa banyak pekerjaan yang bisa berjalan bersamaan?",
          answer:
            "Kapasitas mengikuti paket langganan Anda: Starter (Rp4.500.000/bulan) menjalankan 1 tugas* aktif, Growth (Rp8.000.000/bulan) menjalankan 2 tugas* aktif paralel, dan Scale (Rp14.000.000/bulan) menjalankan hingga 4 tugas* aktif paralel.",
        },
        {
          question: "Siapa pemilik aplikasi dan data yang dibangun bersama FDE GiLabs?",
          answer:
            "Seluruh hasil kerja, meliputi 100% source code, database, dan akses server, adalah milik perusahaan Anda. Biaya sewa server dan layanan pihak ketiga dibayar langsung oleh klien agar kendali operasional tetap di tangan Anda.",
        },
      ],
    },
  },
};
