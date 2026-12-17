# Catatan Keputusan Arsitektur (Architecture Decisions Record - ADR)

Dokumen ini mencatat keputusan-keputusan teknis yang diambil selama pengembangan GiLabs Portal sesuai prinsip Aturan 2.1 (satu paragraf per keputusan).

---

## ADR-001: Monorepo Menggunakan pnpm Workspace Tanpa Turborepo
Kami memilih monorepo berbasis pnpm workspace standar tanpa menambahkan orkestrator seperti Turborepo atau Nx guna menjaga kompleksitas tetap minimal dan menghindari dependensi berlebih yang belum diperlukan pada skala proyek ini.

## ADR-002: Backend Go dengan Gin, GORM, dan Migrasi Goose Mandiri
Backend menggunakan Go dengan Gin dan driver GORM PostgreSQL untuk performa tinggi dan kesederhanaan, dengan migrasi berbasis Goose SQL murni yang di-embed langsung per modul dan memiliki tabel versi mandiri (`goose_<modul>`) untuk mencegah keterikatan skema antar modul tanpa menggunakan AutoMigrate.

## ADR-003: Frontend Single Page Application (SPA) Vite + React 19 + Tailwind v4
Aplikasi seluruhnya berada di balik autentikasi login sehingga tidak memerlukan Server-Side Rendering (SSR) maupun SEO publik; oleh karenanya Vite + React 19 dengan code splitting lazy routing dan Tailwind CSS v4 berbasis token semantik dipilih karena jauh lebih sederhana, ringan, dan cepat dalam pengembangan.

## ADR-004: Penetapan Port Database Lokal Default 5434
Karena port standar PostgreSQL 5432 dan 5433 pada mesin host pengembang telah digunakan oleh service lokal lain, port mapping container PostgreSQL di `docker-compose.yml` diset default ke `5434:5432` dengan fleksibilitas konfigurasi melalui environment variable `DB_PORT`.

## ADR-005: Fallback Otomatis Eksekusi Bruno CLI via npx
Untuk menjamin pengujian API otomatis (`pnpm qa:api`) dapat berjalan tanpa kegagalan baik pada mesin pengembang lokal yang belum menginstal `bru` secara global maupun pada lingkungan CI/CD, script runner mendeteksi ketersediaan binary `bru` dan melakukan fallback otomatis ke `npx @usebruno/cli`.

## ADR-006: Pemisahan Kontrak Interface Modul ke Package platform/module
Untuk menghindari siklus impor (import cycle) antara `internal/modules/registry.go` dengan subpackage modul (`internal/modules/<id>`), kontrak interface `Module` dan struct `Permission` diletakkan di `internal/platform/module`, sehingga modul dapat mengimpor platform secara sah sesuai Aturan 2.2 tanpa melanggar batasan arsitektur.

## ADR-007: Penetapan Port API Server Backend Default 8085
Karena port 8080 pada mesin host pengembang sedang digunakan oleh service lokal lain, port listening server API Go dan proxy Vite diatur default ke `8085` dengan fleksibilitas konfigurasi melalui flag `--port` dan environment variable `PORT`.

## ADR-008: Status Task in_review Tidak Menghabiskan Kuota Slot Aktif
Kami menetapkan asumsi bahwa hanya status `active` yang menghabiskan kuota slot task aktif organisasi (`core_orgs.active_slot_limit`), sedangkan status `in_review` tidak menghabiskan kuota slot karena pekerjaan rekayasa staf telah tuntas dan menunggu verifikasi atau penerimaan klien, sehingga slot rekayasa dapat dialokasikan untuk memproses task terencana berikutnya tanpa memblokir kapasitas produksi.

## ADR-009: Penyimpanan Berkas Bukti Bayar Terisolasi Melalui Platform Storage
Sesuai arsitektur AGENTS.md 2.2 dan instruksi Prompt P4c, berkas bukti pembayaran klien disimpan di luar folder publik melalui package `internal/platform/storage` dengan nama berkas acak UUIDv7. Package ini menyediakan validasi tipe berkas asli melalui magic bytes sniffing (PNG, JPEG, PDF) dan batas ukuran 5 MB guna mencegah berkas tipuan, serta hanya dapat diunduh melalui endpoint terautentikasi yang menegakkan isolasi tenant tanpa URL publik langsung.

