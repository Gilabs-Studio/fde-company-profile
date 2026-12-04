import type {
  DiscoveryAnswers,
  DiscoveryAttachment,
  DiscoveryProcessBlock,
} from "../types/request.types";

export const DISCOVERY_SCHEMA_VERSION = "v2";

export type DiscoveryStepId = "A" | "B" | "C" | "D" | "E";

export const REVIEW_STEP_ID: DiscoveryStepId = "E";
export const PROCESS_STEP_ID: DiscoveryStepId = "B";

export function normalizeDiscoveryStepId(step?: string | null): DiscoveryStepId {
  if (step === "A" || step === "B" || step === "C" || step === "D" || step === "E") {
    return step;
  }
  if (step === "L") return "E";
  return "A";
}

export type DiscoveryFieldType =
  | "short_text"
  | "long_text"
  | "single_choice"
  | "multi_choice"
  | "number"
  | "range"
  | "upload"
  | "links"
  | "date_event"
  | "day_time_range";

export const CONTACT_DAY_OPTIONS = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
] as const;

export interface ParsedDayTimeRange {
  days: string[];
  startTime: string;
  endTime: string;
}

export function parseDayTimeRange(raw: string): ParsedDayTimeRange {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "Belum tahu") {
    return { days: [], startTime: "", endTime: "" };
  }
  const days = CONTACT_DAY_OPTIONS.filter((day) =>
    new RegExp(`\\b${day}\\b`, "i").test(trimmed)
  );
  const timeMatches = trimmed.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g) ?? [];
  const normalizeTime = (t: string) => {
    const [h, m] = t.split(":");
    return `${h.padStart(2, "0")}:${m}`;
  };
  return {
    days,
    startTime: timeMatches[0] ? normalizeTime(timeMatches[0]) : "",
    endTime: timeMatches[1] ? normalizeTime(timeMatches[1]) : "",
  };
}

export function formatDayTimeRange(parsed: ParsedDayTimeRange): string {
  const orderedDays = CONTACT_DAY_OPTIONS.filter((d) => parsed.days.includes(d));
  const parts: string[] = [];
  if (orderedDays.length > 0) {
    parts.push(orderedDays.join(", "));
  }
  if (parsed.startTime && parsed.endTime) {
    parts.push(`${parsed.startTime}–${parsed.endTime} WIB`);
  } else if (parsed.startTime) {
    parts.push(`mulai ${parsed.startTime} WIB`);
  } else if (parsed.endTime) {
    parts.push(`sampai ${parsed.endTime} WIB`);
  }
  return parts.join(" · ");
}

export interface ParsedDateEvent {
  date: string;
  note: string;
}

export function parseDateEvent(raw: string): ParsedDateEvent {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "Belum tahu") {
    return { date: "", note: "" };
  }
  const isoMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})(?:\s*[—\-·]\s*(.*))?$/);
  if (isoMatch) {
    return {
      date: isoMatch[1],
      note: (isoMatch[2] ?? "").trim(),
    };
  }
  return { date: "", note: trimmed };
}

export function formatDateEvent(parsed: ParsedDateEvent): string {
  const date = parsed.date.trim();
  const note = parsed.note.trim();
  if (date && note) return `${date} — ${note}`;
  if (date) return date;
  return note;
}

