# Framework Analitik, KPI, dan ROI SEO Organik (`gilabs.id`)

Dokumen ini menjadi acuan operasional **Data Analyst** untuk mengukur kinerja kanal pencarian organik **GiLabs (PT Griya Innovations Labs)** di `https://gilabs.id`, memetakan perjalanan pengguna dari tayangan Google Search hingga langganan berbayar, menetapkan spesifikasi pelacakan GA4 dan UTM, serta menyediakan buku panduan diagnostik Google Search Console (GSC) untuk halaman yang stagnan atau turun peringkat.

Seluruh angka baseline dalam dokumen ini bersumber langsung dari ringkasan ekspor Google Search Console periode 3 bulan (`Sep-Des 2026`, arsip `gilabs.id-Performance-on-Search-2026-12-13` yang tercatat di [docs/qa/seo-growth-100x.md](../qa/seo-growth-100x.md)) dan struktur harga resmi GiLabs. Seluruh rasio konversi pada bagian proyeksi diberi label eksplisit sebagai **Target Benchmark / Asumsi Model**, bukan data historis.

---

## 1. Baseline Terverifikasi (Ekspor GSC Sep-Des 2026)

### 1.1 Ringkasan Kinerja Pencarian Organik (Aktual 90 Hari)

| Dimensi | Metrik Aktual (Sep-Des 2026) | Proporsi / Catatan Analitik |
| :--- | :--- | :--- |
| **Total Klik (Clicks)** | **39 klik** | Rata-rata ~13 klik/bulan (~0,43 klik/hari). |
| **Total Tayangan (Impressions)** | **189 tayangan** | Rata-rata ~63 tayangan/bulan. |
| **CTR Rata-Rata** | **20,63%** (`39 / 189`) | Tinggi secara artifisial karena didominasi kueri merek (*branded*), bukan kueri non-merek. |
| **Klik Kueri Brand (`gilabs`)** | **27 klik** | **69,2%** dari total klik (12 klik sisanya berasal dari baris kueri teranonimisasi GSC). |
| **Klik Kueri Non-Brand** | **0 klik** | **0,0%** akuisisi permintaan baru dari pencarian non-merek. |
| **Perangkat: Desktop** | **26 klik** | **66,7%** dari total klik (pola kuat audiens B2B / pengambil keputusan teknis di jam kerja). |
| **Perangkat: Mobile** | **12 klik** | **30,8%** dari total klik (akan tumbuh signifikan saat artikel blog & kalkulator mulai terindeks). |
| **Perangkat: Tablet** | **1 klik** | **2,6%** dari total klik. |
| **Negara: Indonesia** | **38 klik** | **97,4%** audiens relevan dengan target pasar lokal (`id-ID`). |
| **Negara: Lainnya** | **1 klik** | **2,6%** (trafik minor di luar Indonesia). |
| **Kesehatan Indeks URL** | **19 dari 22 URL lama 404** | Sudah ditangani dengan HTTP 308 Permanent Redirect pada rilis terbaru (verifikasi di `docs/qa/seo-growth-100x.md`). |
| **Pelacakan Konversi GA4** | **Belum terpasang (N/A)** | Belum ada `gtag` / `dataLayer` di `apps/web/src/`; konversi organik historis belum tercatat. |

> **Catatan Arsip Data:** Direktori `gilabs.id-Performance-on-Search-2026-12-13/` di repositori saat ini kosong karena file CSV mentah tidak di-commit ke Git. Angka baseline di atas dikunci dari hasil audit resmi ekspor tersebut per Desember 2026. Ekspor bulanan berikutnya wajib disimpan di ruang penyimpanan analitik tim dengan penamaan `gsc-YYYY-MM-DD-90d/`.

