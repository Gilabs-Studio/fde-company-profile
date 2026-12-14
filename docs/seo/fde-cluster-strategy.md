# Strategi Topic Cluster & Anti-Kanibalisasi FDE Indonesia (`gilabs.id`)

Dokumen ini menyusun analisis peringkat awal `/fde-indonesia`, pemetaan celah kompetitor, arsitektur topic cluster Hub-and-Spoke yang mematuhi aturan ketat **1-intent-1-URL**, prioritas 6 artikel blog FDE/DaaS berikutnya, serta daftar evaluasi Google Search Console (GSC) 14, 30, dan 60 hari untuk GiLabs (`PT Griya Innovations Labs`).

Seluruh rekomendasi diselaraskan dengan [docs/seo-standart.md](../seo-standart.md) dan [docs/content-strategy.md](../content-strategy.md).

> **Catatan Sumber Data:** Direktori `gilabs.id-Performance-on-Search-2026-12-13` saat dokumen ini disusun tidak berisi file `Kueri.csv`. Data baseline GSC yang dikutip merujuk pada ringkasan audit terverifikasi tanggal 2026-12-13 di [docs/qa/seo-growth-100x.md](../qa/seo-growth-100x.md), hasil observasi SERP Google tanggal 2026-12-14 untuk kueri `"fde indonesia"`, serta isi halaman aktual di `apps/web/src/features/landing/utils/seoLandingPages.data.ts`.

---

## 1. Mengapa `/fde-indonesia` Belum Masuk Peringkat Setelah 24 Jam

Halaman `/fde-indonesia`, `/daas-indonesia`, dan `/kalkulator-biaya-software` baru diluncurkan pada **2026-12-13** (1 hari sebelum pengecekan SERP pada 2026-12-14). Belum munculnya `/fde-indonesia` di halaman pertama untuk kueri `"fde indonesia"` disebabkan oleh dua faktor utama yang wajar dan dapat diatasi secara terukur.

### 1.1 Realitas Timeline Indexing & Baseline Otoritas Domain
1. **Usia URL baru 24 jam:** Siklus Google Search terdiri dari empat tahap: *Discovery* (menemukan URL lewat `sitemap.xml` atau internal link), *Crawling*, *Indexing*, lalu *Ranking Test & Stabilization*. Pada situs bisnis baru yang sedang membangun otoritas organik, proses dari rilis hingga tampil stabil di SERP umumnya membutuhkan **3 hingga 14 hari untuk indeks awal** dan **4 hingga 8 minggu** untuk pengujian peringkat non-brand.
2. **Baseline organik awal masih sangat kecil:** Berdasarkan audit GSC 3 bulan terakhir (per 2026-12-13), `gilabs.id` memiliki **39 klik total** (27 klik berasal dari kueri brand `gilabs`, **0 klik non-brand**) dari **189 tayangan**. Selain itu, 19 dari 22 URL yang sebelumnya menerima tayangan adalah URL lama 404 yang baru saja diperbaiki lewat redirect permanen HTTP 308 pada 2026-12-13. Googlebot masih membutuhkan waktu untuk memproses ulang konsolidasi sinyal dari redirect tersebut.
3. **Belum ada backlink eksternal langsung ke `/fde-indonesia`:** Saat ini URL baru hanya ditopang oleh internal link dari situs `gilabs.id` sendiri.

### 1.2 Ketidaksesuaian Search Intent (*Intent Mismatch*)
Pada observasi SERP Google tanggal **2026-12-14** untuk kueri luas `"fde indonesia"`:
- **Google AI Overview** tampil di bagian atas dan mengutip **Braincore.id** beserta 3 sumber lain.
- **Peringkat organik #1** ditempati oleh **BuildWithAngga** (`buildwithangga.com/tips/mengenal-forward-deployed-engineer-peran-yang-lagi-diburu-ai-company`), berupa artikel edukatif panjang (*long-form*).

Fakta SERP tersebut menunjukkan bahwa untuk kueri pendek dan luas `"fde indonesia"`, Google membaca mayoritas pencari di Indonesia sedang berada di fase **informasional** (ingin memahami apa itu Forward Deployed Engineer, tugasnya, dan mengapa peran ini dicari).

