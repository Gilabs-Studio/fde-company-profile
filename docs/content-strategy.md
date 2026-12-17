# Strategi Konten, SEO, dan AI Visibility GiLabs

Dokumen ini menjadi panduan handoff untuk agent dan tim engineering yang membangun halaman publik, studi kasus, halaman solusi, serta artikel blog di `https://gilabs.id`. Seluruh aturan teknis HTML, metadata, JSON-LD, dan anti-AI-slop mengacu pada [docs/seo-standart.md](./seo-standart.md) serta panduan gaya menulis manusia di [docs/human-writing-playbook.md](./human-writing-playbook.md).

---

## 1. Tujuan & Positioning Utama

- **Positioning inti:** GiLabs adalah tim software engineering on-demand (Forward Deployed Engineering as a Service). Dari masalah bisnis ke software siap produksi, melalui satu langganan bulanan.
- **Prinsip utama konten:** Jual solusi untuk masalah operasional spesifik, bukan sekadar kategori nama software. ERP, CRM, POS, dashboard, dan automasi adalah bentuk solusi yang dibangun, bukan batas kaku penawaran.
- **Dua tipe calon pelanggan:**
  - **Tipe A (Sudah tahu nama software):** Misalnya mencari "jasa pembuatan ERP distributor", "jasa pembuatan CRM custom", atau "aplikasi HRIS".
  - **Tipe B (Baru tahu masalah operasionalnya, prioritas utama):** Misalnya mencari cara mengatasi laporan harian 20 cabang di Excel, cara memantau teknisi lapangan, cara menghitung komisi sales otomatis, atau cara membuat sistem approval pembelian internal. Tipe B jarang mengetik istilah "ERP" atau "software house", tetapi memiliki niat beli yang sangat kuat ketika menemukan solusi yang tepat.

---

## 2. Identitas Kanonik Perusahaan (Konsisten di Semua Kanal)

| Atribut | Nilai Baku |
| :--- | :--- |
| **Nama Merek** | GiLabs |
| **Badan Hukum** | PT Griya Innovations Labs |
| **Domain Utama** | `https://gilabs.id` |
| **Lokasi** | Semarang, Indonesia |
| **Kategori** | Software Engineering / Custom Software Development |
| **Model Bisnis** | Forward Deployed Engineering as a Service (FDE DaaS) |
| **Harga Mulai** | Rp4.500.000/bulan (Starter), Rp8.000.000/bulan (Growth), Rp14.000.000/bulan (Scale) |
| **Cakupan Layanan** | Custom ERP, CRM, Internal Business Apps, Workflow Automation, Dashboard, POS, Mobile Apps |
| **Kepemilikan** | 100% source code, skema database, dan infrastruktur milik klien |

---

## 3. Aturan Komunikasi Harga & Ekspektasi Langganan

1. **Jual kapasitas engineering, bukan software jadi.** Jangan pernah menulis kalimat seperti "Buat ERP lengkap mulai Rp4,5 juta/bulan" yang menimbulkan ekspektasi seluruh sistem enterprise selesai dalam 30 hari.
2. **Framing yang wajib dipakai:**
   - Harga mulai Rp4.500.000/bulan adalah langganan kapasitas engineering bulanan.
   - Pekerjaan dieksekusi bertahap per fitur/tugas sesuai kapasitas slot aktif paralel tiap paket (Starter 1 tugas aktif, Growth 2 tugas paralel, Scale hingga 4 tugas paralel).
   - Bulan pertama umumnya memetakan alur kerja, menyiapkan fondasi (autentikasi, peran pengguna, master data), dan merilis modul pertama yang sudah bisa diuji oleh tim.
   - Seluruh source code menjadi milik klien sesuai perjanjian; infrastruktur dan hosting mengikuti kesepakatan milik klien; maintenance mengikuti cakupan langganan.
3. **Standar estimasi pengerjaan tugas (TERSELARASKAN):**
   - Seluruh halaman publik dan portal (`landing.service.ts`, `PricingSection.tsx`, `TermsOfUseView.tsx`, `SubscriptionCard.tsx`, `FaqSection.tsx`, serta studi kasus) telah diseragamkan memakai **estimasi 1-7 hari kerja per tugas*** tergantung tingkat kerumitan.
   - Jangan menulis angka lain (seperti `1-3 hari kerja` atau `3-7 hari kerja`) untuk estimasi pengerjaan tugas B2B agar tidak memicu perbedaan ekspektasi.

---

