import { formatIDR } from "@/shared/lib/format";
import type {
  IndustryFaqItem,
  LandingHeaderSurface,
  LandingPlanCode,
} from "../types/landing.types";

export const CALCULATOR_WHATSAPP_NUMBER = "6281367954062";

export type SoftwareProjectKind =
  | "internal-app"
  | "erp-pos"
  | "crm-field"
  | "web-portal";

export type SoftwareDurationMonths = 3 | 6 | 12;

export type SoftwareCalculatorOptionKey =
  | "needsIntegrations"
  | "needsMultiBranch"
  | "needsPriorityFde";

export interface SoftwareCalculatorInput {
  projectKind: SoftwareProjectKind;
  moduleCount: number;
  durationMonths: SoftwareDurationMonths;
  needsIntegrations: boolean;
  needsMultiBranch: boolean;
  needsPriorityFde: boolean;
}

export interface SoftwareProjectKindOption {
  id: SoftwareProjectKind;
  label: string;
  description: string;
  complexityWeight: number;
  agencyBaseIDR: number;
}

export interface SoftwareAddonFlagOption {
  key: SoftwareCalculatorOptionKey;
  label: string;
  description: string;
  complexityWeight: number;
  agencyExtraIDR: number;
}

export interface SoftwareOfficialPlanSpec {
  code: LandingPlanCode;
  name: string;
  monthlyIDR: number;
  capacityLabel: string;
  inHouseDeveloperCount: number;
}

export interface SoftwareCostComparison {
  normalizedModuleCount: number;
  complexityScore: number;
  recommendedPlanCode: LandingPlanCode;
  recommendedPlanName: string;
  recommendedPlanCapacity: string;
  recommendedPlanReason: string;
  recommendedPlanCheckoutHref: string;
  gilabsMonthlyIDR: number;
  gilabsTotalIDR: number;
  gilabsBreakdown: string;
  inHouseDeveloperCount: number;
  inHouseMonthlyIDR: number;
  inHouseTotalIDR: number;
  inHouseBreakdown: string;
  agencyInitialBuildIDR: number;
  agencyMaintenanceIDR: number;
  agencyFixedTotalIDR: number;
  agencyBreakdown: string;
  estimatedSavingsVsInHouseIDR: number;
  estimatedSavingsVsAgencyIDR: number;
}

export interface SoftwareCostCalculatorState {
  headerSurface: LandingHeaderSurface;
  input: SoftwareCalculatorInput;
  comparison: SoftwareCostComparison;
  whatsappUrl: string;
  setProjectKind: (kind: SoftwareProjectKind) => void;
  setModuleCount: (count: number) => void;
  setDurationMonths: (months: SoftwareDurationMonths) => void;
  toggleOption: (option: SoftwareCalculatorOptionKey) => void;
  resetDefaults: () => void;
}

export const SOFTWARE_CALCULATOR_BENCHMARKS = {
  minModuleCount: 3,
  maxModuleCount: 20,
  inHouseBaseSalaryPerDevIDR: 10_000_000,
  inHouseOverheadRate: 0.2,
  agencyPerModuleIDR: 4_500_000,
  agencyAnnualMaintenanceRate: 0.15,
  agencyRushThreeMonthsRate: 0.25,
} as const;

export const GILABS_CALCULATOR_PLANS: Record<
  LandingPlanCode,
  SoftwareOfficialPlanSpec
> = {
  starter: {
    code: "starter",
    name: "Starter",
    monthlyIDR: 4_500_000,
    capacityLabel: "1 tugas* aktif",
    inHouseDeveloperCount: 1,
  },
  growth: {
    code: "growth",
    name: "Growth",
    monthlyIDR: 8_000_000,
    capacityLabel: "2 tugas* paralel",
    inHouseDeveloperCount: 2,
  },
  scale: {
    code: "scale",
    name: "Scale",
    monthlyIDR: 14_000_000,
    capacityLabel: "Hingga 4 tugas* paralel",
    inHouseDeveloperCount: 2,
  },
};