## ADR-010: Caddy 2.8 Alpine sebagai Reverse Proxy Produksi dan Penyaji Aset Statis SPA
Kami memilih Caddy 2.8 Alpine untuk image web produksi (`deploy/Dockerfile.web` dan `deploy/Caddyfile`) karena menyediakan penyajian aset statis berkinerja tinggi, kompresi otomatis Zstandard dan Gzip, dukungan SPA fallback native via `try_files`, reverse proxy terintegrasi ke backend API, dan deklarasi header keamanan modern (CSP, HSTS, X-Frame-Options) dalam konfigurasi yang jauh lebih ringkas dan deklaratif dibandingkan Nginx.

## ADR-011: Typed Fallback Stubbing untuk Verifikasi Penghapusan Modul Mandiri
Ketika suatu modul dihapus (`verify-module-removal.mjs`), rute komposisi frontend seperti `HomePage` dan `ActionQueuePage` membutuhkan interface tipe data dan hooks stub agar tetap lulus pemeriksaan ketat TypeScript compiler (`tsc --noEmit`). Kami mengimplementasikan stubbing terpusat via `feature-fallback.ts` yang dipetakan dinamis melalui `tsconfig.json` path alias saat verifikasi dijalankan, memastikan penghapusan modul tidak merusak build dan tes unit aplikasi tersisa.

## ADR-012: Dukungan Method HEAD pada Endpoint Health & Ready untuk Kompatibilitas Container Healthcheck
Perintah `wget --spider` yang umum digunakan dalam healthcheck container Alpine mengeksekusi request HTTP method `HEAD` secara bawaan. Untuk memastikan container API dapat melaporkan status `healthy` secara andal tanpa kegagalan 404, router backend mendaftarkan handler endpoint `/health` dan `/ready` untuk mendukung method `GET` dan `HEAD` secara bersamaan.

## ADR-013: Modul Workspace Independen dengan SSE dan Fallback Polling Tanpa Broker Eksternal
Kami memisahkan fitur live chat organisasi dan diskusi per request ke dalam modul backend mandiri `workspace` (tabel `ws_messages`) menggunakan Server-Sent Events (`GET /api/v1/workspace/stream` dengan `http.NewResponseController` untuk menonaktifkan batas waktu tulis 15 detik khusus koneksi stream) yang dipadukan dengan polling cadangan di klien dan referensi request berupa teks biasa (`request_ref`, `request_title_snapshot`), sehingga kolaborasi real-time berjalan tanpa menambah Redis/broker eksternal serta tetap menjaga batas isolasi antar modul.

## ADR-014: Konfirmasi Estimasi Developer, Roadmap Prioritas Fitur, dan Brief Visual pada Backlog
Untuk menangani permintaan berlingkup besar lintas paket langganan tanpa memblokir pengiriman request klien secara kaku, tabel `bl_requests` diperluas lewat migrasi `00002` dengan kolom brief visual (`ui_style`, `color_theme`), konfirmasi developer (`estimated_duration`, `developer_note`, `confirmed_at`, `confirmed_by_name`), dan daftar prioritas fitur bertahap (`roadmap_items` JSONB) yang memungkinkan developer menetapkan estimasi waktu sesuai kapasitas slot paket sementara klien dapat mengatur urutan prioritas fitur sebelum dikerjakan.

## ADR-015: Kolom Kontak WhatsApp pada Form Sign Up (Wajib) dan Sign In (Opsional Pembaruan)
Untuk memenuhi kebutuhan nomor WhatsApp yang dapat dihubungi pada alur autentikasi tanpa merusak sesi login akun lama atau akun staf, kolom `whatsapp` ditambahkan ke `core_users` (migrasi `00004`) dengan aturan wajib diisi saat pendaftaran baru (`/signup`, `/checkout` tamu, dan `/auth/invite`) serta ditampilkan secara opsional pada `/login` sehingga pengguna lama yang belum memiliki nomor WhatsApp dapat langsung menyimpannya saat masuk sementara kredensial `{email, password}` biasa tetap berjalan mulus.