function formatIsoDateIndo(iso: string): string {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return iso;
  const parsed = new Date(`${iso}T00:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(parsed);
}

export interface DiscoveryFieldDef {
  key: keyof DiscoveryAnswers;
  label: string;
  hint: string;
  placeholder?: string;
  type: DiscoveryFieldType;
  required?: boolean;
  options?: string[];
  allowUnknownToggle?: boolean;
  maxSelect?: number;
  linksKey?: keyof DiscoveryAnswers;
  autoComplete?: string;
}

export interface DiscoveryStepDef {
  id: DiscoveryStepId;
  title: string;
  shortTitle: string;
  durationLabel: string;
  subtitle: string;
  optional?: boolean;
  notice?: string;
  fields: DiscoveryFieldDef[];
}

export const DISCOVERY_STEPS: DiscoveryStepDef[] = [
  {
    id: "A",
    title: "Ringkasan usaha & masalah",
    shortTitle: "Inti",
    durationLabel: "2 menit · wajib",
    subtitle:
      "Cukup isi 5 hal inti ini untuk langsung mengirim konsultasi. Detail di langkah berikutnya sepenuhnya opsional.",
    fields: [
      {
        key: "business_name",
        label: "Nama usaha",
        hint: "Untuk menamai workspace dan dokumen brief proyek Anda.",
        placeholder: "Contoh: PT Sumber Makmur / Kopi Makmur",
        type: "short_text",
        required: true,
        autoComplete: "organization",
      },
      {
        key: "industry",
        label: "Industri",
        hint: "Membantu tim menyesuaikan pola sistem yang paling relevan.",
        type: "single_choice",
        required: true,
        options: [
          "F&B",
          "Retail",
          "Distributor atau grosir",
          "Jasa profesional",
          "Manufaktur",
          "Pendidikan",
          "Kesehatan",
          "Properti dan konstruksi",
          "Logistik",
          "Lainnya",
        ],
      },
      {
        key: "contact_name_role",
        label: "Nama dan jabatan Anda",
        hint: "Narahubung utama untuk klarifikasi dan persetujuan brief.",
        placeholder: "Contoh: Budi Santoso - Pemilik",
        type: "short_text",
        required: true,
        autoComplete: "name",
      },
      {
        key: "main_problem",
        label: "Masalah utama yang sedang dihadapi",
        hint: "Ceritakan kendala sehari-hari dengan bahasa biasa, tanpa perlu istilah teknis.",
        placeholder:
          "Contoh: stok bahan di 3 cabang sering selisih karena masih dicatat manual di buku dan spreadsheet",
        type: "long_text",
        required: true,
      },
      {
        key: "expected_outcomes",
        label: "Hasil yang diharapkan",
        hint: "Pilih prioritas hasil yang paling ingin segera tercapai.",
        type: "multi_choice",
        required: true,
        options: [
          "Hemat waktu",
          "Kurangi kesalahan",
          "Naikkan penjualan",
          "Kontrol stok lebih baik",
          "Laporan lebih cepat",
          "Pelanggan lebih puas",
          "Siap membuka cabang baru",
          "Lainnya",
        ],
      },
      {
        key: "sample_data_files",
        label: "Lampiran awal (opsional)",
        hint: "Unggah gambar/PDF atau tempel tautan Google Drive (foto catatan, contoh Excel, atau tangkapan layar).",
        placeholder: "Contoh: https://drive.google.com/...",
        type: "upload",
        linksKey: "sample_data_links",
      },
    ],
  },
  {
    id: "B",
    title: "Proses & skala usaha",
    shortTitle: "Proses",
    durationLabel: "opsional",
    optional: true,
    subtitle:
      "Boleh dilewati. Mengisi bagian ini membantu tim mempercepat penyusunan perkiraan awal.",
    fields: [
      {
        key: "what_you_sell",
        label: "Apa yang dijual dan kepada siapa",
        hint: "Ringkasan singkat produk/jasa dan jenis pelanggan Anda.",
        placeholder:
          "Contoh: menjual perlengkapan kantor ke perusahaan dan sekolah di Jawa Tengah",
        type: "long_text",
        allowUnknownToggle: true,
      },
      {
        key: "employee_count",
        label: "Jumlah karyawan",
        hint: "Menentukan skala pengguna dan kompleksitas koordinasi tim.",
        type: "range",
        options: [
          "1 sampai 5",
          "6 sampai 20",
          "21 sampai 50",
          "51 sampai 200",
          "di atas 200",
          "Belum tahu",
        ],
      },
      {
        key: "branch_count",
        label: "Jumlah cabang, outlet, atau gudang",
        hint: "Menentukan apakah sistem perlu hak akses dan stok per lokasi.",
        placeholder: "Contoh: 3",
        type: "number",
        allowUnknownToggle: true,
      },
      {
        key: "selected_processes",
        label: "Proses yang ingin dibenahi",
        hint: "Opsional, maksimal 5 proses agar tahap awal tetap fokus.",
        type: "multi_choice",
        maxSelect: 5,
        options: [
          "Penjualan dan pemesanan",
          "Kasir dan pembayaran",
          "Stok dan gudang",
          "Pembelian dan supplier",
          "Keuangan dan penagihan",
          "Absensi dan penggajian",
          "Pelaporan",
          "Layanan pelanggan",
          "Produksi",
          "Pengiriman",
          "Lainnya",
        ],
      },
    ],
  },
  {
    id: "C",
    title: "Sistem, pengguna & fitur",
    shortTitle: "Fitur",
    durationLabel: "opsional",
    optional: true,
    subtitle: "Opsional. Ceritakan alat yang dipakai sekarang dan fitur yang diharapkan.",
    fields: [
      {
        key: "current_software",
        label: "Alat atau aplikasi yang dipakai sekarang",
        hint: "Pilih alat bantu yang rutin digunakan tim saat ini.",
        type: "multi_choice",
        options: [
          "Excel atau Sheets",
          "WhatsApp",
          "Aplikasi akuntansi (Accurate, Jurnal, Zahir)",
          "Aplikasi kasir atau POS",
          "ERP / CRM",
          "Marketplace (Shopee, TikTok Shop)",
          "Payment gateway (Midtrans, Xendit)",
          "Lainnya",
          "Belum tahu",
        ],
      },
      {
        key: "user_roles",
        label: "Peran yang akan memakai sistem",
        hint: "Pilih semua peran yang nantinya membuka sistem.",
        type: "multi_choice",
        options: [
          "Pemilik",
          "Admin",
          "Kasir",
          "Gudang",
          "Sales",
          "Keuangan",
          "Supervisor",
          "Pelanggan atau mitra",
          "Lainnya",
          "Belum tahu",
        ],
      },
      {
        key: "devices_used",
        label: "Perangkat yang dipakai sehari-hari",
        hint: "Agar ukuran tombol dan tata letak pas di layar kerja harian.",
        type: "multi_choice",
        options: ["Ponsel", "Laptop atau PC", "Tablet", "Mesin kasir", "Lainnya", "Belum tahu"],
      },
      {
        key: "must_have_features",
        label: "Fitur yang wajib ada",
        hint: "Tuliskan dalam bentuk poin singkat jika sudah ada bayangan.",
        placeholder: "Contoh:\n1. Input pesanan cabang\n2. Potong stok otomatis\n3. Rekap kas harian",
        type: "long_text",
        allowUnknownToggle: true,
      },
      {
        key: "required_integrations",
        label: "Integrasi yang dibutuhkan",
        hint: "Layanan pihak ketiga yang perlu tersambung (kurir, akuntansi, pembayaran).",
        placeholder: "Contoh: Midtrans untuk QRIS dan Accurate untuk jurnal bulanan",
        type: "long_text",
        allowUnknownToggle: true,
      },
      {
        key: "liked_reference_links",
        label: "Contoh aplikasi atau referensi yang disukai",
        hint: "Tautan atau nama aplikasi sebagai gambaran tampilan yang nyaman.",
        placeholder: "Contoh: https://contoh-aplikasi.id atau tampilan seperti Notion",
        type: "links",
        allowUnknownToggle: true,
      },
    ],
  },
  {
    id: "D",
    title: "Jadwal, biaya & kontak",
    shortTitle: "Jadwal",
    durationLabel: "opsional",
    optional: true,
    subtitle: "Opsional. Menyelaraskan target waktu, anggaran, dan jadwal komunikasi.",
    fields: [
      {
        key: "target_timeline",
        label: "Target waktu yang diharapkan",
        hint: "Membantu menentukan pecahan rilis bertahap yang realistis.",
        type: "single_choice",
        options: ["Secepatnya", "1 bulan", "3 bulan", "Fleksibel", "Belum tahu"],
      },
      {
        key: "fixed_date_event",
        label: "Tanggal atau peristiwa tetap yang tidak boleh terlewat",
        hint: "Isi jika ada tanggal peluncuran atau tenggat kontrak tertentu.",
        placeholder: "Contoh: Pembukaan cabang baru / tenggat kontrak",
        type: "date_event",
        allowUnknownToggle: true,
      },
      {
        key: "monthly_budget_range",
        label: "Kisaran anggaran bulanan yang nyaman",
        hint: "Perkiraan kasar agar rekomendasi paket dan cakupan langsung realistis.",
        type: "range",
        options: [
          "Di bawah Rp7,5 juta",
          "Rp7,5 sampai 15 juta",
          "Rp15 sampai 30 juta",
          "di atas Rp30 juta",
          "Belum tahu",
        ],
      },
      {
        key: "preferred_channel",
        label: "Saluran komunikasi yang disukai",
        hint: "Untuk pemberitahuan saat brief siap atau ada pertanyaan lanjutan.",
        type: "single_choice",
        options: ["WhatsApp", "Email", "Diskusi di aplikasi", "Belum tahu"],
      },
      {
        key: "preferred_contact_hours",
        label: "Hari dan jam paling nyaman untuk dihubungi",
        hint: "Hanya dipakai bila ada hal mendesak di luar portal.",
        type: "day_time_range",
        allowUnknownToggle: true,
      },
      {
        key: "brand_assets_files",
        label: "Logo, SOP, atau aset pendukung",
        hint: "Unggah gambar/PDF atau tempel tautan Google Drive jika tersedia.",
        placeholder: "Contoh: https://drive.google.com/...",
        type: "upload",
        linksKey: "brand_assets_links",
      },
      {
        key: "voice_note_transcript",
        label: "Catatan tambahan",
        hint: "Ceritakan hal lain yang menurut Anda penting namun belum tercakup di atas.",
        placeholder: "Tulis catatan tambahan di sini...",
        type: "long_text",
      },
    ],
  },
  {
    id: "E",
    title: "Tinjau dan kirim",
    shortTitle: "Kirim",
    durationLabel: "1 menit",
    subtitle:
      "Periksa ringkasan jawaban Anda. Jika ada detail opsional yang belum diisi, tim GiLabs akan menanyakan hanya hal yang paling relevan lewat portal.",
    fields: [],
  },
];

export interface IndustryModuleFieldDef {
  key: string;
  label: string;
  placeholder: string;
}

export interface IndustryModuleDef {
  title: string;
  fields: IndustryModuleFieldDef[];
}

export function getIndustryModule(industry?: string): IndustryModuleDef {
  switch (industry) {
    case "F&B":
      return {
        title: "Pertanyaan Khusus Industri F&B",
        fields: [
          {
            key: "fnb_outlets_peak",
            label: "Jumlah outlet dan jam paling sibuk",
            placeholder: "Contoh: 4 outlet, jam sibuk 11.30-14.00 & 18.00-21.00",
          },
          {
            key: "fnb_menu_changes",
            label: "Jumlah menu aktif dan seberapa sering berubah",
            placeholder: "Contoh: 65 menu, berubah tiap musim / 3 bulan",
          },
          {
            key: "fnb_ingredients_recipe",
            label: "Cara mengelola bahan baku dan resep",
            placeholder: "Contoh: resep masih di Excel, stok bahan dicek manual tiap malam",
          },
          {
            key: "fnb_sales_channels",
            label: "Kanal penjualan (dine-in, takeaway, pesan antar)",
            placeholder: "Contoh: dine-in, takeaway, GoFood, GrabFood",
          },
        ],
      };
    case "Retail":
    case "Distributor atau grosir":
      return {
        title: "Pertanyaan Khusus Retail & Distributor",
        fields: [
          {
            key: "ret_sku_warehouses",
            label: "Jumlah SKU dan jumlah gudang",
            placeholder: "Contoh: 1.500 SKU di 2 gudang",
          },
          {
            key: "ret_pricing_tiers",
            label: "Skema harga (ecer, grosir, per pelanggan)",
            placeholder: "Contoh: harga ecer, grosir, dan khusus agen",
          },
          {
            key: "ret_suppliers_po",
            label: "Jumlah supplier aktif dan cara memesan",
            placeholder: "Contoh: 25 supplier, pesan lewat WhatsApp PO",
          },
          {
            key: "ret_receivables_terms",
            label: "Piutang pelanggan dan tenggat pembayaran",
            placeholder: "Contoh: tempo 14 atau 30 hari untuk toko langganan",
          },
        ],
      };
    case "Jasa profesional":
      return {
        title: "Pertanyaan Khusus Jasa & Proyek",
        fields: [
          {
            key: "svc_pricing_model",
            label: "Jenis layanan dan cara menentukan harga",
            placeholder: "Contoh: jasa konsultan pajak bulanan dan per proyek audit",
          },
          {
            key: "svc_booking_schedule",
            label: "Cara mencatat jadwal atau pemesanan",
            placeholder: "Contoh: Google Calendar dan spreadsheet admin",
          },
          {
            key: "svc_billing_volume",
            label: "Siklus penagihan dan jumlah invoice per bulan",
            placeholder: "Contoh: tiap tanggal 1, sekitar 80 invoice/bulan",
          },
          {
            key: "svc_job_tracking",
            label: "Cara melacak status pekerjaan tiap klien",
            placeholder: "Contoh: grup WhatsApp internal dan checklist Excel",
          },
        ],
      };
    case "Manufaktur":
      return {
        title: "Pertanyaan Khusus Manufaktur",
        fields: [
          {
            key: "mfg_products_stages",
            label: "Jumlah produk dan tahapan produksi",
            placeholder: "Contoh: 20 produk jadi, 5 tahap produksi",
          },
          {
            key: "mfg_bom",
            label: "Daftar bahan baku per produk (BOM)",
            placeholder: "Contoh: formula bahan disimpan di Excel kepala produksi",
          },
          {
            key: "mfg_output_waste",
            label: "Pencatatan hasil produksi dan sisa bahan",
            placeholder: "Contoh: dicatat di formulir kertas per shift",
          },
          {
            key: "mfg_batch_serial",
            label: "Pelacakan batch atau nomor seri",
            placeholder: "Contoh: wajib nomor batch untuk tanggal kedaluwarsa",
          },
        ],
      };
    default:
      return {
        title: "Catatan Khusus Industri Anda",
        fields: [
          {
            key: "other_industry_notes",
            label: "Hal khusus di industri kami",
            placeholder:
              "Contoh: alur izin khusus, satuan ukur unik, atau cara kerja yang tidak biasa",
          },
        ],
      };
  }
}

export const PROCESS_BLOCK_FIELDS = {
  frequencyOptions: ["Beberapa kali sehari", "Harian", "Mingguan", "Bulanan", "Belum tahu"],
  durationOptions: [
    "Di bawah 15 menit",
    "15 sampai 60 menit",
    "1 sampai 3 jam",
    "lebih dari 3 jam",
    "Belum tahu",
  ],
  toolOptions: ["Kertas", "Excel atau Sheets", "WhatsApp", "Aplikasi tertentu", "Lainnya"],
};

export interface DiscoveryValidationError {
  stepId: DiscoveryStepId;
  fieldKey: string;
  label: string;
  message: string;
}

export function validateCoreDiscoveryFields(
  answers: DiscoveryAnswers
): DiscoveryValidationError[] {
  const errors: DiscoveryValidationError[] = [];

  if (!answers.business_name?.trim()) {
    errors.push({
      stepId: "A",
      fieldKey: "business_name",
      label: "Nama usaha",
      message: "Isi nama usaha terlebih dahulu.",
    });
  }
  if (!answers.industry?.trim()) {
    errors.push({
      stepId: "A",
      fieldKey: "industry",
      label: "Industri",
      message: "Pilih industri usaha Anda.",
    });
  }
  if (!answers.contact_name_role?.trim()) {
    errors.push({
      stepId: "A",
      fieldKey: "contact_name_role",
      label: "Nama dan jabatan Anda",
      message: "Isi nama dan jabatan Anda sebagai kontak utama.",
    });
  }
  if ((answers.main_problem?.trim().length ?? 0) < 5) {
    errors.push({
      stepId: "A",
      fieldKey: "main_problem",
      label: "Masalah utama",
      message: "Tuliskan masalah utama minimal 5 karakter.",
    });
  }
  if (!answers.expected_outcomes || answers.expected_outcomes.length === 0) {
    errors.push({
      stepId: "A",
      fieldKey: "expected_outcomes",
      label: "Hasil yang diharapkan",
      message: "Pilih minimal 1 hasil yang diharapkan.",
    });
  }
  const procs = answers.selected_processes ?? [];
  if (procs.length > 5) {
    errors.push({
      stepId: "B",
      fieldKey: "selected_processes",
      label: "Proses yang ingin dibenahi",
      message: "Maksimal 5 proses per pengajuan.",
    });
  }

  return errors;
}

export function validateDiscoverySubmission(
  answers: DiscoveryAnswers
): DiscoveryValidationError[] {
  const errors = validateCoreDiscoveryFields(answers);

  if (!answers.consent_brief_usage) {
    errors.push({
      stepId: "E",
      fieldKey: "consent_brief_usage",
      label: "Persetujuan penyusunan brief",
      message: "Centang persetujuan penggunaan jawaban untuk penyusunan brief.",
    });
  }
  if (!answers.consent_no_secrets) {
    errors.push({
      stepId: "E",
      fieldKey: "consent_no_secrets",
      label: "Konfirmasi keamanan",
      message: "Centang pernyataan bahwa tidak ada kata sandi atau kunci rahasia yang ditulis.",
    });
  }

  return errors;
}

export interface DiscoverySummaryEntry {
  label: string;
  value: string;
}

export interface DiscoverySummarySection {
  stepId: DiscoveryStepId;
  title: string;
  entries: DiscoverySummaryEntry[];
}

function formatAttachments(items?: DiscoveryAttachment[]): string {
  if (!items || items.length === 0) return "";
  return items.map((it) => it.original_name).join(", ");
}

function formatFieldDisplay(answers: DiscoveryAnswers, field: DiscoveryFieldDef): string {
  const val = answers[field.key];
  const otherText = answers.other_details?.[field.key]?.trim();
  let mainText = "";
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (field.type === "date_event" && trimmed && trimmed !== "Belum tahu") {
      const parsed = parseDateEvent(trimmed);
      if (parsed.date) {
        const formattedDate = formatIsoDateIndo(parsed.date);
        mainText = parsed.note ? `${formattedDate} — ${parsed.note}` : formattedDate;
      } else {
        mainText = trimmed;
      }
    } else {
      mainText = trimmed === "Lainnya" && otherText ? `Lainnya (${otherText})` : trimmed;
    }
  } else if (Array.isArray(val)) {
    if (val.length === 0) {
      mainText = "";
    } else if (typeof val[0] === "string") {
      mainText = (val as string[])
        .map((item) => (item === "Lainnya" && otherText ? `Lainnya (${otherText})` : item))
        .join(", ");
    } else {
      mainText = formatAttachments(val as DiscoveryAttachment[]);
    }
  }
  if (field.linksKey) {
    const linkVal = answers[field.linksKey];
    if (typeof linkVal === "string" && linkVal.trim()) {
      mainText = mainText ? `${mainText} · Tautan: ${linkVal.trim()}` : linkVal.trim();
    }
  }
  return mainText;
}

function summarizeProcessBlock(block?: DiscoveryProcessBlock): string {
  if (!block) return "Belum ada rincian tambahan";
  const parts: string[] = [];
  if (block.steps_story?.trim()) parts.push(`Alur: ${block.steps_story.trim()}`);
  if (block.actors_roles?.trim()) parts.push(`Pelaku: ${block.actors_roles.trim()}`);
  if (block.tools_used && block.tools_used.length > 0) {
    const otherTool = block.tools_used_other?.trim();
    const formattedTools = block.tools_used.map((t) =>
      t === "Lainnya" && otherTool ? `Lainnya (${otherTool})` : t
    );
    parts.push(`Alat: ${formattedTools.join(", ")}`);
  }
  if (block.frequency) parts.push(`Frekuensi: ${block.frequency}`);
  if (block.duration_per_run) parts.push(`Durasi: ${block.duration_per_run}`);
  if (block.people_involved?.trim()) parts.push(`Jumlah orang: ${block.people_involved.trim()}`);
  if (block.bottleneck?.trim()) parts.push(`Titik macet: ${block.bottleneck.trim()}`);
  if (block.edge_cases?.trim()) parts.push(`Kasus khusus: ${block.edge_cases.trim()}`);
  if (block.sample_files && block.sample_files.length > 0) {
    parts.push(`Lampiran: ${formatAttachments(block.sample_files)}`);
  }
  if (block.sample_links?.trim()) {
    parts.push(`Tautan contoh: ${block.sample_links.trim()}`);
  }
  return parts.length > 0 ? parts.join(" · ") : "Belum ada rincian tambahan";
}

export interface ExtractDiscoverySummaryOptions {
  includeEmpty?: boolean;
  emptyPlaceholder?: string;
}

export function extractDiscoverySummarySections(
  answers?: DiscoveryAnswers | null,
  options?: ExtractDiscoverySummaryOptions
): DiscoverySummarySection[] {
  const includeEmpty = Boolean(options?.includeEmpty);
  const emptyPlaceholder = options?.emptyPlaceholder ?? "-";
  if (!answers) return [];
  const sections: DiscoverySummarySection[] = [];

  for (const step of DISCOVERY_STEPS) {
    if (step.id === REVIEW_STEP_ID) continue;
    const entries: DiscoverySummaryEntry[] = [];

    for (const field of step.fields) {
      const display = formatFieldDisplay(answers, field);
      if (display) {
        entries.push({ label: field.label, value: display });
      } else if (includeEmpty) {
        entries.push({ label: field.label, value: emptyPlaceholder });
      }
    }

    if (step.id === PROCESS_STEP_ID) {
      const procs = answers.selected_processes ?? [];
      for (const proc of procs) {
        const summary = summarizeProcessBlock(answers.process_details?.[proc]);
        entries.push({
          label: `Rincian proses: ${proc}`,
          value:
            summary === "Belum ada rincian tambahan" && includeEmpty
              ? emptyPlaceholder
              : summary,
        });
      }
      const mod = getIndustryModule(answers.industry);
      for (const mf of mod.fields) {
        const val = answers.industry_module?.[mf.key]?.trim();
        if (val) {
          entries.push({ label: mf.label, value: val });
        } else if (includeEmpty) {
          entries.push({ label: mf.label, value: emptyPlaceholder });
        }
      }
    }

    sections.push({
      stepId: step.id,
      title: `${step.id}. ${step.title}`,
      entries,
    });
  }

  return sections;
}

export function countAnsweredSteps(answers: DiscoveryAnswers): number {
  let count = 0;
  for (const step of DISCOVERY_STEPS) {
    if (step.id === REVIEW_STEP_ID) {
      if (answers.consent_brief_usage && answers.consent_no_secrets) count++;
      continue;
    }
    const hasField = step.fields.some((f) => Boolean(formatFieldDisplay(answers, f)));
    const hasIndustry =
      step.id === PROCESS_STEP_ID &&
      Boolean(
        answers.industry_module &&
          Object.values(answers.industry_module).some((v) => v && v.trim() !== "")
      );
    if (hasField || hasIndustry) count++;
  }
  return count;
}

export function countAllAttachments(answers?: DiscoveryAnswers | null): number {
  return extractAllDiscoveryAttachments(answers).length;
}

export interface DiscoveryAttachmentEntry {
  groupLabel: string;
  attachment: DiscoveryAttachment;
}

export function extractAllDiscoveryAttachments(
  answers?: DiscoveryAnswers | null
): DiscoveryAttachmentEntry[] {
  if (!answers) return [];
  const entries: DiscoveryAttachmentEntry[] = [];
  const pushList = (groupLabel: string, list?: DiscoveryAttachment[]) => {
    if (!list || list.length === 0) return;
    for (const attachment of list) {
      entries.push({ groupLabel, attachment });
    }
  };

  pushList("Lampiran awal", answers.sample_data_files);
  pushList("Logo, SOP & aset pendukung", answers.brand_assets_files);
  pushList("Dokumen SOP & laporan", answers.sop_documents);
  pushList("Tangkapan layar proses", answers.process_screenshots_files);

  if (answers.process_details) {
    for (const [procName, block] of Object.entries(answers.process_details)) {
      pushList(`Contoh proses: ${procName}`, block.sample_files);
    }
  }

  return entries;
}