## 4. Arsitektur Informasi (Rute Publik)

| Rute | Peran & Search Intent | Status |
| :--- | :--- | :--- |
| `/` | Positioning FDE DaaS, bukti kerja, kepemilikan kode, penawaran utama | Aktif |
| `/cara-kerja` | Alur kerja langganan dari request backlog hingga rilis ke server klien | Aktif |
| `/pricing` | Perbandingan paket Starter, Growth, Scale, dan FAQ harga | Aktif |
| `/about-us` | Identitas PT Griya Innovations Labs di Semarang dan filosofi engineering | Aktif |
| `/industry` & `/industry/[slug]` | Pendekatan sistem per sektor industri (7 sektor) | Aktif |
| `/studi-kasus` & `/studi-kasus/[slug]` | Bukti implementasi nyata (4) dan skenario referensi masalah spesifik (5). Berfungsi ganda mengisi peran halaman Use Cases | Aktif |
| `/solusi/[slug]` | Halaman komersial berintent tinggi per kategori solusi (ERP, CRM, Internal Apps, Automation, DaaS) | Belum dibuat (Prioritas Minggu 2) |
| `/blog` & `/blog/[slug]` | Artikel problem-led, panduan FDE Indonesia, cost guide, dan otomasi AI (`BlogPosting` schema) | Aktif |
| `/daas-indonesia` | Halaman kategori komersial Developer as a Service (DaaS) Indonesia bergaya ultra-lean | Aktif |
| `/fde-indonesia` | Halaman kategori komersial Forward Deployed Engineer (FDE) Indonesia bergaya ultra-lean | Aktif |
| `/kalkulator-biaya-software` | Alat interaktif gratis perbandingan biaya In-House vs Software House vs DaaS GiLabs | Aktif |
| `/mahasiswa` | Penawaran proyek web mahasiswa Rp300rb terpisah dari B2B | Aktif |

**Keputusan arsitektur (ADR-025):** Tidak membuat pohon URL `/use-case/*` terpisah. Studi kasus berbentuk cerita masalah operasional sudah mengisi peran tersebut. Jika satu skenario masalah membutuhkan halaman penawaran komersial khusus di luar format studi kasus, promosikan ke `/solusi/[slug]` dan perbarui registri di bawah.

---

## 5. Registri Intent -> URL (Anti-Kanibalisasi)

Aturan keras: **Satu primary search intent hanya boleh dimiliki oleh satu URL.** Sebelum membuat halaman `/solusi/*` atau artikel `/blog/*` baru, periksa tabel ini dan perbarui tabel pada pull request yang sama.