### 1.2 Diagnosa Awal Baseline
1. **Ketergantungan Penuh pada Brand Search:** Dengan 0 klik non-brand, Google belum melihat `gilabs.id` sebagai otoritas topik untuk kategori komersial (*Developer as a Service*, *Forward Deployed Engineer*, biaya pengembangan software, ERP/POS custom).
2. **Sinyal Audiens B2B yang Sehat:** Dominasi Desktop (66,7%) dan Indonesia (97,4%) menandakan pengunjung yang sudah mengenal GiLabs adalah profesional/pemilik bisnis lokal. Saat artikel informasional (`/blog/*`) dan `/kalkulator-biaya-software` masuk halaman 1, porsi Mobile diperkirakan naik ke kisaran 45%-55%, sehingga pengalaman mobile (`375px`, target sentuh >= 44px) wajib dijaga.
3. **Pemulihan Ekuitas URL Lama:** Perbaikan 19 URL legacy (`/id/*`, `/en/*`) ke HTTP 308 menjadi prasyarat dasar agar crawl budget dan sinyal peringkat tidak terbuang ke halaman 404.

### 1.3 Milestone Pertumbuhan 30 / 90 / 180 Hari Menuju 100x

Target jangka menengah adalah **100x pertumbuhan klik kuartalan**, dari **39 klik/90 hari** menjadi **3.900 klik/90 hari** (~1.300 klik/bulan pada fase stabil). Seluruh angka pada tabel di bawah adalah **Target Milestone** (bukan jaminan atau data historis).

| Horizon Waktu | Target Klik Kumulatif (Rolling 90 Hari) | Target Klik Bulanan (Run-Rate) | Target Tayangan Bulanan | Porsi Klik Non-Brand | Fokus Halaman Pendorong Utama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Baseline (Hari 0)** | **39 klik** (Aktual) | ~13 klik/bln (Aktual) | ~63/bln (Aktual) | 0% (Aktual) | Homepage & kueri brand `gilabs` |
| **Hari 30 (Bulan 1)** | **120 - 180 klik** | 80 - 120 klik/bln | 3.000 - 6.000/bln | >= 50% | Pemulihan redirect 308, indeksasi `/daas-indonesia`, `/fde-indonesia`, `/kalkulator-biaya-software`, 4-6 artikel blog awal |
| **Hari 90 (Bulan 3)** | **750 - 1.200 klik** | 400 - 600 klik/bln | 15.000 - 25.000/bln | >= 80% | Top 10 untuk long-tail biaya software & DaaS/FDE, 15-20 artikel cluster terindeks, distribusi off-page awal |
| **Hari 180 (Bulan 6)** | **3.900+ klik (Target 100x)** | 1.300 - 1.800 klik/bln | 45.000 - 70.000/bln | >= 90% | Top 3-5 untuk klaster `/kalkulator-biaya-software`, halaman layanan inti, dan 30+ artikel blog otoritatif |

**Kriteria Lulus Tiap Fase:**
- **Hari 30:** 100% URL di `sitemap.xml` berstatus *Indexed* di GSC, 0 error 404 dari URL legacy, dan GA4 custom events aktif terekam di DebugView & Realtime.
- **Hari 90:** Minimal 15 kueri non-brand masuk posisi 1-20 di GSC, dan minimal 20 sesi berinteraksi penuh dengan `/kalkulator-biaya-software` per bulan.
- **Hari 180:** Run-rate klik organik menyentuh >= 1.300 klik/bulan (ekuivalen >= 3.900 klik per 90 hari) dengan minimal 10-20 aksi high-intent (klik WhatsApp / Checkout) per bulan dari kanal organik.

---

## 2. Funnel Konversi Organik End-to-End & Model ROI

### 2.1 Peta Funnel End-to-End

```text
[1] GSC Impression
       |  (CTR organik: ditentukan relevansi Title, Meta Description, Rich Result)
       v
[2] Organic Click (Landing Entry)
       |  Entry utama: /blog/*, /fde-indonesia, /daas-indonesia, /kalkulator-biaya-software
       v
[3] Engaged Session (Micro-Conversion)
       |  Definisi: scroll >= 60% pada /blog/* ATAU interaksi >= 1 kontrol di /kalkulator-biaya-software
       |            ATAU klik FAQ/navigasi layanan di /daas-indonesia & /fde-indonesia
       v
[4] High-Intent Action (Macro-Lead / GA4 Key Event)
       |  Definisi: klik tombol Checkout (/checkout?plan=...) ATAU klik WhatsApp konsultasi
       v
[5] Paying Subscription (Revenue Aktual di Billing Portal)
          Starter (Rp4.500.000/bln) | Growth (Rp8.000.000/bln) | Scale (Rp14.000.000/bln)
          *Catatan: Paket Mahasiswa (Rp300.000/bln) dilacak sebagai segmen terpisah.
```

