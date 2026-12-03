Rangkaian Prompt Bertahap: Portal Langganan GiLabs
Versi 1.0 · 24 November 2026 · Untuk AI coding (Claude Code, Cursor, dan sejenisnya) · Repo baru dan kosong · Setiap prompt dijalankan di sesi chat terpisah
1. Peta Eksekusi
Produk: portal langganan engineering di app.gilabs.id. Klien login, memasukkan request ke backlog, melihat task aktif dan kapasitas, membaca catatan rilis mingguan, dan mengelola invoice. Staf GiLabs mengelola semua klien dari aplikasi yang sama lewat konsol staf.
Gelombang 1 (sendiri): P1 Fondasi repo, tooling, sistem desain awal, dan loop QA. Gabungkan ke branch utama sebelum lanjut.
Gelombang 2 (2 sesi paralel):
• P2a Core API (auth, organisasi, tim, peran, audit, notifikasi dasar). Path milik: apps/api/internal/core dan tools/bruno/core
• P2b Sistem desain dan shell aplikasi. Path milik: apps/web/src/shared, apps/web/src/app, apps/web/src/routes/dev
Gelombang 3 (sendiri, setelah P2a dan P2b digabung): P3 Auth UI, akun, dan tim, terhubung ke API nyata. Path milik: apps/web/src/features/auth, features/team, features/account, dan routes terkait.
Gelombang 4 (3 sesi paralel, setelah P3 digabung):
• P4a Backlog dan kapasitas task aktif. Path milik: apps/api/internal/modules/backlog dan apps/web/src/features/requests
• P4b Catatan rilis (delivery). Path milik: .../modules/delivery dan .../features/releases
• P4c Billing manual (paket, invoice, bukti bayar). Path milik: .../modules/billing dan .../features/billing
Gelombang 5: P5 Konsol staf, dashboard klien, dan notifikasi email menyeluruh.
Gelombang 6: P6 Hardening, performa, deployment, dan serah terima.
Cara menjalankan paralel
• Satu sesi = satu git worktree dan satu branch, contoh: git worktree add ../wt-p2a -b feat/p2a-core.
• Sesi hanya boleh mengubah path miliknya. File bersama yang boleh disentuh hanya registry modul backend dan frontend (tambah atau hapus satu baris), pnpm-lock.yaml, dan go.sum. Konflik di file itu diselesaikan manusia saat merge.
• Jangan merge branch sebelum laporan QA-nya hijau semua.
• Prasyarat mesin: Go 1.25+, Node 22+, pnpm 9+, Docker (untuk PostgreSQL lokal), Bruno CLI (npm i -g @usebruno/cli, perintah bru run). Disarankan juga MCP Bruno dan MCP browser berbasis Chrome (misalnya Chrome DevTools MCP) aktif di klien AI.
Keputusan yang sudah dikunci (ubah di sini sebelum mulai kalau tidak setuju)
• Backend Go + Gin + GORM + PostgreSQL 16+. Migrasi dengan goose. Alasan: portal ini hosted dan multi-tenant, jadi database server lebih tepat daripada SQLite.
• Frontend Vite + React + TypeScript strict + Tailwind v4 + React Router + TanStack Query + Zustand + Zod + react-hook-form. Alasan: seluruh aplikasi berada di balik login, tidak butuh SEO atau SSR, dan SPA lebih sederhana serta konsisten dengan aplikasi GiLabs lain.
• Satu origin: SPA dan API di app.gilabs.id, API di /api/v1 lewat reverse proxy. Tidak ada CORS.
• Login memakai cookie HttpOnly dan tabel sesi di database, bukan JWT.
• Multi-tenant satu database: kolom org_id di setiap tabel milik klien, isolasi ditegakkan di repository dan dibuktikan dengan tes.
• Peran: staff_admin, staff_engineer, client_owner, client_member.
• Id modul: backlog, delivery, billing. Awalan tabel: core_, bl_, dl_, bill_.
• Pembayaran v1 manual (transfer bank, klien mengunggah bukti, staf mengonfirmasi). Tanpa payment gateway.
• Harga paket indikatif (Starter Rp7.500.000, Growth Rp15.000.000, Scale Rp30.000.000 per bulan) adalah hipotesis, disimpan di seed katalog dan mudah diubah.
• Monorepo pnpm workspace tanpa Turborepo. Nama produk sementara: GiLabs Portal (satu konstanta).
Sengaja tidak masuk v1
Payment gateway, chat realtime, SSO, aplikasi mobile, lampiran berkas di request (cukup tautan), UI multi-bahasa, dan PDF invoice (cukup tampilan siap cetak).
2. Aturan Global
Tempel seluruh bagian ini di atas prompt P1. P1 menyimpannya ke AGENTS.md dan docs/ai/GLOBAL_RULES.md. Prompt berikutnya hanya meminta AI membaca file itu.
2.1 Prinsip
• Sederhana. Dilarang menambah microservice, message queue, cache terpisah, event sourcing, GraphQL, atau abstraksi generik yang belum dibutuhkan. Tiga baris kode yang mirip lebih baik daripada satu abstraksi prematur.
• Kerjakan hanya yang diminta prompt. Jika ragu, pilih opsi paling sederhana dan catat alasannya di docs/DECISIONS.md (satu paragraf per keputusan).
• Satu langkah kecil, satu commit. Format: feat(backlog): ..., fix(core): ..., test(...), chore(...).
• Jangan menyentuh path milik prompt lain. Jika butuh perubahan di sana, tulis di docs/qa/REQUESTS.md dan lanjutkan dengan solusi sementara.
• Jangan mengarang API, library, atau isi dokumentasi. Baca dokumentasi resmi saat memakai library, dan tandai bagian yang tidak bisa diverifikasi.
• Bahasa: teks yang dilihat pengguna (UI, pesan error, email) memakai Bahasa Indonesia. Kode, nama variabel, nama file, dan pesan commit memakai Bahasa Inggris.
2.2 Arsitektur backend (kontrak)
apps/api/
├── cmd/server/                 # serve, migrate, version, create-staff
└── internal/
    ├── platform/               # config, db, logger, httpx, mailer, storage
    ├── core/                   # auth, users, orgs, memberships, sessions, audit, numbering, notify
    └── modules/
        ├── registry.go         # satu-satunya tempat modul didaftarkan
        └── <id>/               # backlog, delivery, billing
            ├── module.go, domain.go, repository.go, service.go
            ├── handler.go, routes.go, permissions.go, seed.go
            ├── migrations/*.sql (di-embed)
            └── *_test.go
• Arah impor: modul boleh mengimpor core dan platform. core tidak boleh mengimpor modul. Modul tidak boleh mengimpor modul lain. Tidak ada FK atau join lintas modul. Referensi ke data modul lain disimpan sebagai TEXT biasa beserta snapshot nama. Tegakkan dengan tes yang memindai impor.
• Alur handler → service → repository. Handler tidak boleh memanggil repository langsung.
• Menghapus modul = hapus dua folder (backend dan frontend) + satu baris di tiap registry, lalu build dan tes sisanya tetap lulus. Dibuktikan dengan node scripts/verify-module-removal.mjs <id>.
• Batas task aktif per klien disimpan di core_orgs (kolom active_slot_limit) dan diatur lewat layanan core, sehingga modul backlog dan billing tidak saling mengimpor.
2.3 Arsitektur frontend (kontrak)
apps/web/src/
├── app/                 # providers, router, layout shell, route guard
├── routes/              # komposisi halaman, satu-satunya tempat hooks disambung ke components
├── features/<feature>/
│   ├── types/           # deklarasi tipe data (*.types.ts)
│   ├── schemas/         # validasi Zod schema (*.schema.ts)
│   ├── services/        # call API (fungsi fetch, *.service.ts)
│   ├── hooks/           # custom hooks: logika bisnis dan query (use*.ts)
│   ├── stores/          # Zustand untuk UI state saja (use*Store.ts)
│   ├── components/      # komponen UI presentasional, tanpa logika bisnis
│   ├── utils/           # helper khusus fitur
│   └── index.ts         # satu-satunya pintu masuk publik fitur
└── shared/
    ├── ui/              # komponen dasar semantik (Button, Input, Dialog, ...)
    ├── lib/             # apiClient, queryClient, format, cn
    ├── hooks/           # hooks umum
    └── styles/          # tokens.css, base.css
• Arah impor: routes → features → shared. Feature tidak boleh mengimpor feature lain. shared tidak boleh mengimpor feature. Impor lintas lapisan hanya lewat index.ts fitur.
• types: bentuk data. Boleh memakai z.infer dari schemas agar tidak ada duplikasi.
• schemas: satu sumber kebenaran untuk validasi form dan parsing respons API.
• services: hanya memanggil API lewat apiClient dan mem-parse respons dengan Zod. Tidak mengimpor hooks, stores, atau components.
• hooks: TanStack Query dan logika bisnis (query key factory per fitur, invalidasi, mapping error). Tidak berisi JSX.
• stores: Zustand hanya untuk UI state (sidebar, filter tampilan, dialog terbuka). Dilarang menyimpan data server di store.
• components: murni presentasional. Data dan callback masuk lewat props. Dilarang memanggil services atau hooks query di dalamnya.
• Batas ini ditegakkan oleh scripts/check-feature-boundaries.mjs (atau aturan ESLint), dibuktikan dengan tes yang sengaja melanggar.
2.4 Sistem desain semantik (satu sumber, konsisten)
• Semua gaya berasal dari token di apps/web/src/shared/styles/tokens.css memakai @theme Tailwind v4, dalam dua lapis: primitif (palet mentah) lalu semantik (surface, surface-raised, border, text, text-muted, primary, primary-foreground, success, warning, danger, info, focus-ring, dan seterusnya). Skala spacing, tipografi, radius, bayangan, z-index, dan durasi animasi juga token.
• Komponen hanya boleh memakai kelas semantik. Dilarang: warna hex atau rgb, kelas palet mentah (misalnya bg-blue-500), nilai arbitrary untuk warna atau ukuran (misalnya w-[137px]), style inline, dan CSS di luar tokens.css, base.css, dan komponen shared/ui.
• Varian komponen memakai cva dan helper cn. Radix primitives atau shadcn/ui boleh jadi basis, tetapi seluruh gayanya dipetakan ke token semantik.
• Mode gelap dilakukan dengan mengganti nilai token semantik (prefers-color-scheme dan atribut data-theme), bukan dengan kelas dark: di tiap komponen.
• Skrip scripts/check-semantic-css.mjs memindai pelanggaran di atas dan gagal bila ada. Skrip ini masuk CI dan diuji dengan pelanggaran sengaja.
• Komponen fitur menyusun komponen shared/ui. Dilarang membuat tombol, input, atau modal sendiri di dalam fitur.
2.5 Standar UX (wajib untuk setiap halaman)
• Setiap data async punya empat keadaan yang dirancang: loading (skeleton, bukan spinner kosong), empty (dengan ajakan tindakan), error (dengan tombol coba lagi), dan sukses.
• Form: validasi Zod inline per field, pesan Indonesia yang spesifik, tombol submit nonaktif saat mengirim, fokus pindah ke field error pertama, data tidak hilang saat gagal.
• Tindakan destruktif memakai dialog konfirmasi yang menyebut apa yang akan hilang. Tindakan sukses memberi toast singkat. Gunakan optimistic update hanya bila aman dan ada rollback.
• Aksesibilitas: seluruh alur bisa dipakai dengan keyboard, fokus terlihat, label terhubung ke input, aria yang benar untuk dialog dan menu, kontras memenuhi WCAG AA, target sentuh minimal 44px, dan hormati prefers-reduced-motion.
• Responsif mobile-first. Verifikasi di 375, 768, dan 1280 piksel. Tabel lebar menggulir di dalam wadahnya sendiri, tidak membuat halaman bergeser ke samping.
• Format: Rupiah (id-ID, tanpa desimal), tanggal id-ID dengan zona waktu Asia/Jakarta, angka dan status memakai komponen yang sama di seluruh aplikasi.
• Sesi habis atau 401: arahkan ke login dengan tujuan semula tersimpan. 403 dan 404 punya halaman sendiri. Setiap rute punya error boundary.
• Tidak ada layout shift saat data dimuat, judul halaman unik per rute, dan salinan teks (copy) konsisten: nada ramah, kalimat aktif, tanpa jargon teknis ke klien.
2.6 Konvensi data
• Tabel diawali core_, bl_, dl_, bill_. Maksimal sekitar 8 tabel per modul. Tabel baru harus dibenarkan di docs/DECISIONS.md.
• Primary key id bertipe TEXT berisi UUIDv7. Setiap tabel milik klien punya kolom org_id NOT NULL dengan index.
• Uang: BIGINT Rupiah penuh. Dilarang float. Pembulatan setengah ke atas dalam satu fungsi bersama.
• Waktu: TIMESTAMPTZ disimpan UTC. Tanggal bisnis: DATE menurut zona Asia/Jakarta.
• Soft delete (deleted_at) hanya untuk data master. Transaksi, invoice, dan riwayat tidak pernah dihapus; pakai status void atau pembatalan.
• Enum disimpan sebagai TEXT dengan CHECK. Foreign key aktif di dalam satu modul.
• Dilarang trigger, view, dan stored procedure. Index hanya untuk kolom filter atau pengurutan yang dipakai.
• Migrasi goose, satu set per modul dengan tabel versi sendiri (goose_<modul>), SQL murni. Migrasi yang sudah dirilis tidak boleh diedit, hanya ditambah.
• Isolasi tenant: semua query repository wajib melewati helper TenantScope(orgID). Akses ke data org lain menghasilkan 404 (bukan 403) agar keberadaan data tidak bocor. Hanya endpoint berawalan /staff yang boleh lintas org, dan diperiksa peran staf di backend.
2.7 API dan keamanan
• Awalan /api/v1. Respons selalu envelope {success, data, error, meta}. Error berisi {code, message_id, message_en, fields}; code stabil dan UPPER_SNAKE, contoh AUTH_INVALID_CREDENTIALS, VALIDATION_FAILED, BACKLOG_SLOT_FULL.
• Daftar: parameter page, per_page (maks 100), q, sort; meta berisi page, per_page, total.
• Cookie sesi HttpOnly; Secure; SameSite=Lax. Token sesi acak 32 byte; yang disimpan di database hanya hash-nya. Token yang sama diterima lewat header Bearer untuk klien non-browser (Bruno). Mutasi dengan cookie wajib membawa header X-Requested-With: app.
• Izin diperiksa di backend (RequirePermission). UI hanya mencerminkan.
• Kata sandi memakai argon2id. Tidak ada kredensial bawaan; akun staf pertama dibuat lewat perintah create-staff. Rate limit dan penguncian sementara pada login dan reset sandi. Secret hanya dari environment, tidak ada di log maupun repo.
• Header keamanan (CSP, X-Content-Type-Options, Referrer-Policy, frame-ancestors) diterapkan. Semua input divalidasi. Setiap mutasi menulis audit log.
2.8 Panduan performa: modern-web-guidance
• Sebelum mengerjakan tugas* frontend apa pun (komponen, routing, gambar, font, bundle, form, aksesibilitas) dan sebelum audit performa, AI wajib menjalankan panduan modern-web-guidance dari Google (slash command /modern-web-guidance) dan menerapkan rekomendasinya.
• Catat di docs/qa/<id-prompt>.md bagian "Panduan performa diterapkan": panduan apa yang dibaca dan keputusan apa yang diambil karenanya.
• Jika perintah itu tidak tersedia di klien, catat di docs/qa/BLOCKERS.md dan lanjutkan dengan praktik standar (code splitting per rute, lazy loading, dimensi gambar eksplisit, font seperlunya, hindari re-render besar) tanpa mengarang isi panduan.
• Anggaran performa (catat dan tegakkan lewat laporan build): JavaScript awal maksimal 200 KB gzip, LCP di bawah 2,5 detik pada profil mobile terbatas, CLS di bawah 0,1, INP di bawah 200 ms. Semua halaman dimuat lazy per rute.
2.9 Loop engineering (wajib di setiap prompt)
1.  Sebelum menulis kode, tulis rencana uji di docs/qa/<id-prompt>.md: daftar kasus (jalur normal, input salah, batas nilai, hak akses, lintas tenant, kegagalan di tengah proses, dan kasus UX) beserta cara memverifikasi tiap kasus.
2.  Kerjakan per langkah kecil. Setelah tiap langkah jalankan: build, go vet, go test, golangci-lint, lint, typecheck, dan tes unit frontend.
3.  API dijalankan sungguhan. Nyalakan PostgreSQL (pnpm db:up) dan server di terminal, lalu uji fitur langsung. Tiap endpoint punya request Bruno di tools/bruno/<koleksi>/ dengan assertions untuk status, bentuk body, dan kode error. Kasus wajib: sukses, validasi gagal, tanpa login (401), tanpa izin (403), data org lain (404), dan data tidak ditemukan. Gunakan MCP Bruno bila tersedia, jika tidak pakai bru run.
4.  Uji menyeluruh lewat pnpm qa:api: skrip membuat database uji baru, menjalankan server, menjalankan bru run untuk koleksi terkait, mematikan server, dan keluar dengan kode non-nol jika ada yang gagal.
5.  UI dijalankan sungguhan. Nyalakan API dan dev server, lalu lewat MCP browser berbasis Chrome: buka halaman, jalankan alur pengguna (isi form, klik, navigasi), ambil screenshot di 375, 768, dan 1280 piksel (terang dan gelap), periksa console tanpa error, periksa panel network tanpa respons 4xx atau 5xx yang tidak disengaja, uji navigasi keyboard, dan jalankan trace performa atau audit Lighthouse pada halaman utama. Simpan bukti di docs/qa/evidence/<id-prompt>/. Bila MCP browser tidak tersedia, catat di BLOCKERS dan pakai tes komponen Vitest sebagai pengganti sementara.
6.  Nilai hasil terhadap standar UX 2.5 dan sistem desain 2.4. Setiap pelanggaran adalah bug.
7.  Jika ada yang gagal: tulis dugaan akar masalah, perbaiki akarnya (bukan gejalanya), lalu jalankan ulang seluruh rangkaian. Maksimal 5 putaran per masalah. Sesudah itu catat di docs/qa/BLOCKERS.md dan lanjut ke pekerjaan yang tidak bergantung padanya.
8.  Dilarang melemahkan, menghapus, atau me-skip tes agar lulus. Dilarang mengklaim lulus tanpa output nyata dari perintahnya.
9.  Sebelum selesai: jalankan seluruh tes repo (regresi), pnpm check:semantic-css, pnpm check:boundaries, node scripts/verify-module-removal.mjs untuk setiap modul yang ada, dan pindai sisa: TODO, console.log, kredensial, path mesin lokal.
10.  Tulis laporan akhir (2.10).
2.10 Laporan akhir
Tabel kasus uji (id, deskripsi, lulus atau gagal), daftar perintah yang dijalankan beserta ringkasan outputnya, tautan bukti screenshot dan trace, keputusan dan asumsi, panduan performa yang diterapkan, blocker yang tersisa, dan daftar file yang diubah di luar path milik prompt ini (idealnya kosong).
3. PROMPT P1: Fondasi Repo (jalankan sendiri, paling awal)
Konteks: repo ini kosong. Akan menjadi portal langganan engineering GiLabs (app.gilabs.id) berbasis multi-tenant. Aturan Global ditempel di atas prompt ini. Tugas P1 membuat kerangka yang compile, tooling, sistem desain awal, dan seluruh alat QA agar prompt berikutnya bisa berjalan paralel tanpa saling menabrak.
Tugas, berurutan:
1.  Verifikasi lingkungan. Cek versi Go, Node, pnpm, Docker, dan Bruno CLI. Catat MCP yang tersedia (Bruno, browser berbasis Chrome, dan lainnya) di docs/qa/tooling.md, lalu uji tiap satu dengan aksi nyata (bru run request health, buka halaman dev dan ambil screenshot). Catat fallback bila ada yang tidak tersedia.
2.  Simpan aturan. Salin Aturan Global ke AGENTS.md dan docs/ai/GLOBAL_RULES.md.
3.  Struktur repo. Buat struktur berikut dengan pnpm workspace:
gilabs-portal/
├── apps/
│   ├── api/             # Go (2.2)
│   └── web/             # Vite + React (2.3)
├── tools/bruno/         # koleksi per modul, environment local dan ci
├── scripts/             # qa-api, qa-ui-checklist, check-*, verify-module-removal
├── docs/                # ai/, contracts/, qa/, ARCHITECTURE.md, DECISIONS.md
├── deploy/              # diisi di P6
├── docker-compose.yml   # PostgreSQL lokal untuk dev dan uji
├── AGENTS.md
└── package.json         # skrip akar
4.  Backend.
    ◦ go.mod, Gin, GORM driver PostgreSQL, log terstruktur (slog), konfigurasi lewat environment dan flag (--port, --database-url, --env), validasi konfigurasi saat start.
    ◦ internal/platform/httpx: envelope respons, katalog kode error, middleware request id, recover, logging, header keamanan, dan helper pagination.
    ◦ internal/platform/db: koneksi dengan pool terkonfigurasi, helper transaksi, helper TenantScope.
    ◦ Migrasi: runner goose per modul dengan FS ter-embed dan tabel versi per modul. Tanpa AutoMigrate.
    ◦ Interface Module (id, migrasi, pendaftaran rute, daftar izin, seed opsional) dan modules/registry.go. Buat modul contoh example (tabel example_items, CRUD ringan, satu izin) khusus untuk menguji penghapusan modul. Modul ini dihapus di P6.
    ◦ Endpoint GET /api/v1/health dan GET /api/v1/ready (cek koneksi database).
    ◦ cmd/server dengan subperintah serve, migrate, version. create-staff hanya kerangka, diisi P2a.
5.  Frontend.
    ◦ Vite + React + TypeScript strict, Tailwind v4, React Router, TanStack Query, Zustand, Zod, react-hook-form, Vitest + Testing Library, ESLint, Prettier. Alias @/ ke src.
    ◦ Struktur src sesuai 2.3 dengan satu fitur contoh example yang memuat ketujuh folder.
    ◦ shared/lib/apiClient: fetch wrapper dengan credentials same-origin, header X-Requested-With, pembacaan envelope, parsing Zod, normalisasi error ke tipe tunggal, dan penanganan 401 terpusat. queryClient dengan default yang masuk akal (staleTime, retry yang tidak mengulang 4xx).
    ◦ Dev server memakai proxy /api ke API lokal. Semua rute dimuat lazy.
6.  Sistem desain awal. tokens.css dua lapis (primitif dan semantik, terang dan gelap), base.css, helper cn dan contoh cva pada satu komponen Button. Lengkapi sisanya di P2b. Terapkan panduan modern-web-guidance sejak langkah ini dan catat hasilnya.
7.  Alat QA.
    ◦ tools/bruno dengan environment local dan ci serta request health dan ready.
    ◦ scripts/qa-api.mjs (perintah pnpm qa:api sesuai 2.9) dan pnpm db:up, db:down, db:reset.
    ◦ scripts/check-semantic-css.mjs, scripts/check-feature-boundaries.mjs, scripts/verify-module-removal.mjs <id> (menyalin repo ke folder sementara, menghapus modul beserta barisnya di kedua registry, lalu menjalankan build dan tes; gagal jika ada error).
    ◦ docs/qa/ui-checklist.md: daftar periksa UX dari 2.5 yang dipakai tiap prompt saat verifikasi browser.
8.  Dokumen kontrak. docs/contracts/module-contract.md, api-conventions.md, data-conventions.md, frontend-conventions.md, design-system.md, ux-standards.md, dan docs/ARCHITECTURE.md (diagram folder dan arah impor). README.md tanpa path lokal.
9.  CI. .github/workflows/ci.yml: go vet, golangci-lint, go test dengan PostgreSQL service, pnpm lint, typecheck, test, build, check:semantic-css, check:boundaries, lalu pnpm qa:api.
Kasus uji minimum (tambahkan sendiri yang lain):
• Server serve dengan PostgreSQL dari docker-compose berjalan dan /api/v1/health serta /ready OK; Bruno lulus.
• Migrasi dijalankan dua kali tanpa efek; migrasi rusak ditolak dengan pesan jelas.
• Tes pemindai impor gagal bila core mengimpor modul atau modul mengimpor modul lain (buktikan dengan pelanggaran sengaja).
• check-feature-boundaries gagal bila feature mengimpor feature lain atau components memanggil services (buktikan dengan pelanggaran sengaja).
• check-semantic-css gagal untuk bg-blue-500, warna hex, nilai arbitrary, dan style inline (buktikan dengan pelanggaran sengaja).
• verify-module-removal example lulus.
• Halaman awal dibuka lewat MCP browser tanpa error console, screenshot 375, 768, 1280 tersimpan, dan ukuran bundle awal tercatat terhadap anggaran 2.8.
• Pencarian teks tidak menemukan kredensial, path lokal, atau TODO.
Selesai bila semua kasus lulus dan laporan akhir (2.10) ditulis.
4. PROMPT P2a: Core API (paralel dengan P2b)
Baca AGENTS.md, docs/ai/GLOBAL_RULES.md, dan docs/contracts/*. Anda hanya boleh mengubah apps/api/internal/core, tools/bruno/core, dan menambah tes. Core bukan modul, jadi registry modul tidak disentuh.
Tabel (maksimal sekitar 8, awalan core_): core_users (email unik huruf kecil, name, password_hash, staff_role kosong atau staff_admin atau staff_engineer), core_orgs (name, slug, status active atau suspended, active_slot_limit), core_memberships (user_id, org_id, role client_owner atau client_member), core_sessions, core_invites, core_password_resets, core_audit_logs, core_counters.
Tugas, berurutan:
1.  Rencana uji di docs/qa/p2a.md sebelum kode.
2.  Migrasi core dan seed minimal (tanpa kredensial).
3.  Auth. Sesi absolut 30 hari dan idle 7 hari, token hanya disimpan sebagai hash, token baru dibuat saat login, semua sesi lain dicabut saat sandi diganti atau direset. Kebijakan sandi minimum 10 karakter. Pesan error login dan lupa sandi tidak membocorkan apakah email terdaftar. Rate limit dan penguncian sementara per email dan per IP. Anggota org yang suspended ditolak dengan kode AUTH_ORG_SUSPENDED.
4.  Endpoint (semua di /api/v1):
    ◦ POST /auth/login, POST /auth/logout, GET /auth/me (pengguna, peran, org, izin efektif)
    ◦ POST /auth/password/forgot, POST /auth/password/reset, POST /auth/password/change
    ◦ GET /auth/invites/:token (pratinjau undangan), POST /auth/invites/:token/accept (buat akun atau tautkan akun yang ada)
    ◦ GET dan PATCH /orgs/current (nama usaha, hanya client_owner)
    ◦ GET /team/members, POST /team/invites, DELETE /team/invites/:id, PATCH /team/members/:id (ubah peran), DELETE /team/members/:id. Org wajib selalu punya minimal satu client_owner.
    ◦ Staf: GET dan POST /staff/orgs, GET dan PATCH /staff/orgs/:id (nama, status, active_slot_limit), POST /staff/orgs/:id/invites (undang pemilik pertama), GET /staff/audit-logs
5.  Izin. Tabel peran ke izin di docs/contracts/permissions.md, middleware RequirePermission dan RequireStaff, dan pemeriksaan keanggotaan org di setiap request klien.
6.  Audit. Helper audit yang dipanggil di setiap mutasi core dan dapat dipakai modul.
7.  Penomoran. core.Numbering.Next(ctx, tx, key, orgID) atomik, format dikendalikan pemanggil (contoh INV-2026-0001, REQ-0001). Uji paralel.
8.  Layanan untuk modul. core.Orgs: GetActiveSlotLimit, SetActiveSlotLimit (hanya dipanggil dari jalur staf atau billing), dan LockOrgForUpdate(tx, orgID) untuk menjaga konsistensi kapasitas.
9.  notify. Interface Mailer dengan implementasi log (dev, mencetak tautan penting ke log) dan SMTP (prod). Notifier.Send dipanggil setelah commit dan kegagalan hanya dicatat, tidak menggagalkan transaksi. Email undangan dan reset sandi dalam Bahasa Indonesia.
10.  CLI. server create-staff --email --name: sandi dibaca interaktif atau dari stdin, tidak lewat argumen. Idempoten dan diuji.
11.  Koleksi Bruno core lengkap dengan kasus wajib 2.9.
Kasus uji minimum:
• Hash token sesi tersimpan, token mentah tidak pernah ada di database atau log.
• Pengguna org A mengakses data org B lewat setiap endpoint core menghasilkan 404. Peran client_member tidak bisa mengundang (403).
• Rate limit login memblokir setelah batas terlampaui dan pulih setelah jendela waktu.
• Reset sandi: token sekali pakai, kedaluwarsa, dan mencabut semua sesi.
• Penurunan atau penghapusan owner terakhir ditolak.
• Penomoran 50 goroutine tidak menghasilkan nomor ganda.
• Pemindai impor lulus (core tidak mengimpor modul).
Selesai bila semua kasus lulus dan laporan akhir (2.10) ditulis.
5. PROMPT P2b: Sistem Desain dan Shell Aplikasi (paralel dengan P2a)
Baca AGENTS.md, docs/ai/GLOBAL_RULES.md, docs/contracts/design-system.md, ux-standards.md, dan frontend-conventions.md. Anda hanya boleh mengubah apps/web/src/shared, apps/web/src/app, apps/web/src/routes/dev, dan menambah tes. Jalankan modern-web-guidance sebelum mulai dan catat hasilnya.
Tugas, berurutan:
1.  Rencana uji di docs/qa/p2b.md.
2.  Token. Lengkapi tokens.css: skala warna primitif, token semantik terang dan gelap, tipografi (satu keluarga font dengan fallback sistem, pemuatan font seefisien mungkin), spacing, radius, bayangan, z-index, durasi. Dokumentasikan di docs/contracts/design-system.md beserta aturan pemakaiannya.
3.  Komponen shared/ui (semua berbasis token, cva, terdokumentasi di galeri): Button, IconButton, Input, Textarea, Select, Checkbox, Radio, Switch, FormField (label, bantuan, error), Dialog, ConfirmDialog, Drawer, DropdownMenu, Tabs, Table (responsif), Pagination, Badge dan StatusPill, Card, Avatar, Tooltip, Toast, Skeleton, Spinner, EmptyState, ErrorState, PageHeader, Breadcrumb.
4.  Shell. AuthLayout dan AppLayout (sidebar yang ringkas di mobile, topbar, pemilih tema, menu akun). Konfigurasi navigasi di app/nav.ts (item, rute, ikon, izin) sehingga fitur menambah satu entri. Halaman 403, 404, 500, error boundary per rute, dan fallback Suspense berupa skeleton.
5.  Kontrak sesi. app/session mendefinisikan tipe Session (status, user, org, izin) dan komponen RequireAuth dan RequireRole yang membacanya. Sediakan implementasi stub untuk pengujian. P3 akan mengganti implementasinya tanpa mengubah tipe.
6.  Utilitas format di shared/lib/format dengan tes: Rupiah, tanggal dan waktu id-ID zona Asia/Jakarta, waktu relatif, angka.
7.  Galeri /dev/ui menampilkan semua komponen beserta seluruh keadaannya. Rute ini hanya ada di mode dev dan harus terbukti tidak masuk build produksi.
8.  Tes aksesibilitas otomatis (misalnya axe) untuk setiap komponen.
Kasus uji minimum:
• Galeri dibuka lewat MCP browser di 375, 768, 1280 piksel, terang dan gelap; screenshot tersimpan; tanpa error console.
• Dialog dan menu: fokus terkurung dan kembali ke pemicu, Escape menutup, navigasi keyboard penuh.
• check:semantic-css lulus di seluruh kode baru. Tidak ada warna atau ukuran mentah.
• Build produksi tidak memuat /dev/ui. Bundle awal sesuai anggaran 2.8.
• Tes format memuat kasus batas (nol, negatif, jutaan, pergantian hari di zona Jakarta).
Selesai bila semua kasus lulus dan laporan akhir (2.10) ditulis.
6. PROMPT P3: Auth UI, Akun, dan Tim (jalankan sendiri, setelah P2a dan P2b digabung)
Baca AGENTS.md, docs/ai/GLOBAL_RULES.md, docs/contracts/*, dan koleksi Bruno core. Anda hanya boleh mengubah apps/web/src/features/auth, features/team, features/account, app/session (implementasi, bukan tipe), rute terkait di apps/web/src/routes, scripts/seed-dev.mjs, dan menambah tes. Jangan mengubah backend; kebutuhan perubahan ditulis di docs/qa/REQUESTS.md. Jalankan modern-web-guidance sebelum mulai.
Tugas, berurutan:
1.  Rencana uji di docs/qa/p3.md.
2.  scripts/seed-dev.mjs: membuat satu staf, satu org klien dengan owner dan member lewat API dan CLI. Sandi acak dicetak sekali ke terminal, tidak disimpan.
3.  Sesi. Implementasi SessionProvider: bootstrap lewat GET /auth/me, penanganan 401 terpusat (bersihkan cache, arahkan ke login dengan parameter tujuan), dan kebijakan agar redirect hanya ke jalur internal.
4.  features/auth: halaman login, lupa sandi, reset sandi, dan terima undangan, lengkap dengan schemas, services, hooks, dan pesan error yang ramah untuk AUTH_INVALID_CREDENTIALS, rate limit, dan AUTH_ORG_SUSPENDED.
5.  features/account: profil (nama), ganti sandi, dan nama usaha (hanya owner).
6.  features/team: daftar anggota dan undangan tertunda, form undang, ubah peran, hapus anggota dengan konfirmasi. Seluruh tombol yang tidak diizinkan disembunyikan atau dijelaskan alasannya.
7.  Navigasi: daftarkan entri menu lewat app/nav.ts dengan izin yang benar.
Kasus uji minimum (verifikasi dengan API dan UI sungguhan lewat MCP browser):
• Alur penuh: undang anggota (ambil tautan dari log mailer), terima undangan, login, logout.
• Sandi salah, rate limit, akun org suspended: pesan tepat dan fokus form benar.
• Sesi kedaluwarsa di tengah pekerjaan: diarahkan ke login lalu kembali ke halaman semula.
• client_member tidak melihat menu tim dan tidak bisa membuka URL-nya (403 yang rapi).
• Pengguna org A tidak bisa melihat apa pun milik org B lewat UI atau URL manual.
• Verifikasi 375, 768, 1280 piksel, terang dan gelap, keyboard, serta tanpa error console atau respons 4xx yang tidak disengaja.
Selesai bila semua kasus lulus dan laporan akhir (2.10) ditulis.
7. PROMPT P4a: Backlog dan Kapasitas Task Aktif (paralel dengan P4b dan P4c)
Baca AGENTS.md, docs/ai/GLOBAL_RULES.md, dan docs/contracts/*. Anda hanya boleh mengubah apps/api/internal/modules/backlog, apps/web/src/features/requests, rute /requests di apps/web/src/routes, tools/bruno/backlog, dan satu baris di tiap registry. Jalankan modern-web-guidance sebelum mengerjakan frontend.
Tabel (awalan bl_): bl_requests (nomor dari core.Numbering, title, description, acceptance_criteria, kind feature atau bug atau improvement atau integration atau question, priority low atau normal atau high atau urgent, status, position, requested_by dan snapshot nama, started_at, done_at), bl_comments (body, author snapshot, is_internal untuk catatan khusus staf), bl_status_history.
Aturan status:
• Alur: inbox → planned → active → in_review → done. Cabang: in_review → active (minta revisi, catatan wajib), any → parked, parked → planned, inbox atau planned → cancelled.
• Klien boleh: membuat request, mengubah judul, deskripsi, dan kriteria hanya selama inbox, membatalkan miliknya saat inbox atau planned, berkomentar, menerima hasil (in_review → done), dan meminta revisi. Staf mengatur sisanya, termasuk urutan prioritas.
• Status active menghabiskan slot sesuai core_orgs.active_slot_limit. Perpindahan ke active ditolak dengan BACKLOG_SLOT_FULL bila penuh. Pemeriksaan dilakukan dalam satu transaksi dengan LockOrgForUpdate. Catat asumsi bahwa in_review tidak menghabiskan slot di DECISIONS.md.
Endpoint:
• Klien: GET dan POST /requests, GET dan PATCH /requests/:id, POST /requests/:id/transition, GET dan POST /requests/:id/comments, GET /requests/capacity (slot terpakai, batas, jumlah per status).
• Staf: GET /staff/requests (lintas org, filter org_id, status, q), GET /staff/orgs/:orgId/requests, PATCH /staff/requests/:id (termasuk position), POST /staff/requests/:id/transition, komentar termasuk internal. Service dipakai bersama, hanya cakupan tenantnya yang berbeda.
• Perubahan status memanggil Notifier (setelah commit) ke pembuat request.
Frontend (features/requests): daftar dengan filter status, jenis, prioritas, pencarian, dan pagination yang tersimpan di parameter URL; tampilan papan baca-saja per status; form buat dan ubah dengan Zod; halaman detail dengan linimasa riwayat dan komentar; tombol aksi sesuai peran dengan alasan bila dinonaktifkan; komponen CapacityMeter; pesan ramah untuk BACKLOG_SLOT_FULL. Services menerima scope {client} atau {staff, orgId} agar komponen dapat dipakai konsol staf di P5. Ekspor hanya lewat index.ts.
Kasus uji minimum:
• Tabel transisi status diuji lengkap per peran (yang diizinkan dan yang ditolak).
• Balapan slot: 20 transisi paralel dengan batas 2 menghasilkan tepat 2 sukses.
• Catatan internal tidak pernah muncul di respons klien. Request org lain menghasilkan 404.
• Pagination, pengurutan, dan filter benar. per_page di atas 100 ditolak atau dipotong sesuai kontrak.
• UI: keadaan loading, kosong, error, dan sukses tiap halaman; filter bertahan saat reload; formulir memulihkan input saat gagal; verifikasi 375, 768, 1280 piksel serta keyboard lewat MCP browser.
• verify-module-removal backlog lulus.
Selesai bila semua kasus lulus dan laporan akhir (2.10) ditulis.
8. PROMPT P4b: Catatan Rilis / Delivery (paralel dengan P4a dan P4c)
Baca AGENTS.md, docs/ai/GLOBAL_RULES.md, dan docs/contracts/*. Anda hanya boleh mengubah apps/api/internal/modules/delivery, apps/web/src/features/releases, rute /releases di apps/web/src/routes, tools/bruno/delivery, dan satu baris di tiap registry. Jalankan modern-web-guidance sebelum mengerjakan frontend.
Tabel (awalan dl_): dl_releases (org_id, title misalnya "Rilis minggu 48", summary, period_start, period_end, status draft atau published, published_at, created_by snapshot), dl_release_items (release_id, org_id, request_ref berupa TEXT tanpa FK, title_snapshot, kind, note).
Aturan:
• Hanya staf yang membuat dan mengubah draft. Klien hanya melihat rilis berstatus published.
• Setelah terbit, hanya summary dan note yang boleh diedit, setiap edit menulis audit log dan menandai rilis "diperbarui" di UI. Rilis tidak dihapus.
• Saat terbit, Notifier mengirim email ringkas ke seluruh client_owner org (setelah commit, kegagalan hanya dicatat).
Endpoint:
• Klien: GET /releases (paginasi, terbaru dulu), GET /releases/:id.
• Staf: GET dan POST /staff/orgs/:orgId/releases, GET dan PATCH /staff/releases/:id, POST /staff/releases/:id/publish.
Frontend (features/releases): daftar bergaya linimasa, halaman detail yang nyaman dibaca (daftar item per jenis, rentang periode), keadaan kosong yang menjelaskan kapan rilis pertama muncul, serta komponen form staf dengan daftar item dinamis yang aksesibel (tambah, hapus, urutkan dengan keyboard) dan pratinjau sebelum terbit. Services menerima scope client atau staff seperti di P4a.
Kasus uji minimum:
• Klien tidak pernah melihat draft, bahkan lewat id langsung (404). Rilis org lain menghasilkan 404.
• Rilis yang sudah terbit menolak perubahan field yang dikunci dan mencatat audit untuk edit yang diizinkan.
• Email terbit dikirim ke semua owner dan tidak ke member (cek di log mailer).
• UI: keadaan loading, kosong, error, sukses; form item dinamis bisa dipakai penuh dengan keyboard; verifikasi 375, 768, 1280 piksel lewat MCP browser.
• verify-module-removal delivery lulus.
Selesai bila semua kasus lulus dan laporan akhir (2.10) ditulis.
9. PROMPT P4c: Billing Manual (paralel dengan P4a dan P4b)
Baca AGENTS.md, docs/ai/GLOBAL_RULES.md, dan docs/contracts/*. Anda hanya boleh mengubah apps/api/internal/modules/billing, apps/web/src/features/billing, rute /billing di apps/web/src/routes, tools/bruno/billing, dan satu baris di tiap registry. Jalankan modern-web-guidance sebelum mengerjakan frontend.
Tabel (awalan bill_): bill_plans (code, name, price_idr, active_slots, description, is_active), bill_subscriptions (org_id, plan_id, status pending atau active atau paused atau cancelled, current_period_start, current_period_end), bill_invoices (org_id, number dari core.Numbering, period_start, period_end, total, status draft atau sent atau paid atau void, due_date, issued_at, paid_at), bill_invoice_items (description, qty, unit_price, amount), bill_payments (invoice_id, org_id, amount, paid_date, proof_key, status pending atau confirmed atau rejected, review_note, reviewed_by snapshot).
Seed katalog: Starter Rp7.500.000 (1 slot), Growth Rp15.000.000 (2 slot), Scale Rp30.000.000 (slot sesuai kesepakatan, atur manual). Tandai di kode dan docs bahwa harga ini hipotesis dan bukan harga final.
Aturan:
• Staf memasang paket ke org: membuat subscription dan mengatur active_slot_limit lewat core.Orgs.SetActiveSlotLimit. Pergantian paket dicatat di audit.
• Staf membuat invoice per periode dengan item baris; total dihitung di backend dari item (BIGINT, tanpa float). Status draft → sent mengirim email ke owner.
• Klien melihat invoice berstatus sent, paid, atau void miliknya dan mengunggah bukti bayar: png, jpg, atau pdf, maksimal 5 MB, tipe diperiksa dari isi berkas (bukan hanya ekstensi), nama berkas acak, disimpan lewat platform/storage di luar folder publik, dan hanya bisa diunduh lewat endpoint yang memeriksa org dan peran.
• Staf mengonfirmasi atau menolak pembayaran (catatan wajib saat menolak). Konfirmasi bersifat idempoten: invoice menjadi paid dan periode subscription diperpanjang satu bulan kalender dari current_period_end (atau dari period_start bila pertama kali). Void hanya untuk draft atau sent tanpa pembayaran terkonfirmasi.
Endpoint:
• Klien: GET /billing/subscription, GET /billing/invoices, GET /billing/invoices/:id, POST /billing/invoices/:id/payments (unggah bukti), GET /billing/payments/:id/proof.
• Staf: GET dan PATCH /staff/billing/plans, PUT /staff/orgs/:orgId/subscription, GET dan POST /staff/orgs/:orgId/invoices, PATCH /staff/invoices/:id, POST /staff/invoices/:id/send, POST /staff/invoices/:id/void, GET /staff/payments (antrean menunggu tinjauan), POST /staff/payments/:id/confirm dan /reject.
Frontend (features/billing): kartu ringkasan langganan (paket, periode, slot), daftar dan detail invoice dengan gaya cetak (@media print memakai token, tanpa PDF), unggah bukti dengan validasi berkas di sisi klien, kemajuan, dan pesan error jelas, StatusPill konsisten, serta komponen form staf (pasang paket, buat invoice dengan item baris, konfirmasi atau tolak). Tampilkan hasil Rupiah hanya lewat shared/lib/format.
Kasus uji minimum:
• Perhitungan total dan pembulatan benar pada kasus batas. Tidak ada float di jalur uang.
• Konfirmasi dua kali menghasilkan efek sekali. Perpanjangan periode benar untuk 31 Januari, 29 Februari, dan pergantian tahun.
• Berkas palsu (ekstensi png berisi teks), berkas terlalu besar, dan tipe terlarang ditolak. Bukti org A tidak bisa diunduh pengguna org B (404).
• Transisi status invoice dan pembayaran diuji lengkap per peran.
• Pergantian paket mengubah active_slot_limit dan terlihat di GET /requests/capacity milik P4a (verifikasi lewat Bruno setelah merge, atau catat di REQUESTS.md bila belum bisa).
• UI: keadaan loading, kosong, error, sukses; unggah bukti bisa dipakai dengan keyboard; tampilan cetak invoice rapi; verifikasi 375, 768, 1280 piksel lewat MCP browser.
• verify-module-removal billing lulus.
Selesai bila semua kasus lulus dan laporan akhir (2.10) ditulis.
10. PROMPT P5: Konsol Staf, Dashboard Klien, dan Notifikasi (jalankan sendiri, setelah P4a, P4b, P4c digabung)
Baca AGENTS.md, docs/ai/GLOBAL_RULES.md, dan docs/contracts/*. Anda boleh mengubah apps/web/src/routes (dashboard dan admin), apps/web/src/features/notifications, apps/api/internal/core/notify, dan menambah tes. Fitur lain hanya dipakai lewat index.ts-nya. Jalankan modern-web-guidance sebelum mulai.
Tugas, berurutan:
1.  Rencana uji di docs/qa/p5.md.
2.  Dashboard klien di rute awal. Widget mandiri, masing-masing punya query, skeleton, dan error sendiri sehingga satu kegagalan tidak merusak halaman: kapasitas task aktif, request menunggu review, rilis terbaru, dan invoice yang perlu dibayar. Setiap widget mengarah ke halaman terkait dan punya keadaan kosong yang berguna.
3.  Konsol staf di /admin dengan layout dan menu sendiri (hanya staf):
    ◦ Antrean "perlu tindakan": request inbox, request in_review, dan pembayaran menunggu tinjauan, lintas org.
    ◦ Daftar klien (cari, filter status) dan form buat klien beserta undangan owner pertama.
    ◦ Detail klien dengan tab: ringkasan (paket, kapasitas, status), requests, rilis, invoice, dan tim, memakai ulang komponen fitur dengan scope staff.
    ◦ Ubah active_slot_limit dan suspend atau aktifkan org dengan konfirmasi.
    ◦ Tampilan audit log dengan filter.
4.  Notifikasi. Tabel core_notification_prefs (user_id, key, enabled) lewat migrasi core baru, halaman /account/notifications untuk mengatur preferensi, dan penghormatan preferensi di Notifier. Email keamanan (reset sandi, undangan) tidak bisa dimatikan. Audit seluruh email: undangan, reset sandi, perubahan status request, rilis terbit, invoice terbit, pembayaran dikonfirmasi atau ditolak. Semuanya memakai satu gaya teks dan nada yang konsisten, teks polos dengan HTML sederhana.
5.  Navigasi sadar peran: klien dan staf tidak pernah melihat menu milik satu sama lain.
Kasus uji minimum (API dan UI sungguhan):
• Skenario dua tenant: staf membuat dua klien, tiap klien mengisi data sendiri, dan tidak ada data yang bocor di dashboard, daftar, maupun URL manual.
• Satu endpoint widget sengaja dibuat gagal: widget lain tetap tampil dan widget itu menampilkan error dengan tombol coba lagi.
• Org yang disuspend tidak bisa login dan pesan jelas. Aktivasi ulang memulihkan akses.
• Preferensi notifikasi dihormati, email keamanan tetap terkirim.
• Antrean staf menampilkan jumlah yang sama dengan data di modul asal.
• Verifikasi 375, 768, 1280 piksel, terang dan gelap, keyboard, tanpa error console, serta anggaran performa 2.8 pada dashboard.
Selesai bila semua kasus lulus dan laporan akhir (2.10) ditulis.
11. PROMPT P6: Hardening, Performa, Deployment, dan Serah Terima (jalankan sendiri, terakhir)
Baca AGENTS.md, docs/ai/GLOBAL_RULES.md, dan docs/contracts/*. Anda boleh mengubah deploy/, scripts/, docs/, konfigurasi build, dan perbaikan di kode mana pun sejauh dicatat di laporan akhir. Jalankan modern-web-guidance untuk audit performa penuh.
Tugas, berurutan:
1.  Rencana uji di docs/qa/p6.md.
2.  Performa. Audit setiap rute utama pada profil mobile terbatas lewat MCP browser (trace LCP, CLS, INP) dan analisis bundle. Terapkan rekomendasi modern-web-guidance (pemecahan chunk per rute, pemuatan font dan gambar, preload seperlunya, kurangi re-render dan dependensi besar). Perbaiki sampai anggaran 2.8 terpenuhi atau dokumentasikan alasannya di DECISIONS.md. Bandingkan sebelum dan sesudah.
3.  Aksesibilitas. Jalankan axe pada semua rute dan lakukan penelusuran keyboard penuh untuk lima alur utama.
4.  Keamanan. Sapuan IDOR: tabel semua endpoint x peran x hasil (200, 401, 403, 404) dijalankan lewat Bruno, termasuk percobaan lintas tenant. Periksa header dan CSP langsung di browser tanpa pelanggaran, flag cookie, rate limit, validasi unggahan, serta kesamaan pesan di login dan reset sandi. Jalankan govulncheck, pnpm audit, dan pindai secret. Perbaiki temuan berat, catat sisanya.
5.  Deployment. Dockerfile API (multi-stage, pengguna non-root), build statis web yang disajikan Caddy (TLS otomatis, kompresi, header keamanan, cache aset ber-hash immutable, SPA fallback), docker-compose.prod.yml (caddy, api, postgres), .env.example, healthcheck, dan migrasi dijalankan sebelum API melayani trafik. Uji seluruh tumpukan produksi secara lokal.
6.  Backup. scripts/backup dengan pg_dump, retensi, dan uji pemulihan nyata ke database kosong (buktikan dengan hitung baris dan satu alur login setelah restore).
7.  Pembersihan. Hapus modul example. Jalankan verify-module-removal untuk backlog, delivery, dan billing. Pindai sisa TODO, console.log, kredensial, dan path lokal.
8.  Dokumentasi. README, docs/runbook.md (deploy, rollback, backup dan restore, rotasi secret, membuat staf, menambah klien, membaca log), dan docs/handover.md (peta kode, konvensi, cara menambah modul dan fitur baru).
9.  Regresi penuh. Skenario dari nol di tumpukan produksi lokal lewat MCP browser: staf membuat dua klien, klien mengirim request, staf memproses sampai selesai, rilis terbit, invoice terbit, bukti bayar diunggah dan dikonfirmasi, dan semua email tercatat. Simpan screenshot dan trace sebagai bukti.
Kasus uji minimum:
• Anggaran performa tercapai di dashboard, daftar request, dan detail invoice, dengan angka tercatat.
• Sapuan IDOR tidak menemukan kebocoran lintas tenant.
• Restore backup berhasil dan data konsisten.
• Tumpukan produksi naik dari nol hanya dengan .env dan satu perintah.
• Seluruh tes repo, qa:api, check:semantic-css, dan check:boundaries hijau di CI.
Selesai bila semua kasus lulus dan laporan akhir (2.10) ditulis.