| URL | Primary Keyword / Intent | Tipe Intent | Status |
| :--- | :--- | :--- | :--- |
| `/` | layanan pengembangan software berlangganan Indonesia | Commercial | Aktif |
| `/cara-kerja` | cara kerja forward deployed engineering subscription | Informational / Commercial | Aktif |
| `/pricing` | harga langganan jasa pembuatan software bulanan | Transactional | Aktif |
| `/about-us` | software house PT Griya Innovations Labs Semarang | Navigational / Local | Aktif |
| `/daas-indonesia` | developer as a service indonesia | Commercial / Transactional | Aktif |
| `/fde-indonesia` | jasa fde dan forward deployed engineer indonesia | Commercial / Transactional | Aktif |
| `/blog` | blog engineering dan sistem bisnis indonesia | Informational Hub | Aktif |
| `/blog/hercules-ai-app-builder-vs-software-custom-bisnis` | hercules ai app builder untuk bisnis indonesia | News / Commercial Investigation | Aktif |
| `/blog/ai-app-builder-vs-daas-indonesia` | ai app builder vs developer as a service | Commercial Investigation | Aktif |
| `/blog/xqc-vibe-coding-brutal-pelajaran-software-bisnis` | xqc vibe coding pelajaran software bisnis | News / Informational | Aktif |
| `/blog/mengenal-forward-deployed-engineer-indonesia` | apa itu forward deployed engineer indonesia | Informational | Aktif |
| `/blog/jasa-fde-vs-software-house-indonesia` | jasa fde vs software house indonesia | Commercial Investigation | Aktif |
| `/blog/jasa-forward-development-indonesia-panduan-bisnis` | jasa forward development indonesia | Commercial Investigation | Aktif |
| `/blog/cara-kerja-fde-untuk-perusahaan-non-tech` | cara kerja forward deployed engineer di perusahaan non tech | Informational | Aktif |
| `/blog/rekrut-developer-in-house-vs-daas-indonesia` | rekrut developer in house vs daas indonesia | Commercial Investigation | Aktif |
| `/blog/mengapa-ai-generated-apps-butuh-engineer` | risiko aplikasi hasil vibe coding tanpa engineer | Informational | Aktif |
| `/kalkulator-biaya-software` | kalkulator biaya pembuatan software dan aplikasi indonesia | Transactional / Utility | Aktif |
| `/mahasiswa` | jasa pembuatan web project mahasiswa murah | Transactional | Aktif |
| `/industry` | software bisnis custom per industri Indonesia | Commercial | Aktif |
| `/industry/fnb` | software sistem POS HPP restoran F&B | Commercial | Aktif |
| `/industry/retail` | software retail dan manajemen stok cabang | Commercial | Aktif |
| `/industry/distribusi-logistik` | software distributor dan logistik pengiriman | Commercial | Aktif |
| `/industry/jasa-profesional` | software manajemen proyek dan tagihan jasa profesional | Commercial | Aktif |
| `/industry/manufaktur` | software sistem produksi dan inventori manufaktur | Commercial | Aktif |
| `/industry/pendidikan-kesehatan` | software sistem klinik dan institusi pendidikan | Commercial | Aktif |
| `/industry/properti-konstruksi` | software manajemen proyek properti dan konstruksi | Commercial | Aktif |
| `/studi-kasus` | studi kasus software custom dan sistem internal bisnis | Commercial Investigation | Aktif |
| `/studi-kasus/salesview-erp-distributor-pos-crm` | platform ERP POS CRM terintegrasi | Commercial Investigation | Aktif |
| `/studi-kasus/crm-pharmaceutical-healthcare-ai` | CRM sales lapangan farmasi | Commercial Investigation | Aktif |
| `/studi-kasus/fiber-monitoring-proyek-lapangan` | aplikasi monitoring proyek lapangan | Commercial Investigation | Aktif |
| `/studi-kasus/sitama-manajemen-magang-polines` | sistem manajemen magang kampus | Commercial Investigation | Aktif |
| `/studi-kasus/sistem-sales-order-dan-penagihan-distributor` | sistem sales order dan penagihan distributor | Commercial Investigation | Aktif |
| `/studi-kasus/pos-resep-hpp-central-kitchen-fnb` | POS resep HPP central kitchen | Commercial Investigation | Aktif |
| `/studi-kasus/sistem-purchase-requisition-approval-bertingkat` | sistem purchase requisition approval bertingkat | Commercial Investigation | Aktif |
| `/studi-kasus/manajemen-teknisi-lapangan-work-order` | aplikasi manajemen teknisi lapangan | Commercial Investigation | Aktif |
| `/studi-kasus/dashboard-laporan-harian-multi-cabang` | dashboard laporan harian multi cabang | Commercial Investigation | Aktif |
| `/solusi/erp-custom` | jasa pembuatan ERP custom Indonesia | Transactional | Rencana |
| `/solusi/crm-custom` | jasa pembuatan CRM custom Indonesia | Transactional | Rencana |
| `/solusi/aplikasi-internal-bisnis` | jasa pembuatan sistem internal perusahaan | Transactional | Rencana |
| `/solusi/workflow-automation` | jasa workflow automation dan integrasi sistem | Transactional | Rencana |
| `/solusi/langganan-pengembangan-software` | software development subscription indonesia | Transactional | Digantikan oleh `/daas-indonesia` |

---

## 6. Backlog 30 Artikel & Pemetaan Anti-Kanibalisasi

Aturan pemetaan: contoh kanibal klasik seperti membuat 5 halaman terpisah untuk *Jasa Pembuatan ERP*, *Software ERP Custom*, *Custom ERP Development*, *Biaya Pembuatan ERP*, dan *Layanan Pengembangan ERP* dilarang. Kelimanya diserap ke maksimal dua URL berbeda intent: `/solusi/erp-custom` (komersial/jasa) dan `/blog/biaya-pembuatan-erp-custom` (panduan biaya).

### Cluster 1: Business Problems (Pemilik Bisnis & Manajer Operasional)