### 2.2 Struktur Harga Resmi GiLabs sebagai Basis Unit Economics

| Paket | Harga Bulanan | Estimasi LTV 6 Bulan | Estimasi LTV 12 Bulan | Peran dalam Model ROI SEO |
| :--- | :--- | :--- | :--- | :--- |
| **Starter** | Rp4.500.000/bln | Rp27.000.000 | Rp54.000.000 | Entry B2B DaaS (1 tugas aktif). |
| **Growth** | Rp8.000.000/bln | Rp48.000.000 | Rp96.000.000 | Paket inti UKM/startup berkembang (2 tugas paralel). |
| **Scale** | Rp14.000.000/bln | Rp84.000.000 | Rp168.000.000 | Paket prioritas FDE & sistem multi-cabang/ERP. |
| **Paket Mahasiswa** | Rp300.000/bln | Rp1.800.000 | Rp3.600.000 | Segmen akademik terpisah (`/mahasiswa`); dikeluarkan dari perhitungan ARPU B2B agar tidak mendistorsi ROI. |

### 2.3 Model Matematika Break-Even & Skenario ROI (Ilustrasi Unit Economics)

> **Peringatan Metodologi:** Karena pelacakan GA4 belum berjalan pada periode Sep-Des 2026, seluruh rasio konversi di bawah ini adalah **Target Benchmark Ilustratif B2B SaaS/Services**, bukan rasio konversi historis GiLabs. Angka aktual wajib menggantikan asumsi ini setelah minimal 90 hari data GA4 terkumpul.

**Asumsi Biaya Investasi SEO Internal (Ilustrasi Operasional):**
Misalkan alokasi upaya SEO bulanan (penulisan konten teknis, optimasi on-page, pemeliharaan kalkulator, dan distribusi off-page) bernilai ekuivalen **Rp5.000.000 - Rp8.000.000/bulan** (atau **Rp30.000.000 - Rp48.000.000 per 6 bulan**).

**Perhitungan Break-Even Langsung:**
- **1 klien Growth bertahan 6 bulan** = `Rp8.000.000 x 6` = **Rp48.000.000**. Satu klien ini saja menutup seluruh biaya upaya SEO selama 6 bulan pada batas atas asumsi biaya (Rp8jt/bln).
- **1 klien Starter bertahan 6 bulan** = `Rp4.500.000 x 6` = **Rp27.000.000**. Menutup ~5,4 bulan biaya upaya SEO pada skenario biaya Rp5jt/bln.
- **1 klien Scale bertahan 6 bulan** = `Rp14.000.000 x 6` = **Rp84.000.000**. Menghasilkan surplus bersih 1,75x hingga 2,8x dari total biaya SEO 6 bulan.

**Simulasi Funnel pada Fase Target 100x (3.900 Klik Organik / Kuartal = 1.300 Klik / Bulan):**

| Skenario (Target Benchmark, Bukan Historis) | Klik Organik / Kuartal | Engaged Session Rate (Target) | High-Intent Action Rate dari Klik (Target) | High-Intent Leads / Kuartal | Close Rate dari Lead ke Bayar (Target) | Klien B2B Baru / Kuartal | Estimasi Pendapatan 6 Bulan (Asumsi Mix Starter/Growth) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Konservatif** | 3.900 | 35% (1.365 sesi) | 0,8% | ~31 aksi | 5% | **1 - 2 klien** | **Rp27jt - Rp75jt** (1 Starter atau 1 Starter + 1 Growth) |
| **Moderat (Base)** | 3.900 | 45% (1.755 sesi) | 1,5% | ~58 aksi | 7% | **3 - 4 klien** | **Rp123jt - Rp171jt** (mis. 1 Starter + 2-3 Growth) |
| **Optimistis** | 3.900 | 55% (2.145 sesi) | 2,5% | ~97 aksi | 8% | **6 - 7 klien** | **Rp280jt - Rp360jt** (mix Starter, Growth, dan 1 Scale) |

