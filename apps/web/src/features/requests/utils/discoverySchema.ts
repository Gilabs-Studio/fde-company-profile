import type {
  DiscoveryAnswers,
  DiscoveryAttachment,
  DiscoveryProcessBlock,
} from "../types/request.types";

export const DISCOVERY_SCHEMA_VERSION = "v1";

export type DiscoveryStepId =
  | "A"
  | "B"
  | "C"
  | "D"
  | "E"
  | "F"
  | "G"
  | "H"
  | "I"
  | "J"
  | "K"
  | "L";

export type DiscoveryFieldType =
  | "short_text"
  | "long_text"
  | "single_choice"
  | "multi_choice"
  | "number"
  | "range"
  | "upload"
  | "links"
  | "voice";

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
  notice?: string;
  fields: DiscoveryFieldDef[];
}

export const DISCOVERY_STEPS: DiscoveryStepDef[] = [
  {
    id: "A",
    title: "Mengenal bisnis",
    shortTitle: "Bisnis",
    durationLabel: "3 menit",
    subtitle: "Gambaran dasar usaha agar solusi sesuai skala dan jenis pelanggan Anda.",
    fields: [
      {
        key: "business_name",
        label: "Nama usaha",
        hint: "Untuk menamai workspace dan dokumen brief resmi proyek Anda.",
        placeholder: "Contoh: PT Sumber Makmur / Toko Makmur",
        type: "short_text",
        required: true,
        autoComplete: "organization",
      },
      {
        key: "brand_name",
        label: "Nama merek yang dikenal pelanggan",
        hint: "Isi jika nama merek sehari-hari berbeda dari nama badan usaha.",
        placeholder: "Contoh: Kopi Makmur",
        type: "short_text",
        allowUnknownToggle: true,
      },
      {
        key: "business_entity",
        label: "Bentuk usaha",
        hint: "Membantu memahami kebutuhan legalitas dan alur persetujuan.",
        type: "single_choice",
        options: ["Perorangan", "CV", "PT", "Koperasi", "Yayasan", "Lainnya", "Belum tahu"],
      },
      {
        key: "industry",
        label: "Industri",
        hint: "Memunculkan pertanyaan lanjutan singkat yang relevan di Langkah D.",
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
        key: "what_you_sell",
        label: "Jelaskan apa yang dijual dan kepada siapa",
        hint: "Agar tim langsung paham model transaksi harian bisnis Anda.",
        placeholder: "Contoh: kami menjual perlengkapan kantor ke perusahaan dan sekolah di Jawa Tengah",
        type: "long_text",
        required: true,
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
        key: "main_location",
        label: "Lokasi utama usaha",
        hint: "Untuk memahami zona waktu operasional dan cakupan pengiriman.",
        placeholder: "Contoh: Semarang, Jawa Tengah",
        type: "short_text",
        allowUnknownToggle: true,
      },
      {
        key: "year_started",
        label: "Tahun mulai beroperasi",
        hint: "Memberi konteks seberapa mapan alur kerja dan data lama Anda.",
        placeholder: "Contoh: 2019",
        type: "number",
        allowUnknownToggle: true,
      },
      {
        key: "employee_count",
        label: "Jumlah karyawan",
        hint: "Menentukan skala pengguna dan kompleksitas koordinasi tim.",
        type: "range",
        required: true,
        options: ["1 sampai 5", "6 sampai 20", "21 sampai 50", "51 sampai 200", "di atas 200"],
      },
      {
        key: "monthly_transactions",
        label: "Perkiraan jumlah transaksi atau pesanan per bulan",
        hint: "Membantu memperkirakan kapasitas basis data dan performa.",
        type: "range",
        options: [
          "Di bawah 100",
          "100 sampai 1.000",
          "1.000 sampai 10.000",
          "di atas 10.000",
          "Belum tahu",
        ],
      },
      {
        key: "customer_type",
        label: "Jenis pelanggan",
        hint: "Alur penagihan B2C berbeda dengan tempo/invoice B2B.",
        type: "single_choice",
        options: ["Perorangan (B2C)", "Bisnis (B2B)", "Keduanya", "Belum tahu"],
      },
      {
        key: "online_presence",
        label: "Situs, media sosial, atau toko marketplace",
        hint: "Membantu tim melihat tampilan merek dan kanal penjualan Anda saat ini.",
        placeholder: "Contoh: https://tokomakmur.id, instagram.com/tokomakmur",
        type: "links",
        allowUnknownToggle: true,
      },
    ],
  },
  {
    id: "B",
    title: "Kontak dan pengambil keputusan",
    shortTitle: "Kontak",
    durationLabel: "2 menit",
    subtitle: "Memastikan klarifikasi dan persetujuan brief tepat sasaran.",
    fields: [
      {
        key: "contact_name_role",
        label: "Nama dan jabatan Anda",
        hint: "Agar kami tahu siapa narahubung utama formulir ini.",
        placeholder: "Contoh: Budi Santoso - Pemilik / Manajer Operasional",
        type: "short_text",
        required: true,
        autoComplete: "name",
      },
      {
        key: "decision_role",
        label: "Peran Anda dalam keputusan proyek ini",
        hint: "Menghindari revisi berulang karena perbedaan sudut pandang.",
        type: "single_choice",
        options: [
          "Pengambil keputusan akhir",
          "Ikut menentukan",
          "Pengguna sehari-hari",
          "Mewakili pemilik",
          "Belum tahu",
        ],
      },
      {
        key: "preferred_channel",
        label: "Saluran komunikasi yang disukai",
        hint: "Untuk pemberitahuan saat brief siap atau ada pertanyaan lanjutan.",
        type: "single_choice",
        options: ["Email", "WhatsApp", "Komentar di portal saja", "Belum tahu"],
      },
      {
        key: "preferred_contact_hours",
        label: "Hari dan jam paling nyaman untuk dihubungi",
        hint: "Hanya dipakai bila ada hal mendesak di luar portal.",
        placeholder: "Contoh: Senin-Jumat pukul 10.00-16.00 WIB",
        type: "short_text",
        allowUnknownToggle: true,
      },
      {
        key: "other_stakeholders",
        label: "Orang lain yang perlu dilibatkan",
        hint: "Nama, jabatan, atau email tim lain yang perlu meninjau brief.",
        placeholder: "Contoh: Sari (Kepala Keuangan, sari@usaha.id)",
        type: "short_text",
        allowUnknownToggle: true,
      },
      {
        key: "budget_approver",
        label: "Siapa yang memberi persetujuan akhir untuk biaya",
        hint: "Isi jika pengambil keputusan anggaran berbeda dari Anda.",
        placeholder: "Contoh: Direktur Utama",
        type: "short_text",
        allowUnknownToggle: true,
      },
    ],
  },
  {
    id: "C",
    title: "Masalah dan tujuan",
    shortTitle: "Masalah",
    durationLabel: "4 menit",
    subtitle: "Ceritakan kendala nyata di lapangan dan hasil yang ingin dicapai.",
    fields: [
      {
        key: "main_problem",
        label: "Tuliskan masalah utama dengan kata-kata Anda sendiri",
        hint: "Fokus pada kendala sehari-hari, tidak perlu memikirkan istilah teknis.",
        placeholder: "Contoh: admin mengetik ulang data invoice ke spreadsheet tiap hari dan sering salah",
        type: "long_text",
        required: true,
      },
      {
        key: "problem_duration",
        label: "Sudah berapa lama masalah ini terjadi",
        hint: "Membantu melihat urgensi dan penumpukan data lama.",
        type: "single_choice",
        options: ["Di bawah 3 bulan", "3 sampai 12 bulan", "lebih dari satu tahun", "Belum tahu"],
      },
      {
        key: "felt_impacts",
        label: "Dampak yang paling terasa",
        hint: "Pilih semua yang paling sering mengganggu operasional Anda.",
        type: "multi_choice",
        options: [
          "Waktu terbuang",
          "Biaya membengkak",
          "Banyak kesalahan",
          "Keluhan pelanggan",
          "Data hilang atau tidak akurat",
          "Pertumbuhan terhambat",
          "Sulit mengawasi",
          "Lainnya",
          "Belum tahu",
        ],
      },
      {
        key: "estimated_monthly_loss",
        label: "Perkiraan kerugian per bulan akibat masalah ini",
        hint: "Boleh berupa jam kerja terbuang atau nilai rupiah kasar.",
        type: "range",
        options: [
          "Di bawah 10 jam kerja / di bawah Rp2 juta",
          "10 sampai 40 jam kerja / Rp2 sampai 10 juta",
          "Di atas 40 jam kerja / di atas Rp10 juta",
          "Belum tahu",
        ],
      },
      {
        key: "expected_outcomes",
        label: "Hasil yang diharapkan dalam 3 bulan",
        hint: "Menentukan prioritas fitur mana yang harus dikerjakan lebih dulu.",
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
        key: "success_metric",
        label: "Ukuran keberhasilan",
        hint: "Angka atau kondisi konkret yang menandakan proyek ini berhasil.",
        placeholder: "Contoh: waktu rekap harian turun dari 3 jam menjadi 30 menit",
        type: "long_text",
        allowUnknownToggle: true,
      },
      {
        key: "previous_attempts",
        label: "Yang sudah pernah dicoba sebelumnya",
        hint: "Aplikasi atau cara kerja lama dan alasan mengapa belum berhasil.",
        placeholder: "Contoh: pernah pakai aplikasi X tapi tim kasir kesulitan karena terlalu banyak menu",
        type: "long_text",
        allowUnknownToggle: true,
      },
      {
        key: "trigger_now",
        label: "Pemicu proyek ini dimulai sekarang",
        hint: "Membantu menyelaraskan jadwal prioritas pengerjaan.",
        placeholder: "Contoh: pertumbuhan pesanan, karyawan keluar, audit, keluhan besar",
        type: "long_text",
        allowUnknownToggle: true,
      },
    ],
  },
  {
    id: "D",
    title: "Proses yang berjalan sekarang",
    shortTitle: "Proses",
    durationLabel: "5 menit",
    subtitle: "Pilih maksimal 5 proses yang paling ingin dibenahi terlebih dahulu.",
    fields: [
      {
        key: "selected_processes",
        label: "Pilih proses yang ingin dibenahi",
        hint: "Maksimal 5 proses per pengajuan agar tahap awal tetap fokus dan cepat selesai.",
        type: "multi_choice",
        required: true,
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
    id: "E",
    title: "Alat dan data yang sudah ada",
    shortTitle: "Alat & Data",
    durationLabel: "3 menit",
    subtitle: "Memetakan aplikasi saat ini dan kondisi data sebelum migrasi atau integrasi.",
    fields: [
      {
        key: "current_software",
        label: "Perangkat lunak yang dipakai sekarang",
        hint: "Pilih semua alat bantu yang rutin digunakan tim.",
        type: "multi_choice",
        options: [
          "Excel atau Sheets",
          "WhatsApp",
          "Aplikasi akuntansi (misalnya Accurate, Jurnal, Zahir)",
          "Aplikasi kasir atau POS",
          "ERP",
          "CRM",
          "Marketplace (misalnya Shopee, TikTok Shop)",
          "Payment gateway (misalnya Midtrans, Xendit)",
          "Lainnya",
          "Belum tahu",
        ],
      },
      {
        key: "software_versions",
        label: "Nama aplikasi dan versi, bila ada",
        hint: "Membantu mengecek dukungan integrasi dari aplikasi tersebut.",
        placeholder: "Contoh: Accurate Online, Moka POS, Google Workspace",
        type: "long_text",
        allowUnknownToggle: true,
      },
      {
        key: "data_storage_locations",
        label: "Tempat data penting disimpan",
        hint: "Menentukan sumber data saat memindahkan riwayat usaha Anda.",
        type: "multi_choice",
        options: [
          "Spreadsheet",
          "Aplikasi pihak ketiga",
          "Server sendiri",
          "Kertas",
          "Kepala orang tertentu",
          "Belum tahu",
        ],
      },
      {
        key: "data_volume",
        label: "Perkiraan volume data",
        hint: "Contoh: jumlah daftar pelanggan, produk, atau riwayat nota.",
        type: "range",
        options: ["Di bawah 1.000 baris", "1.000 sampai 100.000", "di atas 100.000", "Belum tahu"],
      },
      {
        key: "data_cleanliness",
        label: "Kerapian data saat ini",
        hint: "Apakah kode barang dan nama pelanggan sudah konsisten atau masih ganda.",
        type: "single_choice",
        options: ["Rapi dan konsisten", "Sebagian rapi", "Berantakan", "Belum tahu"],
      },
      {
        key: "exportable_csv",
        label: "Data bisa diekspor ke CSV atau Excel",
        hint: "Menentukan kemudahan pemindahan data awal.",
        type: "single_choice",
        options: ["Ya", "Tidak", "Belum tahu"],
      },
      {
        key: "has_api",
        label: "Aplikasi yang dipakai punya API atau integrasi",
        hint: "API memungkinkan dua aplikasi bertukar data otomatis.",
        type: "single_choice",
        options: ["Ya", "Tidak", "Belum tahu"],
      },
      {
        key: "legacy_must_keep",
        label: "Sistem lama yang wajib tetap dipakai",
        hint: "Sebutkan sistem yang tidak boleh diganti beserta alasannya.",
        placeholder: "Contoh: Accurate tetap dipakai bagian pajak karena sudah sesuai format konsultan",
        type: "long_text",
        allowUnknownToggle: true,
      },
      {
        key: "system_access_holder",
        label: "Siapa yang memegang akses ke sistem atau data tersebut",
        hint: "Cukup sebutkan peran saja (jangan tulis kata sandi atau akun di sini).",
        placeholder: "Contoh: Kepala Keuangan dan Staf Admin Gudang",
        type: "short_text",
        allowUnknownToggle: true,
      },
      {
        key: "sample_data_files",
        label: "Contoh data (disamarkan)",
        hint: "Unggah foto/PDF beberapa baris contoh saja tanpa nama/nomor pribadi pelanggan.",
        type: "upload",
      },
    ],
  },
  {
    id: "F",
    title: "Pengguna dan lingkungan kerja",
    shortTitle: "Pengguna",
    durationLabel: "2 menit",
    subtitle: "Menyesuaikan antarmuka dengan perangkat dan kebiasaan tim di lapangan.",
    fields: [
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
          "HR",
          "Supervisor",
          "Pelanggan atau mitra",
          "Lainnya",
          "Belum tahu",
        ],
      },
      {
        key: "user_count_per_role",
        label: "Perkiraan jumlah pengguna per peran",
        hint: "Membantu merancang manajemen hak akses dan performa.",
        placeholder: "Contoh: 1 pemilik, 3 admin, 8 kasir",
        type: "short_text",
        allowUnknownToggle: true,
      },
      {
        key: "tech_comfort",
        label: "Kenyamanan pengguna dengan teknologi",
        hint: "Menentukan seberapa ringkas alur tombol dan panduan yang dibutuhkan.",
        type: "single_choice",
        options: ["Terbiasa", "Cukup", "Perlu pendampingan", "Belum tahu"],
      },
      {
        key: "devices_used",
        label: "Perangkat yang dipakai",
        hint: "Agar ukuran tombol dan tata letak pas di layar kerja harian.",
        type: "multi_choice",
        options: ["Ponsel", "Laptop atau PC", "Tablet", "Mesin kasir", "Lainnya", "Belum tahu"],
      },
      {
        key: "work_locations",
        label: "Lokasi bekerja",
        hint: "Menentukan apakah antarmuka harus siap dipakai sambil bergerak.",
        type: "multi_choice",
        options: ["Kantor", "Toko atau outlet", "Gudang", "Lapangan", "Rumah", "Belum tahu"],
      },
      {
        key: "internet_condition",
        label: "Kondisi internet di lokasi kerja",
        hint: "Membantu merancang ketahanan penyimpanan data saat sinyal lemah.",
        type: "single_choice",
        options: ["Stabil", "Kadang putus", "Sering putus", "Belum tahu"],
      },
      {
        key: "offline_need",
        label: "Kebutuhan tetap bisa dipakai saat internet putus",
        hint: "Mode offline membutuhkan sinkronisasi tambahan.",
        type: "single_choice",
        options: ["Wajib", "Lebih baik ada", "Tidak perlu", "Belum tahu"],
      },
      {
        key: "interface_languages",
        label: "Bahasa antarmuka",
        hint: "Pilihan bahasa menu dan tombol yang paling dipahami staf.",
        type: "multi_choice",
        options: ["Indonesia", "Inggris", "Lainnya"],
      },
    ],
  },
  {
    id: "G",
    title: "Kebutuhan fitur dan otomasi",
    shortTitle: "Fitur",
    durationLabel: "3 menit",
    subtitle: "Memisahkan hal yang wajib ada sejak hari pertama dan yang bisa menyusul.",
    fields: [
      {
        key: "must_have_features",
        label: "Fitur yang wajib ada",
        hint: "Tuliskan dalam bentuk poin, urutkan dari yang paling mendesak.",
        placeholder: "Contoh:\n1. Input pesanan cabang\n2. Potong stok otomatis\n3. Rekap kas harian",
        type: "long_text",
        allowUnknownToggle: true,
      },
      {
        key: "nice_to_have_features",
        label: "Fitur yang bagus bila ada",
        hint: "Fitur tambahan yang boleh dikerjakan pada tahap berikutnya.",
        placeholder: "Contoh: program poin loyalitas pelanggan",
        type: "long_text",
        allowUnknownToggle: true,
      },
      {
        key: "expected_automations",
        label: "Otomasi yang diharapkan",
        hint: "Pilih pekerjaan berulang yang ingin dibantu oleh sistem.",
        type: "multi_choice",
        options: [
          "Input data otomatis dari dokumen atau invoice",
          "Pengingat dan penjadwalan",
          "Laporan terjadwal",
          "Rekonsiliasi",
          "Notifikasi WhatsApp atau email",
          "Persetujuan bertingkat",
          "Chatbot pelanggan",
          "Ringkasan atau analisis berbasis AI",
          "Lainnya",
          "Belum tahu",
        ],
      },
      {
        key: "special_business_rules",
        label: "Aturan bisnis khusus",
        hint: "Ketentuan perhitungan atau persetujuan yang unik di usaha Anda.",
        placeholder: "Contoh: diskon bertingkat untuk grosir, komisi sales 2%, batas diskon kasir maks 10%",
        type: "long_text",
        allowUnknownToggle: true,
      },
      {
        key: "required_reports",
        label: "Laporan yang dibutuhkan",
        hint: "Sebutkan nama laporan, siapa yang membaca, dan seberapa sering.",
        placeholder: "Contoh: Laporan laba kotor harian untuk Pemilik tiap malam",
        type: "long_text",
        allowUnknownToggle: true,
      },
      {
        key: "required_integrations",
        label: "Integrasi yang dibutuhkan",
        hint: "Layanan pihak ketiga yang harus tersambung (kurir, akuntansi, pembayaran).",
        placeholder: "Contoh: Midtrans untuk QRIS dan Accurate untuk jurnal bulanan",
        type: "long_text",
        allowUnknownToggle: true,
      },
      {
        key: "liked_reference_links",
        label: "Contoh sistem atau aplikasi yang disukai",
        hint: "Tautan atau nama aplikasi sebagai gambaran rasa dan alur yang nyaman.",
        placeholder: "Contoh: https://contoh-aplikasi.id atau tampilan seperti Notion",
        type: "links",
        allowUnknownToggle: true,
      },
    ],
  },
  {
    id: "H",
    title: "Batas penggunaan AI",
    shortTitle: "Batas AI",
    durationLabel: "1 menit",
    subtitle: "Menjaga otomasi cerdas tetap aman dan selalu berada di bawah kendali manusia.",
    fields: [
      {
        key: "ai_experience",
        label: "Pengalaman memakai AI di bisnis",
        hint: "Membantu menyesuaikan seberapa bertahap fitur bantuan AI diperkenalkan.",
        type: "single_choice",
        options: ["Belum pernah", "Sudah mencoba", "Sudah rutin", "Belum tahu"],
      },
      {
        key: "ai_concerns",
        label: "Kekhawatiran soal AI",
        hint: "Agar kami merancang pengaman yang tepat sesuai kekhawatiran Anda.",
        type: "multi_choice",
        options: [
          "Akurasi",
          "Privasi data",
          "Biaya",
          "Ketergantungan",
          "Karyawan menolak",
          "Tidak ada",
          "Belum tahu",
        ],
      },
      {
        key: "ai_allowed_actions",
        label: "Tindakan yang boleh dilakukan otomatis tanpa persetujuan manusia",
        hint: "Menentukan batas tegas peran asisten AI vs keputusan manusia.",
        type: "multi_choice",
        options: [
          "Hanya menyarankan",
          "Mengisi draf lalu perlu persetujuan",
          "Menjalankan tindakan berisiko rendah",
          "Lainnya",
          "Belum tahu",
        ],
      },
      {
        key: "ai_forbidden_data",
        label: "Data yang tidak boleh diproses AI",
        hint: "Data sensitif yang wajib diproses secara konvensional saja.",
        placeholder: "Contoh: data gaji karyawan, data kesehatan pasien, kontrak rahasia",
        type: "long_text",
        allowUnknownToggle: true,
      },
    ],
  },
  {
    id: "I",
    title: "Data, keamanan, dan regulasi",
    shortTitle: "Keamanan",
    durationLabel: "2 menit",
    subtitle: "Memastikan pembagian hak akses dan penyimpanan data sesuai kebutuhan usaha.",
    notice:
      "Catatan: Formulir ini tidak menggantikan audit keamanan atau sertifikasi, dan kebutuhan kepatuhan formal dibahas sebagai ruang lingkup terpisah.",
    fields: [
      {
        key: "sensitive_data_types",
        label: "Jenis data sensitif yang akan ada di sistem",
        hint: "Membantu menentukan enkripsi dan pembatasan akses per peran.",
        type: "multi_choice",
        options: [
          "Data pelanggan",
          "Data keuangan",
          "Data karyawan",
          "Data kesehatan",
          "Dokumen legal",
          "Tidak ada",
          "Belum tahu",
        ],
      },
      {
        key: "regulatory_obligations",
        label: "Kewajiban regulasi atau audit yang relevan",
        hint: "Aturan pelaporan pajak atau standar sektor yang wajib dipenuhi.",
        placeholder: "Contoh: pajak PPN, audit tahunan akuntan publik, regulasi klinik",
        type: "long_text",
        allowUnknownToggle: true,
      },
      {
        key: "access_boundaries",
        label: "Siapa boleh melihat apa",
        hint: "Batasan data antar peran agar informasi sensitif tidak terbuka ke semua staf.",
        placeholder: "Contoh: kasir tidak boleh melihat laporan laba dan harga modal",
        type: "long_text",
        allowUnknownToggle: true,
      },
      {
        key: "audit_log_need",
        label: "Kebutuhan catatan aktivitas (audit log)",
        hint: "Mencatat riwayat siapa mengubah atau menghapus data beserta waktunya.",
        type: "single_choice",
        options: ["Wajib", "Lebih baik ada", "Tidak perlu", "Belum tahu"],
      },
      {
        key: "data_residency",
        label: "Kebutuhan lokasi penyimpanan data",
        hint: "Apakah data wajib berada di pusat data wilayah Indonesia.",
        type: "single_choice",
        options: ["Harus di Indonesia", "Tidak masalah", "Belum tahu"],
      },
      {
        key: "data_retention_policy",
        label: "Kebijakan penyimpanan dan penghapusan data",
        hint: "Perkiraan berapa lama arsip transaksi harus disimpan.",
        placeholder: "Contoh: arsip faktur disimpan minimal 5 tahun",
        type: "long_text",
        allowUnknownToggle: true,
      },
    ],
  },
  {
    id: "J",
    title: "Waktu, anggaran, dan kesiapan",
    shortTitle: "Jadwal & Biaya",
    durationLabel: "2 menit",
    subtitle: "Menyelaraskan ruang lingkup tahap awal dengan target dan kapasitas tim Anda.",
    fields: [
      {
        key: "target_timeline",
        label: "Target waktu yang diharapkan",
        hint: "Membantu menentukan pecahan rilis bertahap yang realistis.",
        type: "single_choice",
        options: ["Secepatnya", "1 bulan", "3 bulan", "Fleksibel", "Belum tahu"],
      },
      {
        key: "timeline_reason",
        label: "Alasan di balik target waktu",
        hint: "Konteks penting di balik pemilihan target waktu di atas.",
        placeholder: "Contoh: musim ramai Lebaran, audit tahunan, pembukaan cabang baru",
        type: "long_text",
        allowUnknownToggle: true,
      },
      {
        key: "fixed_date_event",
        label: "Tanggal atau peristiwa tetap yang tidak boleh terlewat",
        hint: "Isi jika ada tanggal peluncuran atau tenggat kontrak tertentu.",
        placeholder: "Contoh: 15 Januari 2027 (pembukaan cabang baru)",
        type: "short_text",
        allowUnknownToggle: true,
      },
      {
        key: "monthly_budget_range",
        label: "Kisaran anggaran bulanan yang nyaman",
        hint: "Boleh perkiraan kasar agar rekomendasi paket dan cakupan langsung realistis.",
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
        key: "budget_approval_process",
        label: "Proses persetujuan anggaran di perusahaan",
        hint: "Siapa yang meninjau dan perkiraan lama proses persetujuannya.",
        placeholder: "Contoh: direktur keuangan meninjau dalam 3 hari kerja",
        type: "long_text",
        allowUnknownToggle: true,
      },
      {
        key: "daily_pic",
        label: "Penanggung jawab harian dari pihak Anda",
        hint: "Orang yang akan mengecek hasil kerja dan menjawab klarifikasi di portal.",
        placeholder: "Contoh: Andi - Kepala Operasional",
        type: "short_text",
        allowUnknownToggle: true,
      },
      {
        key: "pic_weekly_hours",
        label: "Waktu yang bisa disediakan penanggung jawab per minggu",
        hint: "Untuk memberi umpan balik tertulis dan menguji fitur baru.",
        type: "range",
        options: [
          "Di bawah 1 jam",
          "1 sampai 3 jam",
          "3 sampai 8 jam",
          "di atas 8 jam",
          "Belum tahu",
        ],
      },
      {
        key: "tech_access_readiness",
        label: "Kesiapan memberi akses teknis",
        hint: "Kredensial tidak ditulis di sini; ini hanya mengukur kesiapan saat onboarding nanti.",
        type: "single_choice",
        options: ["Siap sekarang", "Perlu persetujuan dulu", "Belum tahu"],
      },
      {
        key: "training_need",
        label: "Kebutuhan pelatihan pengguna",
        hint: "Menentukan format dokumentasi dan panduan pemakaian tim Anda.",
        type: "single_choice",
        options: ["Panduan tertulis cukup", "Perlu sesi pelatihan", "Belum tahu"],
      },
    ],
  },
  {
    id: "K",
    title: "Aset pendukung",
    shortTitle: "Aset",
    durationLabel: "2 menit · opsional",
    subtitle: "Seluruh kolom di langkah ini opsional. Tambahkan berkas atau penjelasan jika tersedia.",
    fields: [
      {
        key: "brand_assets_files",
        label: "Logo dan panduan merek",
        hint: "Unggah gambar/PDF atau tempel tautan folder merek Anda.",
        placeholder: "Contoh: https://drive.google.com/...",
        type: "upload",
        linksKey: "brand_assets_links",
      },
      {
        key: "sop_documents",
        label: "Dokumen SOP, formulir kertas, atau laporan contoh",
        hint: "Samarkan data pribadi atau nomor kontak pelanggan sebelum mengunggah.",
        type: "upload",
      },
      {
        key: "voice_note_transcript",
        label: "Rekaman suara penjelasan bebas",
        hint: "Maksimal 3 menit. Ceritakan apa saja yang menurut Anda penting, lalu periksa hasilnya.",
        placeholder: "Hasil transkrip suara atau catatan bebas akan tampil di sini...",
        type: "voice",
      },
      {
        key: "process_screenshots_files",
        label: "Tangkapan layar atau rekaman layar proses sekarang",
        hint: "Unggah tangkapan layar atau tautan video layar alur kerja yang ada.",
        placeholder: "Contoh: https://loom.com/share/...",
        type: "upload",
        linksKey: "process_screenshots_links",
      },
      {
        key: "competitor_references",
        label: "Kompetitor atau referensi yang dikagumi",
        hint: "Tautan situs atau aplikasi yang menurut Anda nyaman dipakai.",
        placeholder: "Contoh: https://referensi-bagus.id",
        type: "links",
        allowUnknownToggle: true,
      },
    ],
  },
  {
    id: "L",
    title: "Tinjau dan kirim",
    shortTitle: "Tinjau",
    durationLabel: "1 menit",
    subtitle: "Periksa ringkasan jawaban Anda. Anda dapat menyunting langkah mana pun sebelum mengirim.",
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
          { key: "fnb_outlets_peak", label: "Jumlah outlet dan jam paling sibuk", placeholder: "Contoh: 4 outlet, jam sibuk 11.30-14.00 & 18.00-21.00" },
          { key: "fnb_menu_changes", label: "Jumlah menu aktif dan seberapa sering berubah", placeholder: "Contoh: 65 menu, berubah tiap musim / 3 bulan" },
          { key: "fnb_ingredients_recipe", label: "Cara mengelola bahan baku dan resep (kertas, spreadsheet, sistem)", placeholder: "Contoh: resep masih di Excel, stok bahan dicek manual tiap malam" },
          { key: "fnb_sales_channels", label: "Kanal penjualan (dine-in, bawa pulang, aplikasi pesan antar)", placeholder: "Contoh: dine-in, takeaway, GoFood, GrabFood" },
          { key: "fnb_promo_policy", label: "Kebijakan diskon, paket, dan promo", placeholder: "Contoh: paket hemat makan siang, diskon member 10%" },
          { key: "fnb_waste_logging", label: "Pencatatan limbah atau sisa bahan", placeholder: "Contoh: belum dicatat rapi / dicatat di buku dapur" },
        ],
      };
    case "Retail":
    case "Distributor atau grosir":
      return {
        title: "Pertanyaan Khusus Retail & Distributor",
        fields: [
          { key: "ret_sku_warehouses", label: "Jumlah SKU dan jumlah gudang", placeholder: "Contoh: 1.500 SKU di 2 gudang" },
          { key: "ret_pricing_tiers", label: "Skema harga (harga bertingkat, harga per pelanggan)", placeholder: "Contoh: harga ecer, grosir, dan khusus agen" },
          { key: "ret_suppliers_po", label: "Jumlah supplier aktif dan cara memesan ke mereka", placeholder: "Contoh: 25 supplier, pesan lewat WhatsApp PO" },
          { key: "ret_return_policy", label: "Kebijakan retur", placeholder: "Contoh: retur maksimal 7 hari jika barang cacat" },
          { key: "ret_delivery_mode", label: "Pengiriman sendiri atau lewat jasa kurir", placeholder: "Contoh: armada sendiri dalam kota, JNE/J&T luar kota" },
          { key: "ret_receivables_terms", label: "Piutang pelanggan dan tenggat pembayaran", placeholder: "Contoh: tempo 14 atau 30 hari untuk toko langganan" },
        ],
      };
    case "Jasa profesional":
      return {
        title: "Pertanyaan Khusus Jasa & Proyek",
        fields: [
          { key: "svc_pricing_model", label: "Jenis layanan dan cara menentukan harga (per jam, per proyek, langganan)", placeholder: "Contoh: jasa konsultan pajak bulanan dan per proyek audit" },
          { key: "svc_booking_schedule", label: "Cara mencatat jadwal atau pemesanan", placeholder: "Contoh: Google Calendar dan spreadsheet admin" },
          { key: "svc_billing_volume", label: "Siklus penagihan dan jumlah invoice per bulan", placeholder: "Contoh: tiap tanggal 1, sekitar 80 invoice/bulan" },
          { key: "svc_job_tracking", label: "Cara melacak status pekerjaan tiap klien", placeholder: "Contoh: grup WhatsApp internal dan checklist Excel" },
          { key: "svc_client_portal", label: "Kebutuhan portal untuk pelanggan Anda", placeholder: "Contoh: klien bisa unduh laporan dan cek tagihan sendiri" },
          { key: "svc_contracts_docs", label: "Kontrak dan dokumen yang sering dibuat", placeholder: "Contoh: surat penawaran, kontrak kerja, berita acara" },
        ],
      };
    case "Manufaktur":
      return {
        title: "Pertanyaan Khusus Manufaktur",
        fields: [
          { key: "mfg_products_stages", label: "Jumlah produk dan tahapan produksi", placeholder: "Contoh: 20 produk jadi, 5 tahap produksi" },
          { key: "mfg_bom", label: "Daftar bahan baku per produk (BOM) dan cara mengelolanya", placeholder: "Contoh: formula bahan disimpan di Excel kepala produksi" },
          { key: "mfg_output_waste", label: "Pencatatan hasil produksi dan sisa bahan", placeholder: "Contoh: dicatat di formulir kertas per shift" },
          { key: "mfg_qc_defects", label: "Kontrol kualitas dan pencatatan cacat", placeholder: "Contoh: pengecekan manual sebelum pengemasan" },
          { key: "mfg_machine_schedule", label: "Perencanaan produksi dan jadwal mesin", placeholder: "Contoh: jadwal mingguan dibuat tiap hari Sabtu" },
          { key: "mfg_batch_serial", label: "Pelacakan batch atau nomor seri", placeholder: "Contoh: wajib nomor batch untuk tanggal kedaluwarsa" },
        ],
      };
    default:
      return {
        title: "Catatan Khusus Industri Anda",
        fields: [
          {
            key: "other_industry_notes",
            label: "Hal khusus di industri kami",
            placeholder: "Contoh: alur izin khusus, satuan ukur unik, atau cara kerja yang tidak biasa",
          },
        ],
      };
  }
}