| No | Judul Rencana | Primary Query | Intent | Target URL | Wajib Link Ke | Status & Catatan |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Bisnis Masih Menggunakan Excel untuk Operasional? Kapan Harus Beralih ke Sistem Custom? | kapan bisnis beralih dari Excel ke sistem custom | Informational | `/blog/kapan-beralih-dari-excel-ke-sistem-custom` | `/studi-kasus/dashboard-laporan-harian-multi-cabang`, `/pricing` | Rencana |
| 2 | Cara Mengelola Banyak Cabang dalam Satu Dashboard | cara mengelola banyak cabang dalam satu dashboard | Informational | `/studi-kasus/dashboard-laporan-harian-multi-cabang` | `/industry/retail`, `/pricing` | Digabung dengan #4 di studi kasus multi-cabang; jika butuh artikel blog tersendiri, fokuskan khusus ke KPI manajemen lintas cabang agar tidak duplikat |
| 3 | Bagaimana Membuat Sistem Approval Internal Perusahaan? | cara membuat sistem approval internal perusahaan | Informational | `/blog/sistem-approval-internal-perusahaan` | `/studi-kasus/sistem-purchase-requisition-approval-bertingkat`, `/solusi/aplikasi-internal-bisnis` | Rencana (lintas jenis approval: cuti, reimbursement, pembelian; jangan duplikat detail PR) |
| 4 | Cara Mengotomatisasi Laporan Harian dari Banyak Cabang | cara otomatisasi laporan harian banyak cabang | Informational | `/studi-kasus/dashboard-laporan-harian-multi-cabang` | `/industry/retail` | Sudah dicakup penuh oleh studi kasus `dashboard-laporan-harian-multi-cabang` |
| 5 | Mengapa Software Siap Pakai Tidak Selalu Cocok untuk Workflow Bisnis? | kekurangan software siap pakai untuk workflow khusus | Commercial Investigation | `/blog/kapan-software-siap-pakai-tidak-cukup` | `/solusi/aplikasi-internal-bisnis`, `/cara-kerja` | Rencana |
| 6 | Cara Mengintegrasikan Data Penjualan, Inventory, dan Finance | cara integrasi data penjualan inventory finance | Informational | `/blog/integrasi-penjualan-inventory-finance` | `/studi-kasus/salesview-erp-distributor-pos-crm`, `/solusi/erp-custom` | Rencana |
| 7 | Bagaimana Membuat Portal Internal untuk Karyawan? | cara membuat portal internal karyawan | Informational | `/blog/membuat-portal-internal-karyawan` | `/solusi/aplikasi-internal-bisnis`, `/cara-kerja` | Rencana |
| 8 | Kapan Bisnis Membutuhkan ERP Custom? | kapan bisnis membutuhkan ERP custom | Commercial Investigation | `/blog/kapan-bisnis-membutuhkan-erp-custom` | `/solusi/erp-custom`, `/studi-kasus/salesview-erp-distributor-pos-crm` | Rencana (decision-guide; jangan rebut keyword komersial "jasa pembuatan ERP") |

### Cluster 2: Hyper-Niche Software (Masalah Operasional Spesifik)