Sebaliknya, `/fde-indonesia` dibangun sebagai **halaman layanan komersial bergaya ultra-lean** (penawaran langganan mulai Rp4.500.000/bulan, estimasi 1-7 hari kerja per tugas*, tabel perbandingan, paket Starter/Growth/Scale, dan CTA ke `/cara-kerja` serta `/pricing`). Halaman komersial seperti ini memiliki peluang jauh lebih tinggi untuk memenangkan kueri berintent beli langsung:
- `jasa fde indonesia`
- `jasa forward deployed engineer indonesia`
- `jasa forward development indonesia`
- `layanan forward deployed engineer indonesia`

**Kesimpulan strategis:** Jangan mengubah `/fde-indonesia` menjadi artikel panjang bertele-tele, karena itu akan melemahkan konversi B2B. Solusinya adalah **membangun pasangan artikel pilar informasional** di `/blog/mengenal-forward-deployed-engineer-indonesia` untuk menangkap kueri luas `"fde indonesia"` dan sitasi AI Overview, lalu mengalirkan pembaca bisnis yang siap eksekusi ke halaman komersial `/fde-indonesia`.

---

## 2. Analisis Celah Kompetitor: BuildWithAngga vs Braincore.id

| Dimensi | BuildWithAngga | Braincore.id | Posisi & Celah yang Bisa Dimenangkan GiLabs |
| :--- | :--- | :--- | :--- |
| **Target Audiens Utama** | Developer, talenta digital, dan pencari kerja di Indonesia (*supply side*). | Perusahaan dan tim bisnis yang mencari layanan implementasi FDE dan integrasi AI (*demand side*). | Pemilik bisnis, direktur operasional, dan perusahaan non-tech Indonesia yang butuh software operasional siap produksi tanpa rekrut tim IT dari nol. |
| **Format & Sudut Pandang Konten** | Artikel edukasi panjang (`/tips/...`) tentang definisi FDE, irisan software engineering dan komunikasi klien, serta peluang karier di perusahaan AI. | Penjelasan layanan FDE dengan struktur definisional yang lugas: kolaborasi langsung dengan tim klien, integrasi AI, pemrosesan dokumen, hingga rilis ke produksi. | Menggabungkan **edukasi sisi bisnis** (mengapa bisnis Indonesia butuh FDE) dengan **penawaran langganan transparan** dan studi kasus operasional nyata (SalesView, CRM Farmasi, Fiber Monitoring, Sitama Polines). |
| **Kekuatan Utama di SERP** | Otoritas domain tinggi di ekosistem edukasi teknologi Indonesia, kedalaman artikel *long-form*, dan sinyal brand lintas kanal (web, YouTube, media sosial). | Struktur definisi yang ringkas dan jawaban langsung sehingga mudah diekstrak oleh **Google AI Overview** sebagai sumber rujukan. | Kejelasan model **FDE as a Service (DaaS)** dengan harga publik (Rp4,5jt / Rp8jt / Rp14jt per bulan), SLA terukur (1-7 hari kerja per tugas*), 100% kepemilikan source code/database/server, dan alat bantu keputusan gratis (`/kalkulator-biaya-software`). |
| **Celah yang Tidak Ditutup Kompetitor** | Tidak menjual jasa FDE B2B, tidak membahas kalkulasi biaya bagi pemilik bisnis, dan tidak memiliki studi kasus sistem operasional perusahaan Indonesia. | Penekanan kuat pada proyek AI dan integrasi model; tidak menonjolkan skema langganan kapasitas bulanan dengan harga terbuka maupun perbandingan biaya transparan melawan in-house dan software house proyekan. | GiLabs dapat menguasai ceruk **FDE untuk operasional bisnis inti** (gudang, kasir, approval, sales lapangan, monitoring proyek) dengan pintu masuk biaya rendah dan risiko kontrak minimal. |