export const SOFTWARE_PROJECT_KIND_OPTIONS: ReadonlyArray<SoftwareProjectKindOption> =
  [
    {
      id: "internal-app",
      label: "Aplikasi Operasional Internal",
      description: "Persetujuan kerja, pencatatan harian, dan laporan tim.",
      complexityWeight: 3,
      agencyBaseIDR: 24_000_000,
    },
    {
      id: "erp-pos",
      label: "ERP, Kasir POS & Stok",
      description: "Penjualan, pembelian, gudang, dan pembukuan terpadu.",
      complexityWeight: 6,
      agencyBaseIDR: 38_000_000,
    },
    {
      id: "crm-field",
      label: "CRM & Tim Lapangan",
      description: "Pelacakan prospek, kunjungan sales, dan penagihan.",
      complexityWeight: 4,
      agencyBaseIDR: 30_000_000,
    },
    {
      id: "web-portal",
      label: "Portal Web & Pelanggan",
      description: "Portal pemesanan, keanggotaan, atau layanan mandiri.",
      complexityWeight: 2,
      agencyBaseIDR: 18_000_000,
    },
  ];

export const SOFTWARE_DURATION_OPTIONS: ReadonlyArray<{
  months: SoftwareDurationMonths;
  label: string;
}> = [
  { months: 3, label: "3 bulan" },
  { months: 6, label: "6 bulan" },
  { months: 12, label: "12 bulan" },
];

export const SOFTWARE_ADDON_FLAG_OPTIONS: ReadonlyArray<SoftwareAddonFlagOption> =
  [
    {
      key: "needsIntegrations",
      label: "Integrasi WhatsApp, pembayaran, atau sistem lain",
      description:
        "Menghubungkan notifikasi pesan, gerbang pembayaran, atau data dari sistem yang sudah dipakai.",
      complexityWeight: 2,
      agencyExtraIDR: 8_000_000,
    },
    {
      key: "needsMultiBranch",
      label: "Banyak cabang atau banyak peran pengguna",
      description:
        "Pemisahan akses pusat, kepala cabang, admin gudang, kasir, dan laporan konsolidasi.",
      complexityWeight: 3,
      agencyExtraIDR: 12_000_000,
    },
    {
      key: "needsPriorityFde",
      label: "Jalur prioritas dan review arsitektur khusus",
      description:
        "Respons hari kerja yang sama dengan pendampingan perencanaan alur bisnis lebih intensif.",
      complexityWeight: 5,
      agencyExtraIDR: 10_000_000,
    },
  ];

export const DEFAULT_SOFTWARE_CALCULATOR_INPUT: SoftwareCalculatorInput = {
  projectKind: "internal-app",
  moduleCount: 6,
  durationMonths: 6,
  needsIntegrations: true,
  needsMultiBranch: false,
  needsPriorityFde: false,
};

const PROJECT_KIND_MAP: Record<SoftwareProjectKind, SoftwareProjectKindOption> =
  {
    "internal-app": SOFTWARE_PROJECT_KIND_OPTIONS[0],
    "erp-pos": SOFTWARE_PROJECT_KIND_OPTIONS[1],
    "crm-field": SOFTWARE_PROJECT_KIND_OPTIONS[2],
    "web-portal": SOFTWARE_PROJECT_KIND_OPTIONS[3],
  };

const ADDON_FLAG_MAP: Record<
  SoftwareCalculatorOptionKey,
  SoftwareAddonFlagOption
> = {
  needsIntegrations: SOFTWARE_ADDON_FLAG_OPTIONS[0],
  needsMultiBranch: SOFTWARE_ADDON_FLAG_OPTIONS[1],
  needsPriorityFde: SOFTWARE_ADDON_FLAG_OPTIONS[2],
};

export function clampModuleCount(raw: number): number {
  if (!Number.isFinite(raw)) {
    return DEFAULT_SOFTWARE_CALCULATOR_INPUT.moduleCount;
  }
  return Math.min(
    SOFTWARE_CALCULATOR_BENCHMARKS.maxModuleCount,
    Math.max(SOFTWARE_CALCULATOR_BENCHMARKS.minModuleCount, Math.round(raw))
  );
}