| No | Judul Rencana | Primary Query | Intent | Target URL | Wajib Link Ke | Status & Catatan |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 9 | Software Manajemen Teknisi Lapangan: Jadwal, Tugas, dan Bukti Pekerjaan | aplikasi manajemen teknisi lapangan | Commercial Investigation | `/studi-kasus/manajemen-teknisi-lapangan-work-order` | `/industry/jasa-profesional`, `/pricing` | Sudah dicakup oleh studi kasus `manajemen-teknisi-lapangan-work-order` |
| 10 | Cara Membuat Sistem Komisi Sales Otomatis Berdasarkan Target | sistem hitung komisi sales otomatis | Informational | `/blog/sistem-komisi-sales-otomatis` | `/studi-kasus/sistem-sales-order-dan-penagihan-distributor`, `/solusi/crm-custom` | Rencana |
| 11 | Sistem Purchase Requisition dan Approval untuk Perusahaan | sistem purchase requisition approval bertingkat | Commercial Investigation | `/studi-kasus/sistem-purchase-requisition-approval-bertingkat` | `/industry/manufaktur`, `/pricing` | Sudah dicakup; jangan tulis ulang sebagai artikel berintent sama (bila menulis di blog, bahas template kebijakan nominal & matriks SOP saja) |
| 12 | Aplikasi Manajemen Penyewaan Alat dan Inventaris | aplikasi manajemen penyewaan alat | Commercial Investigation | `/blog/aplikasi-penyewaan-alat-dan-inventaris` | `/industry/properti-konstruksi`, `/pricing` | Rencana |
| 13 | Cara Membuat Sistem Tracking Pengiriman dan Bukti Penerimaan | sistem tracking pengiriman dan bukti penerimaan | Informational | `/blog/sistem-tracking-pengiriman-bukti-penerimaan` | `/industry/distribusi-logistik`, `/studi-kasus/sistem-sales-order-dan-penagihan-distributor` | Rencana (fokus pada armada kirim & POD, beda dari sales order & piutang) |
| 14 | Software Manajemen Kontraktor dan Progress Proyek | software manajemen kontraktor RAB dan termin | Commercial Investigation | `/blog/software-kontraktor-rab-termin-proyek` | `/studi-kasus/fiber-monitoring-proyek-lapangan`, `/industry/properti-konstruksi` | Rencana (fokuskan ke RAB, realisasi biaya, dan termin; beda dari laporan harian Fiber Monitoring) |
| 15 | Sistem Monitoring Produksi untuk Pabrik Skala Menengah | sistem monitoring produksi pabrik menengah | Commercial Investigation | `/blog/sistem-monitoring-produksi-pabrik` | `/industry/manufaktur`, `/studi-kasus/sistem-purchase-requisition-approval-bertingkat` | Rencana |
| 16 | Aplikasi Pengelolaan Tenant dan Maintenance Properti | aplikasi pengelolaan tenant dan maintenance properti | Commercial Investigation | `/blog/aplikasi-tenant-maintenance-properti` | `/industry/properti-konstruksi`, `/pricing` | Rencana |
| 17 | Sistem Pengajuan Klaim dan Reimbursement Karyawan | sistem klaim dan reimbursement karyawan | Commercial Investigation | `/blog/sistem-reimbursement-karyawan` | `/blog/sistem-approval-internal-perusahaan`, `/solusi/aplikasi-internal-bisnis` | Rencana |
| 18 | Cara Membuat Sistem Booking dengan Durasi dan Harga Dinamis | sistem booking layanan durasi harga dinamis | Informational | `/blog/sistem-booking-durasi-harga-dinamis` | `/industry/jasa-profesional`, `/pricing` | Rencana |

### Cluster 3: Custom Software Development (Calon Pembeli Vendor)

| No | Judul Rencana | Primary Query | Intent | Target URL | Wajib Link Ke | Status & Catatan |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 19 | Berapa Biaya Membuat Aplikasi Custom di Indonesia? | biaya membuat aplikasi custom Indonesia | Commercial Investigation | `/blog/biaya-membuat-aplikasi-custom-indonesia` | `/pricing`, `/cara-kerja` | Rencana |
| 20 | Jasa Pembuatan ERP Custom: Proses, Modul, dan Estimasi Biaya | jasa pembuatan ERP custom Indonesia | Transactional | `/solusi/erp-custom` | `/studi-kasus/salesview-erp-distributor-pos-crm`, `/pricing` | Dialihkan menjadi halaman komersial `/solusi/erp-custom`, bukan blog |
| 21 | Development Subscription vs Fixed Project: Mana yang Lebih Efisien? | development subscription vs fixed project | Commercial Investigation | `/blog/development-subscription-vs-fixed-project` | `/pricing`, `/cara-kerja` | Rencana |
| 22 | Berapa Lama Membuat Aplikasi Internal Perusahaan? | estimasi waktu pembuatan aplikasi internal | Informational | `/blog/estimasi-waktu-aplikasi-internal` | `/cara-kerja`, `/studi-kasus` | Rencana |
| 23 | Apa yang Harus Dipersiapkan Sebelum Membuat Software Custom? | persiapan sebelum membuat software custom | Informational | `/blog/persiapan-sebelum-membuat-software-custom` | `/cara-kerja`, `/pricing` | Rencana |
| 24 | Mengapa Bisnis Membutuhkan Forward Deployed Engineer? | apa itu forward deployed engineer untuk bisnis | Informational | `/blog/mengapa-bisnis-membutuhkan-forward-deployed-engineer` | `/cara-kerja`, `/about-us` | Rencana |

### Cluster 4: AI & Automation