### Taktik Spesifik untuk Merebut Sitasi Google AI Overview
Sesuai [docs/seo-standart.md](../seo-standart.md) bagian 3.5, Google AI Overview bertumpu pada fondasi SEO standar tanpa trik terpisah. Untuk meningkatkan peluang sitasi di samping atau menggantikan kompetitor:
1. **Paragraf definisi langsung (BLUF 40-60 kata)** di awal artikel pilar `/blog/mengenal-forward-deployed-engineer-indonesia` yang menjawab tegas: *"Forward Deployed Engineer (FDE) adalah..."* dalam konteks bisnis Indonesia.
2. **Struktur faktual mudah dipindai:** gunakan H2 berbentuk pertanyaan nyata, tabel perbandingan terstruktur (FDE vs Software House vs Developer In-House), dan daftar bernomor untuk alur kerja.
3. **Sinyal E-E-A-T nyata:** tautkan contoh implementasi lapangan milik GiLabs (SalesView, CRM Farmasi, Fiber Monitoring, Sitama Polines) tanpa angka dampak buatan.
4. **Kepatuhan teknis crawling AI:** pertahankan `max-snippet: -1`, `max-image-preview: "large"`, JSON-LD `BlogPosting` + `BreadcrumbList` (untuk blog) serta `Service` + `FAQPage` + `BreadcrumbList` (untuk halaman layanan), dan jangan memblokir `Google-Extended`.

---

## 3. Arsitektur Topic Cluster FDE Indonesia (Hub-and-Spoke) & Peta Anti-Kanibalisasi

Aturan keras yang berlaku sama seperti [docs/content-strategy.md](../content-strategy.md) bagian 5: **satu primary search intent hanya boleh dimiliki oleh satu URL.**

### 3.1 Peta Peran URL & Pembagian Keyword

| Peran Cluster | Target URL | Primary Keyword & Variasi Intent | Tipe Search Intent | Status & Catatan Sinkronisasi |
| :--- | :--- | :--- | :--- | :--- |
| **Commercial Hub (Utama)** | `/fde-indonesia` | `jasa fde indonesia`, `jasa forward deployed engineer indonesia`, `jasa forward development indonesia` | Commercial / Transactional | **Aktif.** Pada iterasi copy berikutnya, perkuat frasa "Jasa" secara natural di title/meta/FAQ dan perbarui registri §5 `docs/content-strategy.md` agar tidak tumpang tindih dengan artikel pilar. |
| **Informational Pillar** | `/blog/mengenal-forward-deployed-engineer-indonesia` | `apa itu forward deployed engineer indonesia`, `fde indonesia`, `tugas forward deployed engineer untuk bisnis` | Informational | **Prioritas Buat #1.** Menggantikan rencana slug backlog #24 (`mengapa-bisnis-membutuhkan-forward-deployed-engineer`) agar hanya ada satu pilar edukasi FDE. |
| **Commercial Investigation Spoke** | `/blog/jasa-fde-vs-software-house-indonesia` | `jasa fde vs software house indonesia`, `biaya jasa forward deployed engineer` | Commercial Investigation | **Prioritas Buat #2.** Menjawab tahap evaluasi vendor dan struktur biaya tanpa merebut keyword transaksional murni milik `/fde-indonesia` atau `/pricing`. |
| **Partner Commercial Hub** | `/daas-indonesia` | `developer as a service indonesia`, `daas indonesia software` | Commercial / Transactional | **Aktif.** Fokus pada model langganan tim pengembang (kapasitas & fleksibilitas backlog), bukan metodologi penempatan FDE. |
| **Utility / Lead Magnet** | `/kalkulator-biaya-software` | `kalkulator biaya pembuatan software dan aplikasi indonesia` | Transactional / Utility | **Aktif.** Alat bantu pembuktian angka biaya In-House vs Software House vs DaaS GiLabs yang ditautkan dari seluruh cluster FDE. |
| **Process Support Page** | `/cara-kerja` | `cara kerja forward deployed engineering subscription` | Informational / Commercial | **Aktif.** Menjelaskan mekanisme backlog, estimasi 1-7 hari kerja per tugas*, dan rilis ke server klien. |
| **E-E-A-T Proof Hub** | `/studi-kasus` (+ 4 studi kasus nyata) | `studi kasus software custom dan sistem internal bisnis` | Commercial Investigation | **Aktif.** Menjadi bukti kerja nyata (*first-hand experience*) untuk seluruh artikel dan halaman layanan FDE. |

### 3.2 Diagram Alur Internal Linking (Hub-and-Spoke)