function resolveRecommendedPlan(
  input: SoftwareCalculatorInput,
  normalizedModuleCount: number,
  complexityScore: number
): { code: LandingPlanCode; reason: string } {
  if (input.needsPriorityFde) {
    return {
      code: "scale",
      reason:
        "Jalur prioritas dan review arsitektur tersedia di paket Scale dengan kapasitas hingga 4 tugas* paralel.",
    };
  }

  // Target waktu pendek (3 bulan) membutuhkan kapasitas paralel lebih tinggi agar modul selesai tepat waktu.
  if (input.durationMonths === 3) {
    if (
      normalizedModuleCount >= 9 ||
      complexityScore >= 16 ||
      (input.projectKind === "erp-pos" && normalizedModuleCount >= 7)
    ) {
      return {
        code: "scale",
        reason: `Menyelesaikan ${normalizedModuleCount} modul dalam target 3 bulan membutuhkan kapasitas hingga 4 tugas* paralel di paket Scale.`,
      };
    }

    if (
      normalizedModuleCount >= 5 ||
      input.projectKind === "erp-pos" ||
      complexityScore >= 10
    ) {
      return {
        code: "growth",
        reason: `Target 3 bulan untuk ${normalizedModuleCount} modul membutuhkan ritme 2 tugas* paralel di paket Growth.`,
      };
    }

    return {
      code: "starter",
      reason:
        "Cakupan fitur masih terukur untuk diselesaikan bertahap dalam 3 bulan dengan 1 tugas* aktif di paket Starter.",
    };
  }

  // Target waktu lebih panjang (12 bulan) memungkinkan pengerjaan bertahap dengan biaya bulanan lebih rendah.
  if (input.durationMonths === 12) {
    if (
      normalizedModuleCount >= 16 ||
      complexityScore >= 23 ||
      (input.projectKind === "erp-pos" &&
        input.needsMultiBranch &&
        normalizedModuleCount >= 12)
    ) {
      return {
        code: "scale",
        reason: `Cakupan ${normalizedModuleCount} modul inti tetap membutuhkan kapasitas hingga 4 tugas* paralel di paket Scale.`,
      };
    }

    if (
      normalizedModuleCount >= 10 ||
      complexityScore >= 16 ||
      (input.projectKind === "erp-pos" && input.needsMultiBranch)
    ) {
      return {
        code: "growth",
        reason: `Dengan durasi 12 bulan, ${normalizedModuleCount} modul dapat dieksekusi stabil menggunakan 2 tugas* paralel di paket Growth.`,
      };
    }

    return {
      code: "starter",
      reason:
        "Durasi 12 bulan memberi ruang pengerjaan bertahap yang cukup dengan 1 tugas* aktif di paket Starter.",
    };
  }

  // Durasi standar 6 bulan
  if (normalizedModuleCount >= 13) {
    return {
      code: "scale",
      reason: `Cakupan ${normalizedModuleCount} modul inti membutuhkan eksekusi paralel tinggi agar rilis tetap terjaga.`,
    };
  }

  if (
    input.projectKind === "erp-pos" &&
    input.needsMultiBranch &&
    normalizedModuleCount >= 9
  ) {
    return {
      code: "scale",
      reason:
        "Sistem ERP atau kasir multi-cabang dengan banyak modul cocok ditangani paket Scale agar pengerjaan berjalan paralel.",
    };
  }

  if (complexityScore >= 20) {
    return {
      code: "scale",
      reason:
        "Kombinasi cakupan modul dan kebutuhan tambahan membutuhkan kapasitas hingga 4 tugas* paralel.",
    };
  }

  if (normalizedModuleCount >= 7) {
    return {
      code: "growth",
      reason: `Dengan ${normalizedModuleCount} modul inti, paket Growth memberi 2 tugas* paralel agar pengembangan berjalan lebih cepat.`,
    };
  }

  if (input.projectKind === "erp-pos") {
    return {
      code: "growth",
      reason:
        "Pengembangan ERP, kasir POS, dan stok melibatkan banyak alur yang saling terhubung sehingga lebih ideal di paket Growth.",
    };
  }

  if (input.needsIntegrations && input.needsMultiBranch) {
    return {
      code: "growth",
      reason:
        "Kombinasi integrasi eksternal dan pengelolaan banyak cabang lebih lancar dikerjakan dengan 2 tugas* paralel.",
    };
  }

  if (complexityScore >= 12) {
    return {
      code: "growth",
      reason:
        "Skala kebutuhan Anda sudah cocok untuk ritme 2 tugas* paralel pada paket Growth.",
    };
  }

  return {
    code: "starter",
    reason:
      "Cakupan fitur masih terukur untuk dikerjakan bertahap dengan 1 tugas* aktif di paket Starter.",
  };
}