## ADR-016: Fitur Default Diskusi Tim Developer & Penambahan Fitur Terjadwal oleh Engineer
Agar klien non-teknis dapat langsung mengirim project tanpa bingung memecah fitur di awal, `/requests/new` menyertakan item fitur bawaan *"Diskusi Fitur Bareng Tim Developer"* (`kind: question`) yang dapat dibiarkan atau diganti. Sebagai pasangannya, endpoint `POST /api/v1/staff/requests/:id/roadmap` diaktifkan kembali menggunakan izin `PermBacklogSchedule` (yang memang dimiliki `staff_engineer`) agar engineer dapat menambahkan fitur hasil diskusi beserta tanggal mulai/selesai opsional langsung dari workspace, sementara hak membuat project baru dan mengubah urutan prioritas klien tetap eksklusif milik klien.

## ADR-017: Penempatan Fitur Masukan (`core_feedbacks`) di Core dan Penjelajah Project Sidebar Staf
Kami menempatkan tabel `core_feedbacks` beserta endpoint masukan pengguna dan kotak masuk admin (`staff:feedback:manage`) di dalam package `internal/core` (sejajar dengan `core_assets` dan `core_orgs`) karena masukan dapat dikirim oleh seluruh peran terautentikasi (klien maupun staf) tanpa menciptakan keterikatan antar modul fungsional, sementara preferensi project berbintang dan mode filter sidebar staf (`Dibintangi`, `Semua`, `Klien`) disimpan di `localStorage` klien melalui `useEngineerTodoStore` sehingga pengembang dapat berpindah antar project lintas organisasi dari halaman mana saja tanpa menambah kolom atau tabel backend baru.

## ADR-018: Alur Dua Jalur Pembuatan Project (Konsultasi vs Mandiri), Status Granular Fitur, dan Mekanisme Wajib Change Request
Untuk memfasilitasi pemilik usaha non-teknis tanpa menghambat klien yang sudah siap dengan spesifikasi fitur, kami memisahkan alur project baru menjadi jalur konsultasi (`bl_consultations`) dan jalur mandiri (`bl_requests.origin`) yang keduanya bermuara pada entitas `bl_requests` yang sama dengan kuota sesi konsultasi setara `core_orgs.active_slot_limit` per bulan (hangus bila sudah dijadwalkan/disusun brief agar tidak disalahgunakan) serta menjaga teks masalah asli klien. Setelah project keluar dari status `inbox`, seluruh pengubahan lingkup atau pembatalan oleh klien wajib diajukan melalui `bl_change_requests` untuk ditinjau staf lewat `StaffInboxHub`, sedangkan fitur yang telah selesai (`done`) dan project berstatus `done`/`cancelled` bersifat immutable permanen serta reaktivasi project `done` lewat penambahan fitur baru wajib melewati kunci baris organisasi dan pengecekan `active_slot_limit` guna menutup celah bypass kuota slot aktif.

## ADR-019: Penyatuan Pengiriman Email Resend Berbasis Edge-Trigger untuk Chat dan Template HTML Editorial Eksklusif
Untuk mengatasi terputusnya pengiriman email antara sistem notifikasi in-app (`EmitNotificationToOrgMembers` / `EmitNotificationToStaff`) dan `ResendMailer`, kami menyatukan dispatch email ke dalam pipeline `core` tanpa message queue eksternal dengan aturan cerdas: seluruh kejadian transaksional penting (project baru, konsultasi, revisi/persetujuan brief, change request, konfirmasi estimasi, penyelesaian fitur, rilis, tagihan, bukti bayar, serta verifikasi pembayaran) langsung dikirim ke klien maupun engineer sesuai preferensi `core_notification_prefs`, sedangkan pesan live chat (`NotifCategoryChat`) hanya memicu email saat transisi dari 0 ke 1 pesan belum dibaca pada grup percakapan terkait (`edge-triggered`) agar terhindar dari spam beruntun, disertai pelindung alamat dummy RFC 2606 (`@example.com`) pada endpoint produksi Resend dan sistem template HTML berbasis tabel bergaya obsidian editorial yang kompatibel lintas klien email modern.

## ADR-020: Modul Maintenance Aplikasi Independen, Manajemen VPS Engineer, dan Jembatan Tagihan via Core
Kami membangun modul backend `maintenance` beserta fitur frontend `maintenance` untuk inventaris aplikasi lintas klien, alur pengajuan deploy setelah project selesai, skor kompleksitas penawaran paket maintenance, gerbang kesiapan produksi, dan manajemen fleet VPS (`mt_servers`, `mt_apps`, `mt_deploy_requests`, `mt_update_logs` dengan tabel migrasi `goose_maintenance`). Integrasi pemindai dependensi otomatis eksternal ditunda pada fase ini sehingga pelacakan pembaruan keamanan, versi, backup, serta masa berlaku SSL dan domain dicatat melalui log pembaruan terstruktur. Untuk menjaga aturan isolasi modul tanpa impor antarmodul maupun foreign key lintas tabel, penerbitan dan pengecekan status tagihan (`invoice_kind = 'maintenance'`) dijembatani melalui hook opsional di package `core` (`billing_bridge.go`), sehingga pembayaran tagihan maintenance melunasi invoice tanpa mengubah periode langganan engineering klien dan penghapusan modul tetap bersih.