```mermaid
flowchart TD
    Pillar["Informational Pillar<br/>/blog/mengenal-forward-deployed-engineer-indonesia<br/>(fde indonesia, apa itu fde)"]
    Spoke["Commercial Investigation Spoke<br/>/blog/jasa-fde-vs-software-house-indonesia<br/>(jasa fde vs software house, biaya jasa fde)"]
    Hub["Commercial Hub<br/>/fde-indonesia<br/>(jasa fde indonesia, jasa forward deployed engineer indonesia)"]
    Daas["Partner Hub<br/>/daas-indonesia<br/>(developer as a service indonesia)"]
    Calc["Utility Tool<br/>/kalkulator-biaya-software"]
    How["Process Page<br/>/cara-kerja"]
    Cases["E-E-A-T Proof<br/>/studi-kasus"]

    Pillar -->|"CTA & definisi layanan"| Hub
    Pillar -->|"perbandingan model"| Spoke
    Pillar -->|"bukti implementasi"| Cases

    Spoke -->|"mulai layanan FDE"| Hub
    Spoke -->|"simulasi biaya"| Calc
    Spoke -->|"alur eksekusi"| How

    Hub <-->|"cross-link model langganan"| Daas
    Hub -->|"hitung perbandingan"| Calc
    Hub -->|"alur kerja"| How
    Hub -->|"bukti lapangan"| Cases
```

### 3.3 Aturan Anti-Kanibalisasi & Internal Linking Ketat
1. **Pemisahan judul (Title Tag & H1):**
   - `/fde-indonesia` fokus pada sudut pandang penawaran layanan komersial (`Jasa Forward Deployed Engineer (FDE) Indonesia`).
   - `/blog/mengenal-forward-deployed-engineer-indonesia` fokus pada edukasi definisi dan relevansi bisnis (`Mengenal Forward Deployed Engineer (FDE) di Indonesia untuk Bisnis`).
   - `/blog/jasa-fde-vs-software-house-indonesia` fokus pada perbandingan model kerja dan komponen biaya (`Jasa FDE vs Software House di Indonesia: Cara Kerja dan Biaya`).
2. **Arah aliran otoritas (*Link Equity Flow*):** Setiap artikel blog di cluster FDE/DaaS wajib menautkan minimal **1 link kontekstual** ke `/fde-indonesia` atau `/daas-indonesia` dan **1 link** ke `/kalkulator-biaya-software` atau `/studi-kasus` memakai `<Link href="...">` native dengan anchor text deskriptif (hindari anchor generik seperti *"klik di sini"*).
3. **Larangan duplikasi lokasi/variasi tipis:** Dilarang membuat halaman terpisah seperti `/jasa-fde-jakarta`, `/jasa-fde-semarang`, atau `/forward-deployed-engineer-surabaya`. Cakupan nasional (berbasis di Semarang, melayani seluruh Indonesia secara remote dan on-site sesuai kebutuhan) cukup ditegaskan di `/fde-indonesia` dan `/about-us`.

---

## 4. Prioritas 6 Artikel Blog Long-Form FDE/DaaS Berikutnya

Keenam topik berikut dipilih berdasarkan kesesuaian intent pencari bisnis Indonesia, persaingan organik yang masih rendah, serta keterhubungan langsung ke jalur konversi GiLabs. Seluruh artikel wajib memenuhi standar [docs/content-strategy.md](../content-strategy.md) bagian 7 dan 8 (minimal 800 kata, gaya BLUF + PAS + Rule of Three, bahasa bisnis non-teknis, lolos `pnpm check:humanizer --strict`, cadence rilis maksimal 2 artikel per minggu).