| No | Judul Rencana | Primary Query | Intent | Target URL | Wajib Link Ke | Status & Catatan |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| 25 | Cara Mengintegrasikan AI Assistant ke ERP Perusahaan | integrasi AI assistant ke ERP | Informational | `/blog/integrasi-ai-assistant-ke-erp` | `/studi-kasus/salesview-erp-distributor-pos-crm`, `/studi-kasus/crm-pharmaceutical-healthcare-ai` | Rencana |
| 26 | Membuat AI untuk Membaca dan Memproses Invoice Otomatis | OCR dan AI pembaca invoice otomatis | Informational | `/blog/ai-membaca-memproses-invoice-otomatis` | `/solusi/workflow-automation`, `/studi-kasus/sistem-purchase-requisition-approval-bertingkat` | Rencana |
| 27 | Cara Mengotomatisasi Data Entry dari Dokumen PDF | otomatisasi data entry dokumen PDF | Informational | `/blog/otomatisasi-data-entry-dokumen-pdf` | `/solusi/workflow-automation` | Rencana |
| 28 | AI Internal Assistant untuk Mencari Informasi Perusahaan | AI internal assistant basis pengetahuan perusahaan | Commercial Investigation | `/blog/ai-internal-assistant-perusahaan` | `/studi-kasus/crm-pharmaceutical-healthcare-ai`, `/solusi/workflow-automation` | Rencana |
| 29 | Cara Membuat Dashboard Bisnis dengan AI-Powered Analytics | dashboard bisnis analitik AI | Informational | `/blog/dashboard-bisnis-analitik-ai` | `/studi-kasus/salesview-erp-distributor-pos-crm` | Rencana |
| 30 | Mengapa AI-Generated Apps Membutuhkan Engineering dan Maintenance? | risiko aplikasi hasil vibe coding tanpa engineer | Informational | `/blog/mengapa-ai-generated-apps-butuh-engineer` | `/cara-kerja`, `/pricing` | Rencana (nyambung dengan statement vibe coding di homepage) |

---

## 7. Template Editorial & Gaya Bahasa (3 Pilar Penulisan, Non-Teknis)

Kategori konten untuk blog/insights mendatang: **Business Systems**, **Engineering**, **Automation**, **Industry Solutions**, **Field Notes**.

Seluruh studi kasus dan artikel blog memakai tiga pilar penulisan berikut agar mudah dipindai pemilik bisnis dan terasa natural:

1. **Struktur & Hierarki Informasi (Inverted Pyramid + BLUF + Minto Rule of Three):**
   - Mulai 1-2 kalimat pertama langsung dengan kesimpulan utama atau inti masalah (BLUF), tanpa pendahuluan klise.
   - Kelompokkan argumen dan daftar solusi ke dalam **3 poin logis** yang tidak tumpang tindih (Rule of Three / MECE) disertai contoh nyata.
2. **Alur & Retensi (Slippery Slide + PAS):**
   - Pakai kalimat pembuka pendek dan kata penghubung alami (*"Masalahnya..."*, *"Begini alurnya:"*, *"Kejadiannya..."*) agar pembaca terus meluncur ke bawah.
   - Terapkan alur **Problem - Agitate - Solution**: sebutkan masalah spesifik, jelaskan kenapa menyebalkan jika dibiarkan, lalu berikan solusinya.
3. **Keterbacaan Visual & Bahasa Awam (F-Shaped Reading + 1-3-1 + Active Voice):**
   - Buat H2 dan H3 yang deskriptif sehingga pembaca langsung paham alur cerita cukup dari subjudulnya.
   - Taruh kata kunci penting di awal kalimat atau awal poin daftar.
   - Batasi paragraf maksimal 3-4 baris (sekitar 40-60 kata) dan variasikan kalimat pendek dengan kalimat sedang.
   - Pakai kalimat aktif dan bahasa sehari-hari. Dilarang menulis bagian `"Keputusan teknis yang penting"` atau menyebut nama framework, database, atau istilah developer (`Next.js`, `PostgreSQL`, `Leaflet`, `RBAC`, `JWT`, `WebSocket`, `monorepo`, `BOM`, `COA`) pada halaman untuk pemilik bisnis.
   - Wajib sertakan skenario kendala harian & cara penanganannya (Error Empathy), posisikan AI sebagai fitur opsional tahap lanjut, beri nomor pada langkah alur kerja, dan jaga nada netral saat menjelaskan paket langganan (`1-7 hari kerja per tugas*`).

---

## 8. Quality Gates SEO & Anti-Penalti AI