## ADR-021: Formulir Konsultasi Proyek Tertulis (Discovery 12 Langkah A-L) Pengganti Link Meet
Untuk menggantikan jadwal rapat sinkron dengan alur discovery tertulis yang dapat disimpan otomatis lintas perangkat tanpa membuang kuota saat masih berstatus draf, kami memperluas `bl_consultations` (migrasi `00008`) dengan kolom `form_schema_version`, `current_step`, `discovery_answers` (JSONB per kunci field), `clarification_rounds` (maksimal 2 putaran pertanyaan lanjutan tertulis beserta alasan ditanyakan), dan `submitted_at`, serta memindahkan pengisian ke halaman khusus `/consultations/new` dan `/consultations/[id]`. Lampiran formulir klien menggunakan ulang jalur `core_assets` (`client_reference`) dengan membuka dukungan PDF terverifikasi magic-byte di samping PNG/JPEG/WebP pada `storage.InspectAndSanitizeUpload`, sedangkan tanggapan staf (`StaffInboxHub`) dan tinjauan brief klien disederhanakan tanpa kolom jadwal/link meeting agar langsung mengarah pada klarifikasi tertulis dan persetujuan brief menjadi project `planned`.

## ADR-022: Hardening Konkurensi, Database Pool, & Reverse Proxy Tanpa Redis/Broker Eksternal
Menindaklanjuti hasil load test k6 produksi (`162x` alert `768 worker_connections are not enough` pada Nginx host, kejenuhan hash Argon2id 2 vCPU, ketiadaan cache sesi/katalog, serta potensi *race condition* & *N+1 queries*), seluruh parameter pool, timeout HTTP, backpressure semafor Argon2id, TTL singleflight in-memory (`plans`, `session`, `R2 usage`, `/ready`), pool worker email terikat, batas koneksi SSE + write deadline, *optimistic locking* (`bl_requests.version`), penguncian transaksi `FOR UPDATE`, *circuit breaker* panggilan Xendit/Resend, pembatas laju per-IP, dan `Idempotency-Key` in-memory digerakkan melalui konfigurasi `internal/platform/config` yang dikalibrasi khusus untuk VPS 2 vCPU / 7,7 GiB RAM tanpa menambah layanan terpisah seperti Redis atau message broker eksternal sesuai Prinsip 2.1.

## ADR-023: Halaman Pemasaran Khusus Paket Mahasiswa (/mahasiswa) dengan Transaksi via WhatsApp
Untuk menyasar segmen mahasiswa yang membandingkan biaya langganan AI (~Rp367.520/bulan) tanpa menurunkan persepsi nilai layanan langganan B2B GiLabs dan tanpa menambah kerumitan modul penagihan backend, kami menempatkan penawaran **Paket Mahasiswa (Rp300.000/project)** pada halaman pemasaran terpisah `/mahasiswa` berdesain vertikal super ringkas (`Hero` -> `Scope Rp300rb` -> `Form Brief WA & FAQ`) di atas latar gradient semantik halus dengan kontainer boilerplate `threads-container` dan sorotan warna semantik tanpa font latin, serta tautan silang ringan pada `/pricing`. Halaman tersebut membatasi lingkup secara eksplisit pada 1 proyek web CRUD sederhana atau landing page dinamis (maks. 1-2 role, 3-4 modul CRUD, 5-7 halaman, verifikasi KTM/email `.ac.id`, kuota 10 slot/bulan, bukan joki skripsi) dan mengarahkan seluruh transaksi melalui screening chat WhatsApp menggunakan generator brief tervalidasi Zod menuju `NEXT_PUBLIC_WHATSAPP_NUMBER` (fallback placeholder `6281234567890`).