| Prioritas | Target URL | Primary Keyword (Low Competition / High Fit) | Intent | Sudut Pandang Konten & Diferensiasi | Wajib Internal Link Ke |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **1** | `/blog/mengenal-forward-deployed-engineer-indonesia` | `apa itu forward deployed engineer indonesia`, `fde indonesia` | Informational | Definisi tegas FDE di pembuka (target AI Overview), perbedaan peran FDE di perusahaan AI global vs kebutuhan operasional bisnis Indonesia, 3 tanda bisnis butuh FDE, dan contoh kasus nyata lapangan. | `/fde-indonesia`, `/blog/jasa-fde-vs-software-house-indonesia`, `/studi-kasus` |
| **2** | `/blog/jasa-fde-vs-software-house-indonesia` | `jasa fde vs software house indonesia`, `biaya jasa forward deployed engineer` | Commercial Investigation | Perbandingan jujur alur komunikasi, risiko revisi kontrak (*change request*), struktur biaya, dan kapan perusahaan justru lebih cocok memakai software house proyekan vs FDE berlangganan. | `/fde-indonesia`, `/kalkulator-biaya-software`, `/cara-kerja` |
| **3** | `/blog/development-subscription-vs-fixed-project` | `development subscription vs fixed project` | Commercial Investigation | Selaras dengan backlog #21 `docs/content-strategy.md`. Membedah risiko proyek putus saat kebutuhan operasional berubah di tengah jalan dibanding model kapasitas bulanan DaaS (1-7 hari kerja per tugas*). | `/daas-indonesia`, `/kalkulator-biaya-software`, `/pricing` |
| **4** | `/blog/rekrut-developer-in-house-vs-daas-indonesia` | `biaya rekrut developer in house vs daas indonesia` | Commercial Investigation | Membahas biaya tersembunyi rekrutmen developer internal (waktu rekrut, gaji tetap saat beban naik-turun, supervisi teknis tanpa CTO) dibanding langganan DaaS dengan kepemilikan kode 100%. | `/daas-indonesia`, `/kalkulator-biaya-software`, `/fde-indonesia` |
| **5** | `/blog/cara-kerja-fde-untuk-perusahaan-non-tech` | `cara kerja forward deployed engineer tanpa tim it` | Informational | Panduan praktis bagi pemilik bisnis distribusi, F&B, retail, atau jasa yang tidak punya kepala IT: cara memetakan masalah dari Excel/WhatsApp menjadi daftar tugas terukur tanpa perlu menulis dokumen spesifikasi teknis tebal. | `/fde-indonesia`, `/cara-kerja`, `/studi-kasus/salesview-erp-distributor-pos-crm` |
| **6** | `/blog/mengapa-ai-generated-apps-butuh-engineer` | `risiko aplikasi vibe coding tanpa engineer` | Informational | Selaras dengan backlog #30 `docs/content-strategy.md`. Menjawab tren pemilik bisnis yang mencoba membuat prototipe aplikasi memakai AI, lalu mentok saat harus masuk produksi (hak akses, integrasi cabang, keamanan data) sehingga butuh FDE. | `/fde-indonesia`, `/daas-indonesia`, `/pricing` |

**Catatan prasyarat teknis:** Rute `/blog` dan `/blog/[slug]` belum dibangun di aplikasi web (lihat [docs/content-strategy.md](../content-strategy.md) bagian 9 poin 5). Implementasi fitur blog (`BlogPosting` + `BreadcrumbList` JSON-LD, memanfaatkan ulang `simpleMarkdown.ts` dan `MarkdownBlocks`) menjadi langkah pembuka sebelum menerbitkan Artikel #1 dan #2.

---

## 5. Checklist Evaluasi GSC 14 / 30 / 60 Hari

Evaluasi dilakukan menggunakan **Google Search Console (GSC)**, **GA4**, serta pengecekan manual SERP & AI Visibility tanpa mengubah URL yang sudah terindeks secara impulsif.