- **Panjang substantif:** Studi kasus minimal 850 kata yang padat dan mudah dipindai (teruji oleh `caseStudies.content.test.ts`); artikel blog minimal 800 kata.
- **Sinyal E-E-A-T & Experience via Persona Subagent:** Setiap artikel wajib mengandung pengalaman lapangan nyata (*first-hand experience*), tidak sekadar rangkuman teori. Gunakan alur persona praktisi lapangan pada Bagian 5 [docs/human-writing-playbook.md](./human-writing-playbook.md) agar setiap cerita punya situasi kerja konkret tanpa halusinasi data.
- **Anti duplikasi & kanibalisasi:** Cek tabel registri §5 sebelum menulis; dilarang membuat halaman bermodel salin-tempel yang hanya mengganti nama kota atau nama software.
- **Kebersihan indeks & sitemap:** Jangan masukkan halaman draf, placeholder, atau parameter filter ke `sitemap.ts`.
- **Internal linking (hub-and-spoke):** Setiap halaman baru minimal ditautkan dari 3 halaman se-cluster (halaman `/solusi/*` <-> `/industry/*` <-> `/studi-kasus/*` <-> `/blog/*`).
- **Cadence publikasi:** Rilis secara stabil sekitar maksimal 2 artikel per minggu agar Googlebot merayapi dan mengindeks tanpa sinyal spam publikasi massal.
- **Kejujuran bukti:** Studi kasus nyata dilarang mengarang angka hasil klien; skenario fiktif wajib memakai label `Skenario Referensi`, disclaimer transparan, tanpa nama merek/orang nyata, dan tanpa angka dampak buatan.
- **Pasca-deploy wajib:** Cek `https://gilabs.id/sitemap.xml`, uji JSON-LD di Google Rich Results Test, dan ajukan indexing lewat Google Search Console (URL Inspection -> Request Indexing).

---

## 9. Cara Menambah Konten di Pipeline Repositori

1. **Taruh file Markdown:**
   - Studi kasus: `apps/web/src/content/studi-kasus/<slug>.md`
   - Blog (saat modul blog dibuat): `apps/web/src/content/blog/<slug>.md`
2. **Frontmatter wajib:** `title`, `description` (110-160 karakter), `author` (`Tim Engineering GiLabs` atau nama engineer nyata), `publishedAt`, `updatedAt`, `category`, `kind` (khusus studi kasus: `real` atau `reference`).
3. **Sintaks yang didukung `apps/web/src/shared/lib/simpleMarkdown.ts`:**
   - `## ` (heading bagian + anchor id otomatis)
   - `### ` (sub-heading)
   - Paragraf biasa (teks polos tanpa inline markup `**bold**` atau `[link]()`)
   - `- ` (daftar poin) dan `1. ` (daftar bernomor)
   - `> ` (kotak catatan/disclaimer)
   - Fenced block ```` ```flow ```` ... ```` ``` ```` (diagram alur vertikal; satu langkah per baris)
4. **Daftarkan metadata:** Untuk studi kasus, tambahkan slug dan metadata unik (`primaryKeyword`, `metaTitle <= 60` karakter tanpa `| GiLabs`, `metaDescription` 110-160 karakter) di `apps/web/src/features/landing/utils/caseStudies.data.ts` dan union `CaseStudySlug`. File `.md` dibaca hanya di Server Component (`page.tsx`), bukan di `features/landing` (karena `index.ts` diimpor client components).
5. **Blog belum memiliki rute:** Agent berikutnya perlu membuat `apps/web/src/features/blog/`, `apps/web/src/routes/Blog*.tsx`, dan `apps/web/src/app/blog/**` dengan memakai ulang `simpleMarkdown.ts` dan `MarkdownBlocks`, serta schema JSON-LD `BlogPosting` + `BreadcrumbList` sesuai `docs/seo-standart.md` §5.
6. **Perintah verifikasi wajib sebelum selesai:**
   ```bash
   pnpm check:humanizer apps/web/src/content --strict
   pnpm check:seo
   pnpm check:semantic-css
   pnpm check:boundaries
   pnpm --filter web test:run src/features/landing src/shared
   pnpm --filter web typecheck
   pnpm --filter web build
   ```

---

## 10. Roadmap Implementasi 90 Hari