## ADR-024: Pipeline Konten Markdown Internal Tanpa Dependensi Tambahan
Untuk menyajikan studi kasus dan artikel blog panjang (>= 1.200 kata) yang ramah terhadap linter `scripts/check-blog-humanizer.mjs` sekaligus aman dari penyisipan HTML sembarangan, kami membangun parser dan renderer Markdown terbatas internal di `apps/web/src/shared/lib/simpleMarkdown.ts` dan `apps/web/src/shared/ui/markdown-blocks.tsx` tanpa menambah pustaka eksternal seperti `remark`, `rehype`, atau `gray-matter` sesuai Prinsip 2.1. Berkas `.md` disimpan di `apps/web/src/content/<koleksi>/` dan hanya dibaca melalui `node:fs` di Server Component halaman Next.js (`page.tsx`) saat build/SSG sehingga bundel JavaScript klien tetap minimal dan bebas dari modul Node.js.

## ADR-025: Registri Satu-Intent-Satu-URL dan Penyatuan Use Cases ke dalam Studi Kasus
Untuk mencegah kanibalisasi kata kunci antara halaman layanan, studi kasus, dan artikel blog sekaligus menjaga transparansi faktual, kami menetapkan registri satu primary intent untuk satu URL di `docs/content-strategy.md` yang ditegakkan lewat tes keunikan `primaryKeyword` pada `caseStudies.content.test.ts`, mewajibkan label tegas antara `Implementasi Nyata` dan `Skenario Referensi` tanpa mengarang metrik performa klien, serta memutuskan tidak membuat pohon rute `/use-case/*` terpisah karena studi kasus problem-led di `/studi-kasus/[slug]` sudah mengisi peran penangkapan masalah operasional spesifik sementara niat komersial dikonsolidasikan ke `/solusi/[slug]`.

## ADR-026: Konsolidasi Redirect 301 URL Warisan, Halaman Kategori Lean DaaS/FDE, Alat Kalkulator Gratis, dan llms.txt
Berdasarkan data Google Search Console (`gilabs.id-Performance-on-Search-2026-12-13`) yang menunjukkan 19 dari 22 URL bertayangan merupakan rute warisan `/id/*` dan `/en/*` yang sebelumnya menghasilkan 404 atau 307 sementara dengan 0 klik organik non-brand, kami mengubah seluruh rute warisan tersebut menjadi permanent redirect (`permanent: true`) di `apps/web/next.config.ts` menuju rute tujuan paling relevan, menertibkan metadata/OpenGraph seluruh halaman publik agar bebas warning linter SEO, menyediakan `public/llms.txt` dan `public/llms-full.txt` untuk visibilitas mesin pencari AI, serta menambahkan tiga halaman berarsitektur super-lean bergaya `/mahasiswa` tanpa pill badge maupun eyebrow pada domain utama `gilabs.id` (bukan EMD terpisah agar otoritas domain terkonsolidasi): `/daas-indonesia`, `/fde-indonesia`, dan alat interaktif gratis `/kalkulator-biaya-software`.

## ADR-027: Penajaman Positioning FDE DaaS dan Klaster Konten Era AI App Builder All-in-One (Hercules)
Menanggapi kemunculan platform AI app builder all-in-one seperti Hercules yang sudah menyatukan agen multi-mode, database/hosting tertutup, serta auth bawaan di kisaran $25-$199/bulan, kami mempertahankan model langganan FDE DaaS GiLabs (Starter Rp4,5jt, Growth Rp8jt, Scale Rp14jt/bulan) tanpa mengubah struktur paket inti, tetapi menajamkan pesan nilai jual di halaman publik (`VibeCodingStatementSection`, `OwnershipSection`, `FaqSection`, dan FAQ `/cara-kerja`) dari sekadar perbandingan prototipe menjadi empat keunggulan nyata: kepemilikan 100% source code dan server self-hosted tanpa vendor lock-in, privasi data bisnis yang tidak dipakai melatih model AI pihak ketiga, integrasi operasional lokal Indonesia (QRIS, Faktur Pajak/Coretax, ERP lokal, gudang offline), serta jalur migrasi AI-to-Production. Di sisi SEO, kami menerbitkan dua artikel berintent unik (`/blog/hercules-ai-app-builder-vs-software-custom-bisnis` dan `/blog/ai-app-builder-vs-daas-indonesia`) serta menyegarkan `/blog/mengapa-ai-generated-apps-butuh-engineer` sesuai standar `docs/seo-standart.md` dan `docs/human-writing-playbook.md`.