**Rumus Evaluasi ROI Aktual (Dipakai Setelah Data GA4 + Billing Tersedia):**

```text
Organic SEO ROI (%) = ((Gross Revenue dari Klien Atribusi Organik - Total Biaya SEO) / Total Biaya SEO) x 100
CAC Organik (Rp)    = Total Biaya SEO Periode T / Jumlah Klien Baru Atribusi Organik Periode T
Payback Period (bln)= CAC Organik / MRR Rata-Rata Klien Baru
```

Untuk menghubungkan klik organik dengan pembayaran nyata di portal (`app.gilabs.id` / `/checkout`), simpan parameter atribusi *first-touch* (`utm_source`, `utm_medium`, `utm_campaign`, `landing_page`) di `sessionStorage` saat pertama mendarat, lalu ikutkan sebagai metadata non-PII saat pengguna menekan tombol Checkout atau mengirim pesan WhatsApp terformat.

---

## 3. Spesifikasi Pelacakan GA4 Custom Event & Konvensi UTM

### 3.1 Prasyarat Implementasi Teknis di `apps/web`
1. **Inisialisasi GA4:** Tambahkan `NEXT_PUBLIC_GA_MEASUREMENT_ID` (format `G-XXXXXXXXXX`) dan muat skrip GA4 menggunakan `@next/third-parties/google` (`GoogleAnalytics`) di `apps/web/src/app/layout.tsx` hanya saat environment produksi aktif.
2. **Helper Terpusat:** Buat helper tipis `trackEvent(eventName, params)` di `apps/web/src/shared/lib/analytics.ts` yang mengecek `typeof window !== "undefined" && typeof window.gtag === "function"`, sehingga aman saat SSR dan tidak pernah melempar error jika diblokir ad-blocker.
3. **Aturan Privasi & Kebersihan Data:**
   - Dilarang mengirim PII (email, nomor telepon pengguna, nama lengkap, isi chat bebas) ke parameter event GA4.
   - Seluruh nama event dan parameter memakai huruf kecil `snake_case`.
   - Event scroll (`blog_scroll_depth`) hanya boleh terpicu **maksimal satu kali per threshold per pageview** agar tidak memicu duplikasi.

### 3.2 Kamus Custom Event GA4 per Rute

#### A. `/kalkulator-biaya-software`
Parameter diselaraskan langsung dengan tipe data pada `apps/web/src/features/landing/utils/softwareCalculator.data.ts`.

| Nama Event | Pemicu (Trigger) | Parameter Wajib (Tipe & Nilai Valid) | GA4 Key Event? |
| :--- | :--- | :--- | :--- |
| `calculator_interact` | Pengguna mengubah jenis proyek, slider jumlah modul, durasi, toggle opsi tambahan, atau klik reset (gunakan debounce 600ms khusus slider `moduleCount` agar tidak spam). | `control_name` (`project_kind` \| `module_count` \| `duration_months` \| `needs_integrations` \| `needs_multi_branch` \| `needs_priority_fde` \| `reset`), `control_value` (string), `project_kind` (`internal-app` \| `erp-pos` \| `crm-field` \| `web-portal`), `module_count` (number, 3-20), `duration_months` (number, 3 \| 6 \| 12) | Tidak (Micro-Engagement) |
| `calculator_plan_recommended` | Rekomendasi paket berubah akibat interaksi pengguna (dipicu saat `recommendedPlanCode` berubah, atau saat pengguna berinteraksi pertama kali dan melihat hasil). | `recommended_plan` (`starter` \| `growth` \| `scale`), `gilabs_monthly_idr` (number), `gilabs_total_idr` (number), `savings_vs_inhouse_idr` (number), `savings_vs_agency_idr` (number), `complexity_score` (number) | Tidak (Micro-Engagement) |
| `calculator_whatsapp_click` | Pengguna klik tombol CTA konsultasi WhatsApp pada panel hasil kalkulator. | `recommended_plan` (`starter` \| `growth` \| `scale`), `project_kind` (string), `module_count` (number), `duration_months` (number), `gilabs_monthly_idr` (number), `cta_location` (`result_card` \| `bottom_cta`) | **Ya (Key Event)** |
| `calculator_checkout_click` | Pengguna klik tombol lanjut ke `/checkout` dari rekomendasi paket kalkulator. | `recommended_plan` (`starter` \| `growth` \| `scale`), `gilabs_monthly_idr` (number), `gilabs_total_idr` (number), `destination_url` (string, path relatif mis. `/checkout?plan=growth`) | **Ya (Key Event)** |