### Hari ke-14 (Target: Validasi Indeks, Redirect, dan Sinyal Awal)
- [ ] **URL Inspection di GSC:** Pastikan `/fde-indonesia`, `/daas-indonesia`, dan `/kalkulator-biaya-software` berstatus *"URL is on Google"* (terindeks). Jika masih *"Discovered - currently not indexed"*, lakukan *Test Live URL* lalu *Request Indexing* satu kali dan periksa kecukupan internal link.
- [ ] **Laporan Pages (Indexing):** Verifikasi penurunan jumlah error 404 pada 19 URL warisan (`/id/software-house`, `/id/aplikasi-custom`, dan seterusnya) setelah penerapan redirect HTTP 308 tanggal 2026-12-13.
- [ ] **Sitemap & Rich Results:** Pastikan `https://gilabs.id/sitemap.xml` terbaca tanpa error di GSC dan schema `Service`, `FAQPage`, `WebApplication`, serta `BreadcrumbList` valid di Google Rich Results Test.
- [ ] **Pengecekan Tayangan Awal:** Catat apakah mulai muncul tayangan (*impressions*) non-brand pertama pada `/fde-indonesia`, `/daas-indonesia`, dan `/kalkulator-biaya-software` di laporan *Performance -> Pages*.
- [ ] **Kesiapan Publikasi Blog:** Pastikan rute `/blog` sudah tayang dan Artikel #1 (`/blog/mengenal-forward-deployed-engineer-indonesia`) serta Artikel #2 (`/blog/jasa-fde-vs-software-house-indonesia`) sudah dipublikasikan dan diajukan indeksnya.

### Hari ke-30 (Target: Evaluasi Pemisahan Intent & Penguatan CTR)
- [ ] **Audit Kueri per Halaman (GSC Performance):** Cek kueri apa saja yang memicu tayangan di `/fde-indonesia` dibanding `/blog/mengenal-forward-deployed-engineer-indonesia`.
- [ ] **Deteksi Kanibalisasi Dini:** Pastikan tidak ada dua URL GiLabs yang saling bergantian muncul pada kueri primer yang sama. Jika terjadi tumpang tindih, perjelas diferensiasi `title`, `H1`, dan anchor text internal link antar keduanya.
- [ ] **Evaluasi Meta Title & Description (CTR):** Untuk halaman yang sudah mengumpulkan tayangan non-brand namun CTR masih rendah, lakukan satu iterasi penajaman `meta.title` dan `meta.description` agar lebih spesifik menjawab intent pencari (misalnya menegaskan frasa *"Jasa Forward Deployed Engineer (FDE) Indonesia"* dan *"Mulai Rp4,5jt/bln"* di `/fde-indonesia`).
- [ ] **Audit AI Overview & AI Search:** Uji kueri `"fde indonesia"`, `"apa itu forward deployed engineer indonesia"`, dan `"jasa fde indonesia"` di Google Search, serta jalankan 5 prompt AI Visibility (ditambah prompt khusus FDE Indonesia) di ChatGPT, Gemini, dan Perplexity, lalu catat hasilnya di tabel log [docs/content-strategy.md](../content-strategy.md) bagian 11.
- [ ] **Lanjutkan Rilis Cluster:** Terbitkan Artikel #3 dan #4 dengan distribusi ringkasan organik ke LinkedIn dan komunitas bisnis untuk membangun sinyal brand dan kunjungan rujukan.

### Hari ke-60 (Target: Optimasi Peringkat Halaman 1 & Konversi)
- [ ] **Analisis Pertumbuhan Non-Brand:** Bandingkan jumlah klik dan tayangan non-brand 30 hari terakhir terhadap baseline 2026-12-13 (0 klik non-brand, 189 tayangan total) untuk melihat kontribusi nyata cluster FDE, DaaS, dan Kalkulator Biaya.
- [ ] **Pemetaan Striking Distance (Posisi 8-20):** Identifikasi kueri FDE/DaaS yang sudah berada di posisi rata-rata 8 hingga 20 di GSC. Perkuat halaman terkait dengan memperdalam bagian FAQ berdasarkan pertanyaan nyata yang muncul di GSC, menambah bukti studi kasus relevan, dan memperkaya internal link dari artikel baru.
- [ ] **Evaluasi Konversi di GA4:** Periksa jalur perpindahan pengguna dari artikel blog FDE (`/blog/*`) -> `/fde-indonesia` -> `/kalkulator-biaya-software` / `/pricing` -> CTA konsultasi atau registrasi portal. Identifikasi halaman dengan *exit rate* tinggi untuk perbaikan penempatan CTA.
- [ ] **Penyelesaian Gelombang Cluster Pertama:** Pastikan Artikel #5 dan #6 sudah tayang dan terindeks, lalu lakukan audit menyeluruh dengan `pnpm check:seo` dan `pnpm seo:lhci` sebelum memprioritaskan gelombang konten berikutnya (`/solusi/*` dan Cluster 1-2 di `docs/content-strategy.md`).