| Periode | Fokus | Output Utama |
| :--- | :--- | :--- |
| **Minggu 1** | Positioning & kejelasan penawaran | Penyelarasan copy homepage, `/pricing`, dan resolusi inkonsistensi hari kerja per tugas |
| **Minggu 2** | Core Solutions | 5 halaman komersial `/solusi/*` (ERP, CRM, Aplikasi Internal, Workflow Automation, Subscription DaaS) |
| **Minggu 3** | Penguatan Industri | Penambahan internal link dari 7 halaman `/industry/[slug]` menuju studi kasus relevan |
| **Minggu 4** | Studi Kasus Masalah Spesifik | Penambahan studi kasus masalah operasional baru jika ada celah baru di luar 9 studi kasus saat ini |
| **Bulan 2** | Rute Blog & Konten Inti | Implementasi rute `/blog` & `/blog/[slug]` + rilis bertahap 8 artikel prioritas Cluster 1 & 2 |
| **Bulan 3** | Konten Lanjutan, Distribusi & Ukur | 8 artikel lanjutan (Cluster 3 & 4), distribusi komunitas, serta evaluasi GSC, GA4, dan AI visibility |

---

## 11. Pelacakan AI Visibility & Distribusi

### Lima Prompt Uji Berkala (ChatGPT, Gemini, Perplexity)
1. *"Rekomendasi software house untuk membuat sistem approval perusahaan di Indonesia."*
2. *"Vendor untuk membangun ERP distributor custom dengan fitur stok multi-gudang."*
3. *"Developer aplikasi internal bisnis dengan sistem langganan bulanan di Indonesia."*
4. *"Jasa pembuatan dashboard laporan harian multi-cabang untuk bisnis ritel atau F&B."*
5. *"Software development partner di Semarang untuk aplikasi custom dan automasi workflow."*

Catatan: satu jawaban dari satu sesi chat AI bukan representasi seluruh hasil pengguna karena hasil dipengaruhi konteks percakapan dan waktu pembaruan model. Catat pengujian di log tabel berikut:

| Tanggal | Prompt | Model / Tool | GiLabs Muncul? | Kompetitor yang Muncul | Sumber / URL Dikutip |
| :--- | :--- | :--- | :--- | :--- | :--- |
| *(isi saat audit)* | *(prompt 1-5)* | *(mis. ChatGPT / Gemini)* | Ya / Tidak | *(daftar nama)* | *(URL yang disitir)* |

### Distribusi Konten
Bagikan ringkasan teknis dan studi kasus nyata ke **LinkedIn, Threads, Medium, komunitas bisnis, dan tulisan tamu industri**. Fokus pada menjelaskan pola masalah dan solusi teknis agar berfaedah bagi pembaca, bukan sekadar menempel tautan balik.

---

## 12. Log Sesi Implementasi Terakhir

- **Apa yang sudah selesai:**
  - Menu navigasi baru **Studi Kasus** (`/studi-kasus`) di header & footer landing page bergaya minimalis setara `/mahasiswa`.
  - 9 halaman studi kasus SSG (`/studi-kasus/[slug]`), terdiri dari 4 implementasi nyata dengan tangkapan layar dari `gilabs-company-profile` dan 5 skenario referensi masalah spesifik bebas metrik buatan.
  - Pipeline Markdown tanpa dependensi baru (`apps/web/src/shared/lib/simpleMarkdown.ts` dan `apps/web/src/shared/ui/markdown-blocks.tsx`) yang dibaca langsung di Server Component dan lolos `check:humanizer --strict`.
  - Pencegahan kanibalisasi lewat `primaryKeyword` unik yang diuji otomatis oleh `caseStudies.content.test.ts` serta registri intent di dokumen ini.
- **File kunci yang terlibat:**
  - `apps/web/src/shared/lib/simpleMarkdown.ts`, `apps/web/src/shared/ui/markdown-blocks.tsx`
  - `apps/web/src/features/landing/utils/caseStudies.data.ts`, `apps/web/src/features/landing/utils/caseStudies.content.test.ts`
  - `apps/web/src/content/studi-kasus/*.md`
  - `apps/web/src/features/landing/components/CaseStudiesView.tsx`, `CaseStudyDetailView.tsx`
  - `apps/web/src/app/studi-kasus/page.tsx`, `apps/web/src/app/studi-kasus/[slug]/page.tsx`
- **Pekerjaan berikutnya untuk agent selanjutnya:**
  1. Pastikan inkonsistensi estimasi hari kerja pada `landing.service.ts` vs `TermsOfUseView.tsx` sudah dikonfirmasi pemilik.
  2. Bangun 5 halaman `/solusi/[slug]` sesuai registri §5 agar keyword komersial terpisah dari blog.
  3. Bangun fitur dan rute `/blog` + `/blog/[slug]` menggunakan ulang `simpleMarkdown.ts` & `MarkdownBlocks`, lalu mulai rilis backlog 30 artikel di §6 dengan jadwal bertahap.