#### B. `/fde-indonesia` dan `/daas-indonesia`

| Nama Event | Pemicu (Trigger) | Parameter Wajib (Tipe & Nilai Valid) | GA4 Key Event? |
| :--- | :--- | :--- | :--- |
| `service_cta_click` | Pengguna klik tombol CTA utama, paket harga, kalkulator, atau WhatsApp di halaman layanan. | `service_page` (`fde-indonesia` \| `daas-indonesia`), `cta_intent` (`checkout` \| `whatsapp` \| `calculator` \| `pricing`), `cta_label` (string), `cta_section` (`hero` \| `comparison` \| `pricing_bridge` \| `closing`), `plan_code` (`starter` \| `growth` \| `scale` \| `none`) | **Ya** (khusus `cta_intent` = `checkout` atau `whatsapp`) |
| `faq_expand` | Pengguna membuka elemen `<details>` FAQ (hanya dipicu saat state berubah dari tertutup ke terbuka, `event.currentTarget.open === true`). | `page_type` (`fde-indonesia` \| `daas-indonesia` \| `kalkulator-biaya-software`), `faq_index` (number, 1-based), `faq_question` (string, maksimal 80 karakter) | Tidak (Micro-Engagement) |

#### C. `/blog/[slug]`

| Nama Event | Pemicu (Trigger) | Parameter Wajib (Tipe & Nilai Valid) | GA4 Key Event? |
| :--- | :--- | :--- | :--- |
| `blog_scroll_depth` | Pembaca mencapai kedalaman baca artikel (`25%`, `60%`, `90%`). Threshold `60%` dipakai sebagai penanda **Engaged Reader**. | `article_slug` (string), `article_category` (string), `scroll_percent` (number: `25` \| `60` \| `90`) | Tidak (`60%` = Engaged Session) |
| `blog_toc_click` | Pembaca klik tautan di Table of Contents (Daftar Isi) artikel. | `article_slug` (string), `heading_id` (string), `heading_text` (string, maksimal 80 karakter) | Tidak (Micro-Engagement) |
| `blog_related_service_click` | Pembaca klik kartu/tautan layanan terkait atau kalkulator di dalam/akhir artikel blog. | `article_slug` (string), `target_path` (`/daas-indonesia` \| `/fde-indonesia` \| `/kalkulator-biaya-software` \| `/pricing` \| `/checkout`), `placement` (`inline_callout` \| `end_of_article` \| `sidebar`) | Tidak (Assisted Conversion) |

### 3.3 Konfigurasi Custom Dimensions di GA4 Admin
Agar parameter di atas bisa dianalisis di GA4 Explorations dan Looker Studio, daftarkan Custom Dimensions (Event-scoped) berikut di **GA4 Admin > Custom Definitions**:
- `recommended_plan`, `project_kind`, `service_page`, `cta_intent`, `cta_section`, `article_slug`, `article_category`, `target_path`, `scroll_percent`.
- Custom Metrics (Event-scoped): `gilabs_monthly_idr` (Currency: IDR), `gilabs_total_idr` (Currency: IDR), `module_count` (Standard).

### 3.4 Konvensi Penamaan UTM untuk Distribusi Off-Page