export const PROCESS_BLOCK_FIELDS = {
  frequencyOptions: ["Beberapa kali sehari", "Harian", "Mingguan", "Bulanan", "Belum tahu"],
  durationOptions: ["Di bawah 15 menit", "15 sampai 60 menit", "1 sampai 3 jam", "lebih dari 3 jam", "Belum tahu"],
  toolOptions: ["Kertas", "Excel atau Sheets", "WhatsApp", "Aplikasi tertentu", "Lainnya"],
};

export interface DiscoveryValidationError {
  stepId: DiscoveryStepId;
  fieldKey: string;
  label: string;
  message: string;
}

export function validateDiscoverySubmission(answers: DiscoveryAnswers): DiscoveryValidationError[] {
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
  if (!answers.what_you_sell?.trim()) {
    errors.push({
      stepId: "A",
      fieldKey: "what_you_sell",
      label: "Apa yang dijual dan kepada siapa",
      message: "Jelaskan secara singkat apa yang dijual dan kepada siapa.",
    });
  }
  if (!answers.employee_count?.trim()) {
    errors.push({
      stepId: "A",
      fieldKey: "employee_count",
      label: "Jumlah karyawan",
      message: "Pilih rentang jumlah karyawan.",
    });
  }
  if (!answers.contact_name_role?.trim()) {
    errors.push({
      stepId: "B",
      fieldKey: "contact_name_role",
      label: "Nama dan jabatan Anda",
      message: "Isi nama dan jabatan Anda sebagai kontak utama.",
    });
  }
  if ((answers.main_problem?.trim().length ?? 0) < 5) {
    errors.push({
      stepId: "C",
      fieldKey: "main_problem",
      label: "Masalah utama",
      message: "Tuliskan masalah utama minimal 5 karakter.",
    });
  }
  if (!answers.expected_outcomes || answers.expected_outcomes.length === 0) {
    errors.push({
      stepId: "C",
      fieldKey: "expected_outcomes",
      label: "Hasil yang diharapkan dalam 3 bulan",
      message: "Pilih minimal 1 hasil yang diharapkan.",
    });
  }
  const procs = answers.selected_processes ?? [];
  if (procs.length === 0) {
    errors.push({
      stepId: "D",
      fieldKey: "selected_processes",
      label: "Pilih proses yang ingin dibenahi",
      message: "Pilih minimal 1 proses yang ingin dibenahi.",
    });
  } else if (procs.length > 5) {
    errors.push({
      stepId: "D",
      fieldKey: "selected_processes",
      label: "Pilih proses yang ingin dibenahi",
      message: "Maksimal 5 proses per pengajuan.",
    });
  }
  if (!answers.consent_brief_usage) {
    errors.push({
      stepId: "L",
      fieldKey: "consent_brief_usage",
      label: "Persetujuan penyusunan brief",
      message: "Centang persetujuan penggunaan jawaban untuk penyusunan brief.",
    });
  }
  if (!answers.consent_no_secrets) {
    errors.push({
      stepId: "L",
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
    mainText =
      trimmed === "Lainnya" && otherText ? `Lainnya (${otherText})` : trimmed;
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
    if (step.id === "L") continue;
    const entries: DiscoverySummaryEntry[] = [];

    for (const field of step.fields) {
      const display = formatFieldDisplay(answers, field);
      if (display) {
        entries.push({ label: field.label, value: display });
      } else if (includeEmpty) {
        entries.push({ label: field.label, value: emptyPlaceholder });
      }
    }

    if (step.id === "D") {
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
    if (step.id === "L") {
      if (answers.consent_brief_usage && answers.consent_no_secrets) count++;
      continue;
    }
    const hasField = step.fields.some((f) => Boolean(formatFieldDisplay(answers, f)));
    const hasIndustry =
      step.id === "D" &&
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

  pushList("Contoh data", answers.sample_data_files);
  pushList("Logo & panduan merek", answers.brand_assets_files);
  pushList("Dokumen SOP & laporan", answers.sop_documents);
  pushList("Tangkapan layar proses", answers.process_screenshots_files);

  if (answers.process_details) {
    for (const [procName, block] of Object.entries(answers.process_details)) {
      pushList(`Contoh proses: ${procName}`, block.sample_files);
    }
  }

  return entries;
}
