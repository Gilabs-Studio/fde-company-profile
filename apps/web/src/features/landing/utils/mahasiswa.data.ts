import { formatIDR } from "@/shared/lib/format";
import type {
  IndustryFaqItem,
  MahasiswaAddonId,
  MahasiswaAddonOption,
  MahasiswaBriefFormValues,
  MahasiswaProjectType,
} from "../types/landing.types";

export const MAHASISWA_BASE_PRICE_IDR = 300_000;
export const CLAUDE_PRO_REFERENCE_PRICE_IDR = 367_520;
export const MAHASISWA_MONTHLY_SLOT_LIMIT = 10;
export const DEFAULT_WHATSAPP_NUMBER = "6281234567890";

export const MAHASISWA_PROJECT_TYPE_LABELS: Record<MahasiswaProjectType, string> = {
  "crud-web": "Web CRUD Sederhana (3-4 modul)",
  "dynamic-landing": "Landing Page Dinamis + Admin",
};

export const MAHASISWA_ADDON_OPTIONS: ReadonlyArray<MahasiswaAddonOption> = [
  {
    id: "walkthrough",
    title: "Code Walkthrough 30 Menit",
    priceIDR: 100_000,
  },
  {
    id: "extra-module",
    title: "Tambah 1 Modul CRUD",
    priceIDR: 150_000,
  },
];

const ADDON_PRICE_MAP: Record<MahasiswaAddonId, number> = {
  walkthrough: 100_000,
  "extra-module": 150_000,
};

const ADDON_LABEL_MAP: Record<MahasiswaAddonId, string> = {
  walkthrough: "Code Walkthrough 30 menit (+Rp100.000)",
  "extra-module": "Tambah 1 Modul CRUD (+Rp150.000)",
};

/**
 * Normalizes an Indonesian phone number into international WhatsApp digits (628...).
 * Falls back to DEFAULT_WHATSAPP_NUMBER if the input is missing or malformed.
 */
export function normalizeWhatsappNumber(raw?: string | null): string {
  if (!raw) return DEFAULT_WHATSAPP_NUMBER;
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 9) return DEFAULT_WHATSAPP_NUMBER;
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("62")) {
    return digits;
  }
  return `62${digits}`;
}

export function getConfiguredWhatsappNumber(): string {
  return normalizeWhatsappNumber(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER);
}

/**
 * Computes the total estimated IDR price for Paket Mahasiswa plus selected add-ons.
 */
export function calculateMahasiswaEstimateIDR(addons: readonly MahasiswaAddonId[]): number {
  const uniqueAddons = Array.from(new Set(addons));
  const addonTotal = uniqueAddons.reduce((sum, id) => sum + (ADDON_PRICE_MAP[id] ?? 0), 0);
  return MAHASISWA_BASE_PRICE_IDR + addonTotal;
}

/**
 * Generates a pre-filled WhatsApp chat URL containing the student's project brief and estimated total.
 */
export function buildMahasiswaWhatsappUrl(
  values?: Partial<MahasiswaBriefFormValues>,
  rawNumber?: string
): string {
  const phone = rawNumber ? normalizeWhatsappNumber(rawNumber) : getConfiguredWhatsappNumber();
  const addons = values?.addons ?? [];
  const totalIDR = calculateMahasiswaEstimateIDR(addons);

  const nameLine = values?.name?.trim() ? values.name.trim() : "[Nama Kamu]";
  const campusLine = values?.campus?.trim() ? values.campus.trim() : "[Kampus / Prodi]";
  const typeLabel =
    values?.projectType && MAHASISWA_PROJECT_TYPE_LABELS[values.projectType]
      ? MAHASISWA_PROJECT_TYPE_LABELS[values.projectType]
      : MAHASISWA_PROJECT_TYPE_LABELS["crud-web"];
  const summaryLine = values?.summary?.trim()
    ? values.summary.trim()
    : "[Ceritain ide web / modul utama & deadline kamu]";

  const addonLines =
    addons.length > 0
      ? addons.map((id) => `- ${ADDON_LABEL_MAP[id]}`).join("\n")
      : "- Tanpa add-on";

  const message = [
    "Halo Tim GiLabs, mau tanya slot *Paket Mahasiswa (Rp300.000/project)* nih.",
    "",
    `Nama: ${nameLine}`,
    `Kampus / Prodi: ${campusLine}`,
    `Jenis Project: ${typeLabel}`,
    `Add-on:\n${addonLines}`,
    `Estimasi Total: ${formatIDR(totalIDR)}`,
    "",
    `Gambaran Singkat:\n${summaryLine}`,
    "",
    "Siap lampirin foto KTM aktif atau email .ac.id buat verifikasi.",
  ].join("\n");

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export const MAHASISWA_CONTENT = {
  meta: {
    title: "Paket Mahasiswa | Rp300 Ribu, Project Langsung Jadi",
    description:
      "Tugas numpuk, project belum jadi, AI malah bikin tambah pusing? Rp300 ribu, project web CRUD langsung jadi rapi tanpa AI slop.",
  },
  hero: {
    headlineLead: "Rp300 ribu, project ",
    headlineHighlight: "langsung jadi.",
    description:
      "Tugas numpuk, project belum jadi, AI malah bikin tambah pusing? Daripada bayar AI tapi masih pusing sendiri, chat tim GiLabs aja.",
    ctaLabel: "Chat WhatsApp",
  },
  includedItems: [
    "1 project web CRUD / landing dinamis (maks. 5-7 halaman)",
    "Maks. 1-2 role + login standar",
    "Maks. 3-4 modul CRUD + 1 dashboard ringkas",
    "Selesai 1-3 hari kerja + 2x revisi minor",
    "Full source code + README cara jalanin",
  ],
  excludedItems: [
    "Bukan joki skripsi, makalah, atau laporan",
    "Bukan mobile app native (Android / iOS)",
    "Tanpa payment gateway, AI custom, atau SaaS",
    "Wajib verifikasi KTM aktif / email .ac.id",
    "Kuota terbatas 10 slot per bulan",
  ],
  faqItems: [
    {
      question: "Kenapa transaksinya via WhatsApp?",
      answer:
        "Karena ini paket sekali bayar Rp300rb, tim screening scope kamu dulu di WA biar beneran pas di CRUD sederhana sebelum kamu transfer.",
    },
    {
      question: "Ini joki tugas atau skripsi?",
      answer:
        "Bukan. Kami bantu bangun aplikasi web rapi sebagai pengganti hasil AI yang berantakan. Kami tidak menulis makalah atau bab skripsi.",
    },
    {
      question: "Kalau butuh lebih dari 4 modul CRUD gimana?",
      answer:
        "Bisa tambah 1 modul ekstra (+Rp150rb) lewat add-on, atau diskusi estimasi custom langsung di WA.",
    },
    {
      question: "Dapat source code penuh dan diajarin cara demo?",
      answer:
        "Dapat 100% source code + README. Kalau pengen dibedahin alur kodenya biar pede pas ditanya dosen, centang add-on Code Walkthrough (+Rp100rb).",
    },
  ] satisfies ReadonlyArray<IndustryFaqItem>,
} as const;