**Aturan Wajib UTM:**
1. **Dilarang keras memakai UTM pada tautan internal** (misalnya dari `/blog/*` ke `/kalkulator-biaya-software`). UTM pada tautan internal akan memutus sesi organik dan mengacaukan atribusi *First User Source* di GA4.
2. Seluruh nilai menggunakan **huruf kecil (`lowercase`)**, pemisah kata dengan tanda hubung (`-`) atau garis bawah (`_`) secara konsisten, tanpa spasi dan tanpa karakter khusus.
3. Format standar:
   `https://gilabs.id/<path>?utm_source=<sumber>&utm_medium=<kanal>&utm_campaign=<kampanye>&utm_content=<varian>`

| Parameter | Fungsi | Nilai Standar yang Diizinkan |
| :--- | :--- | :--- |
| `utm_source` | Platform atau domain pengirim trafik | `linkedin`, `x`, `instagram`, `youtube`, `github`, `medium`, `devto`, `whatsapp`, `newsletter`, `partner_<nama>` |
| `utm_medium` | Jenis kanal distribusi (harus sesuai Default Channel Group GA4) | `social` (posting organik), `community` (forum/grup), `referral` (direktori/partner/guest post), `email` (newsletter), `video` (deskripsi YouTube) |
| `utm_campaign` | Inisiatif atau klaster konten (format `YYYYq<n>_<topik>`) | `2026q4_kalkulator_biaya`, `2027q1_daas_launch`, `2027q1_fde_awareness`, `2027q1_blog_erp` |
| `utm_content` | Pembeda format kreatif atau posisi tautan | `carousel_slide_akhir`, `bio_link`, `comment_pin`, `readme_badge`, `cta_text_link`, `video_desc` |

**Contoh URL Distribusi Siap Pakai:**
- LinkedIn (posting peluncuran kalkulator):
  `https://gilabs.id/kalkulator-biaya-software?utm_source=linkedin&utm_medium=social&utm_campaign=2026q4_kalkulator_biaya&utm_content=post_founder`
- GitHub (README / repositori open-source GiLabs):
  `https://gilabs.id/daas-indonesia?utm_source=github&utm_medium=referral&utm_campaign=2027q1_daas_launch&utm_content=readme_footer`
- Guest Post / Artikel Sindikasi (Medium / Dev.to):
  `https://gilabs.id/fde-indonesia?utm_source=medium&utm_medium=referral&utm_campaign=2027q1_fde_awareness&utm_content=inline_author_bio`

---

## 4. Matriks Diagnostik & Tindakan GSC (Halaman Stagnan atau Menurun)

Matriks ini dijalankan pada **evaluasi mingguan (cek anomali indeks)** dan **evaluasi bulanan (audit posisi, CTR, dan konversi)**. Gunakan rentang perbandingan 28 hari terakhir vs 28 hari sebelumnya di Google Search Console, dikombinasikan dengan data GA4 per *Landing Page*.

### 4.1 Decision Rules untuk 5 Skenario Utama