export function calculateSoftwareCostComparison(
  input: SoftwareCalculatorInput
): SoftwareCostComparison {
  const normalizedModuleCount = clampModuleCount(input.moduleCount);
  const kindMeta =
    PROJECT_KIND_MAP[input.projectKind] ?? PROJECT_KIND_MAP["internal-app"];

  const complexityScore =
    kindMeta.complexityWeight +
    normalizedModuleCount +
    (input.needsIntegrations
      ? ADDON_FLAG_MAP.needsIntegrations.complexityWeight
      : 0) +
    (input.needsMultiBranch
      ? ADDON_FLAG_MAP.needsMultiBranch.complexityWeight
      : 0) +
    (input.needsPriorityFde
      ? ADDON_FLAG_MAP.needsPriorityFde.complexityWeight
      : 0);

  const { code: recommendedPlanCode, reason: recommendedPlanReason } =
    resolveRecommendedPlan(input, normalizedModuleCount, complexityScore);

  const plan = GILABS_CALCULATOR_PLANS[recommendedPlanCode];
  const gilabsMonthlyIDR = plan.monthlyIDR;
  const gilabsTotalIDR = gilabsMonthlyIDR * input.durationMonths;
  const gilabsBreakdown = `${formatIDR(gilabsMonthlyIDR)}/bln x ${input.durationMonths} bulan (${plan.capacityLabel}, estimasi 1-7 hari kerja per tugas*).`;

  const inHouseDeveloperCount = plan.inHouseDeveloperCount;
  const baseSalaryMonthly =
    inHouseDeveloperCount *
    SOFTWARE_CALCULATOR_BENCHMARKS.inHouseBaseSalaryPerDevIDR;
  const overheadMonthly = Math.round(
    baseSalaryMonthly * SOFTWARE_CALCULATOR_BENCHMARKS.inHouseOverheadRate
  );
  const inHouseMonthlyIDR = baseSalaryMonthly + overheadMonthly;
  const inHouseTotalIDR = inHouseMonthlyIDR * input.durationMonths;
  const inHouseBreakdown = `Estimasi referensi pasar: ${inHouseDeveloperCount} developer (${formatIDR(baseSalaryMonthly)}/bln) + 20% overhead rekrutmen, BPJS, tunjangan, dan perangkat (${formatIDR(overheadMonthly)}/bln) x ${input.durationMonths} bulan.`;

  const agencyExtraIDR =
    (input.needsIntegrations
      ? ADDON_FLAG_MAP.needsIntegrations.agencyExtraIDR
      : 0) +
    (input.needsMultiBranch
      ? ADDON_FLAG_MAP.needsMultiBranch.agencyExtraIDR
      : 0) +
    (input.needsPriorityFde
      ? ADDON_FLAG_MAP.needsPriorityFde.agencyExtraIDR
      : 0);

  const agencyBaseBuildIDR =
    kindMeta.agencyBaseIDR +
    normalizedModuleCount * SOFTWARE_CALCULATOR_BENCHMARKS.agencyPerModuleIDR +
    agencyExtraIDR;

  const hasRushFee = input.durationMonths === 3 && normalizedModuleCount >= 6;
  const agencyRushIDR = hasRushFee
    ? Math.round(
        agencyBaseBuildIDR *
          SOFTWARE_CALCULATOR_BENCHMARKS.agencyRushThreeMonthsRate
      )
    : 0;
  const agencyInitialBuildIDR = agencyBaseBuildIDR + agencyRushIDR;

  const agencyMaintenanceIDR = Math.round(
    agencyInitialBuildIDR *
      SOFTWARE_CALCULATOR_BENCHMARKS.agencyAnnualMaintenanceRate *
      (input.durationMonths / 12)
  );
  const agencyFixedTotalIDR = agencyInitialBuildIDR + agencyMaintenanceIDR;
  const rushNote = hasRushFee
    ? ` termasuk +25% biaya percepatan target 3 bulan (${formatIDR(agencyRushIDR)})`
    : "";
  const agencyBreakdown = `Estimasi referensi pasar: pembuatan awal ${formatIDR(agencyInitialBuildIDR)} (${normalizedModuleCount} modul${rushNote}) + pemeliharaan dan revisi 15%/tahun proporsional ${input.durationMonths} bulan (${formatIDR(agencyMaintenanceIDR)}).`;

  const estimatedSavingsVsInHouseIDR = inHouseTotalIDR - gilabsTotalIDR;
  const estimatedSavingsVsAgencyIDR = agencyFixedTotalIDR - gilabsTotalIDR;

  return {
    normalizedModuleCount,
    complexityScore,
    recommendedPlanCode,
    recommendedPlanName: plan.name,
    recommendedPlanCapacity: plan.capacityLabel,
    recommendedPlanReason,
    recommendedPlanCheckoutHref: `/checkout?plan=${recommendedPlanCode}`,
    gilabsMonthlyIDR,
    gilabsTotalIDR,
    gilabsBreakdown,
    inHouseDeveloperCount,
    inHouseMonthlyIDR,
    inHouseTotalIDR,
    inHouseBreakdown,
    agencyInitialBuildIDR,
    agencyMaintenanceIDR,
    agencyFixedTotalIDR,
    agencyBreakdown,
    estimatedSavingsVsInHouseIDR,
    estimatedSavingsVsAgencyIDR,
  };
}

export function buildCalculatorWhatsappUrl(
  input: SoftwareCalculatorInput,
  comparison: SoftwareCostComparison
): string {
  const kindMeta =
    PROJECT_KIND_MAP[input.projectKind] ?? PROJECT_KIND_MAP["internal-app"];

  const selectedAddons: string[] = [];
  if (input.needsIntegrations) {
    selectedAddons.push(ADDON_FLAG_MAP.needsIntegrations.label);
  }
  if (input.needsMultiBranch) {
    selectedAddons.push(ADDON_FLAG_MAP.needsMultiBranch.label);
  }
  if (input.needsPriorityFde) {
    selectedAddons.push(ADDON_FLAG_MAP.needsPriorityFde.label);
  }

  const addonsSummary =
    selectedAddons.length > 0 ? selectedAddons.join(", ") : "Tidak ada";

  const message = [
    "Halo Tim GiLabs, saya baru menghitung estimasi di Kalkulator Biaya Software.",
    "",
    `Jenis Software: ${kindMeta.label}`,
    `Jumlah Modul Inti: ${comparison.normalizedModuleCount} modul`,
    `Durasi Pengembangan: ${input.durationMonths} bulan`,
    `Kebutuhan Tambahan: ${addonsSummary}`,
    "",
    `Rekomendasi Paket GiLabs: ${comparison.recommendedPlanName} (${formatIDR(comparison.gilabsMonthlyIDR)}/bln)`,
    `Estimasi Total ${input.durationMonths} Bulan: ${formatIDR(comparison.gilabsTotalIDR)}`,
    "",
    "Bisa bantu diskusi cakupan fitur dan jadwal pengerjaan awalnya?",
  ].join("\n");

  return `https://wa.me/${CALCULATOR_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export const SOFTWARE_CALCULATOR_CONTENT = {
  meta: {
    title: "Kalkulator Biaya Pembuatan Software & DaaS Indonesia",
    description:
      "Hitung estimasi biaya pembuatan software bisnis, bandingkan langganan GiLabs dengan rekrut tim in-house atau proyek software house secara transparan.",
  },
  hero: {
    headlineLead: "Hitung biaya software bisnis ",
    headlineHighlight: "secara transparan.",
    description:
      "Atur jenis aplikasi, jumlah modul, dan durasi kebutuhan Anda. Lihat rekomendasi paket resmi GiLabs beserta perbandingan estimasi pasar di Indonesia.",
    scrollCtaLabel: "Mulai hitung estimasi",
  },
  assumptionsHeadingLead: "Asumsi perhitungan yang ",
  assumptionsHeadingHighlight: "terbuka.",
  assumptions: [
    "Harga langganan GiLabs memakai tarif resmi yang berlaku: Starter Rp4.500.000/bln (1 tugas* aktif), Growth Rp8.000.000/bln (2 tugas* paralel), dan Scale Rp14.000.000/bln (hingga 4 tugas* paralel).",
    "Angka rekrut in-house adalah estimasi referensi pasar Indonesia dengan patokan gaji Rp10.000.000/bln per developer ditambah 20% biaya overhead rekrutmen, BPJS, tunjangan, dan perangkat kerja.",
    "Angka proyek software house adalah estimasi referensi pasar berdasarkan pembuatan awal sesuai jumlah modul, tambahan 25% jika target pengerjaan dipercepat ke 3 bulan untuk 6+ modul, ditambah 15% per tahun untuk pemeliharaan.",
    "Biaya server, domain, atau layanan pihak ketiga tetap dibayar langsung ke penyedia atas nama perusahaan Anda agar 100% kepemilikan source code dan server tetap di tangan Anda.",
  ],
  faqHeadingLead: "Pertanyaan yang sering ",
  faqHeadingHighlight: "diajukan.",
  faqItems: [
    {
      question: "Bagaimana cara kalkulator ini menghitung estimasi biaya?",
      answer:
        "Kalkulator menilai jenis aplikasi, jumlah modul inti (3 sampai 20), durasi penggunaan (3, 6, atau 12 bulan), serta tiga kebutuhan tambahan untuk menentukan paket GiLabs yang paling sesuai, lalu membandingkannya dengan referensi biaya in-house dan proyek lepas.",
    },
    {
      question: "Apa bedanya angka GiLabs dengan angka estimasi pasar?",
      answer:
        "Angka GiLabs adalah tarif resmi bulanan yang bisa langsung Anda pilih saat checkout. Angka in-house dan proyek software house adalah estimasi referensi pasar Indonesia yang rumus dan asumsinya ditulis terbuka agar bisa Anda evaluasi sendiri.",
    },
    {
      question: "Apakah biaya server, domain, dan layanan pihak ketiga sudah termasuk?",
      answer:
        "Belum. Server, domain, dan biaya transaksi layanan pihak ketiga dibayar langsung ke penyedia menggunakan akun perusahaan Anda. Dengan cara ini, data operasional, server, dan source code 100% tetap menjadi milik Anda sejak hari pertama.",
    },
    {
      question: "Kapan lebih tepat merekrut tim in-house dibanding memakai DaaS?",
      answer:
        "Rekrut tim in-house lebih tepat jika bisnis Anda sudah memiliki beban pengembangan penuh waktu sepanjang tahun, manajer teknis internal untuk memimpin tim, serta anggaran rekrutmen dan retensi jangka panjang. Jika Anda ingin hasil cepat tanpa beban rekrutmen, model langganan DaaS lebih efisien.",
    },
    {
      question: "Berapa lama pengerjaan per fitur atau tugas di GiLabs?",
      answer:
        "Estimasi pengerjaan adalah 1-7 hari kerja per tugas*, bergantung pada ukuran dan kerumitan fitur yang diminta. Paket Starter menjalankan 1 tugas* aktif, Growth menjalankan 2 tugas* paralel, dan Scale hingga 4 tugas* paralel.",
    },
  ] satisfies ReadonlyArray<IndustryFaqItem>,
} as const;