| Skenario | Kondisi Pemicu (Threshold Eksak) | Diagnosa Akar Masalah (Checklist Berurutan) | Tindakan Perbaikan Konkret | SLA & Target Verifikasi |
| :--- | :--- | :--- | :--- | :--- |
| **(a) Belum Terindeks Setelah 14 Hari** | URL baru sudah terbit >= 14 hari, masuk `sitemap.xml`, namun di GSC URL Inspection berstatus *URL is not on Google*, *Discovered - currently not indexed*, atau *Crawled - currently not indexed*. | 1. Cek HTTP status (wajib `200`, bukan `308`/`404`/`5xx`) dan tag `noindex` / `robots.txt`.<br>2. Cek jumlah internal link menuju URL tersebut (apakah *orphan page* dengan < 2 internal link?).<br>3. Cek kualitas & duplikasi konten (apakah terlalu pendek < 450 kata atau terlalu mirip halaman lain di registri `docs/content-strategy.md`?).<br>4. Cek render HTML awal (pastikan SSR/SSG, tanpa `"use client"` di `page.tsx`). | 1. Pastikan lulus `pnpm check:seo` dan `pnpm check:humanizer --strict`.<br>2. Tambahkan minimal 3 internal link kontekstual dari halaman yang sudah terindeks (homepage, footer, atau artikel terkait).<br>3. Jika status *Crawled - not indexed*, tingkatkan kedalaman konten (tambah tabel data, contoh nyata, atau FAQ unik) lalu ajukan *Request Indexing* manual di GSC. | Verifikasi ulang **7-14 hari** setelah *Request Indexing*. Target: status berubah ke *Indexed*. |
| **(b) Terindeks tetapi Posisi 50-100** | URL berstatus *Indexed* >= 30 hari, tayangan > 0, namun posisi rata-rata kueri target berada di rentang **50,0 - 100,0**. | 1. Cek **Search Intent Mismatch**: bandingkan 5 hasil teratas Google untuk kueri target (apakah Google menampilkan panduan edukasi, daftar harga, atau alat kalkulator?).<br>2. Cek **Kanibalisasi Keyword**: apakah ada 2+ URL di `gilabs.id` yang memperebutkan kueri yang sama?<br>3. Cek **Otoritas Topik & Backlink**: apakah halaman berdiri sendiri tanpa artikel pendukung (*cluster*) dan 0 backlink eksternal? | 1. Selaraskan struktur H1/H2 dan format halaman dengan intent dominan SERP tanpa meniru kompetitor.<br>2. Jika terjadi kanibalisasi, gabungkan konten atau perjelas fokus kata kunci unik sesuai registri anti-kanibalisasi.<br>3. Terbitkan 2-3 artikel pendukung (*cluster*) yang menautkan anchor text relevan ke halaman ini, lalu distribusikan 1-2 tautan off-page berkualitas. | Evaluasi pergerakan posisi dalam **30-45 hari**. Target: naik ke posisi **< 30**. |
| **(c) Posisi 11-20 ("Striking Distance")** | URL berada di halaman 2 Google (**posisi rata-rata 11,0 - 20,0**) dengan >= 50 tayangan/28 hari. Ini adalah peluang ROI tercepat menuju halaman 1. | 1. Buka tab *Queries* khusus URL tersebut di GSC; temukan kueri dengan tayangan tinggi yang belum tercantum eksplisit di H2/H3 atau paragraf pembuka.<br>2. Cek kelengkapan entitas & subtopik dibandingkan peringkat 1-5.<br>3. Cek kecepatan halaman (LCP < 2,5s, CLS < 0,1) dan validitas JSON-LD (`Service` / `BlogPosting` / `FAQPage`). | 1. Lakukan **Targeted Content Refresh**: tambahkan 1-2 subbagian baru yang menjawab langsung kueri halaman 2, perkuat jawaban ringkas di 150 kata pertama, dan tambahkan tabel perbandingan atau studi kasus nyata GiLabs.<br>2. Tambahkan 3-5 internal link baru dari halaman berotoritas tertinggi di `gilabs.id` (homepage, `/pricing`, artikel terpopuler).<br>3. Perbarui `updatedAt` / `dateModified` hanya jika ada pembaruan substantif. | Evaluasi dalam **21-30 hari**. Target: masuk **Top 10 (posisi <= 10)** dengan kenaikan klik >= 50%. |
| **(d) Posisi 1-5 tetapi CTR < 3%** | URL sudah menang di **posisi rata-rata 1,0 - 5,0** (>= 100 tayangan/28 hari), namun **CTR < 3,0%**. | 1. Cek tampilan SERP aktual (mode penyamaran, lokasi Indonesia): apakah Google menulis ulang `<title>` karena kepanjangan (> 60 karakter) atau terlalu generik?<br>2. Cek apakah SERP dipenuhi *AI Overview*, iklan berbayar, atau *Featured Snippet* yang mencuri klik.<br>3. Cek apakah judul kurang spesifik (tidak memuat angka, tahun/konteks Indonesia, atau manfaat konkret). | 1. Tulis ulang `metadata.title` (<= 55 karakter, tanpa duplikasi `| GiLabs`) dengan proposisi nilai spesifik (misal menyebut angka/estimasi lokal atau pembeda DaaS/FDE).<br>2. Perbaiki `metadata.description` (120-155 karakter) menjadi ringkasan manfaat yang memicu rasa ingin tahu tanpa clickbait.<br>3. Pastikan `BreadcrumbList` dan `FAQPage` valid di Rich Results Test; catat tanggal perubahan di log eksperimen untuk perbandingan 28 hari sebelum vs sesudah. | Evaluasi **28 hari** pasca-deploy (minimal 100 tayangan baru). Target: **CTR >= 4% - 6%** untuk non-brand. |
| **(e) Trafik Tinggi tetapi 0 Konversi WhatsApp/Checkout** | Landing page organik mencatat **>= 150 klik organik/28 hari**, namun `calculator_whatsapp_click`, `calculator_checkout_click`, dan `service_cta_click` (`checkout`/`whatsapp`) = **0**. | 1. **Cek Teknis Tracking Dulu:** uji langsung di GA4 DebugView apakah event benar-benar terpicu saat klik tombol (hindari salah diagnosa karena bug tracking).<br>2. **Cek Kualitas Trafik & Intent:** periksa `blog_scroll_depth` (apakah pembaca keluar sebelum 25%?) dan daftar kueri GSC (apakah trafik datang dari kueri mahasiswa/pencari kerja/definisi umum yang tidak punya niat beli B2B?).<br>3. **Cek Friksi UX & Penawaran:** apakah CTA terlalu tersembunyi di bawah fold, pesan terlalu kaku, atau tidak ada jembatan natural dari artikel edukasi ke `/kalkulator-biaya-software`? | 1. Jika bug tracking: perbaiki listener `trackEvent` dan verifikasi ulang.<br>2. Jika *scroll_depth* < 25%: perbaiki hook pembuka agar langsung menjawab masalah pembaca di layar pertama.<br>3. Jika *scroll_depth* >= 60% namun 0 klik CTA: sisipkan *inline callout* relevan menuju `/kalkulator-biaya-software` (bukan langsung memaksa ke `/checkout`), tambahkan bukti sosial/studi kasus relevan, dan perjelas pesan pre-filled WhatsApp agar rendah friksi. | Evaluasi dalam **28 hari** pasca-perubahan UX/CTA. Target: rasio High-Intent Action **>= 0,8% - 1,5%** dari klik organik halaman tersebut. |

### 4.2 Ritme Pelaporan & Eksekusi Analitik

| Frekuensi | Aktivitas Utama | Output / Artefak | Penanggung Jawab |
| :--- | :--- | :--- | :--- |
| **Mingguan (Setiap Senin, 15 menit)** | Cek GSC *Pages (Indexing)* untuk URL baru dan anomali 404/5xx; cek GA4 Realtime/Events untuk memastikan tidak ada tracking yang putus setelah deploy. | Catatan singkat status indeks & alert teknis jika ada halaman gagal terindeks > 14 hari. | Data Analyst + Technical SEO |
| **Bulanan (Tanggal 1-3, 60 menit)** | Ekspor data GSC 28 hari & 90 hari; gabungkan dengan data GA4 Key Events dan jumlah klien baru di billing; jalankan **Matriks Diagnostik 5 Skenario** untuk memilih maksimal 3-5 halaman prioritas perbaikan bulan berjalan. | Laporan Bulanan SEO ROI (Klik Brand vs Non-Brand, Funnel Conversion, Daftar Aksi Top 5 URL). | Data Analyst + SEO Strategist + Content |
| **Kuartalan (Hari 90 & 180)** | Audit progres terhadap Milestone 100x (39 -> 3.900 klik/90 hari), kalibrasi ulang asumsi conversion rate pada Bagian 2.3 menggunakan data GA4 aktual, dan hitung CAC serta Payback Period kanal organik. | Review Eksekutif ROI Organik & penyesuaian alokasi klaster konten kuartal berikutnya. | Data Analyst + Leadership GiLabs |
