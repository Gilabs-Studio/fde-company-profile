# Konvensi Frontend (Frontend Conventions)

Dokumen ini mendefinisikan aturan arsitektur modul fitur frontend, alur impor, pemisahan logika bisnis dari komponen UI, pengelolaan status (state management), serta pola fetch API.

---

## 1. Arsitektur Berbasis Fitur (Feature-Based Architecture)
Frontend di `apps/web/src` menggunakan pemisahan modular per domain fungsional:

```text
apps/web/src/
├── app/                 # shell aplikasi, provider, routing, error boundary
├── routes/              # komposisi halaman per rute (satu-satunya penyambung hooks ke UI)
├── features/<feature>/  # modul fitur mandiri
│   ├── types/           # definisi interface & tipe (*.types.ts)
│   ├── schemas/         # validasi skema Zod (*.schema.ts)
│   ├── services/        # pemanggilan API murni (*.service.ts)
│   ├── hooks/           # custom hooks logika bisnis & TanStack Query (use*.ts)
│   ├── stores/          # Zustand store UI state (use*Store.ts)
│   ├── components/      # komponen presentasional murni (UI-only)
│   ├── utils/           # helper utilitas khusus fitur
│   └── index.ts         # satu-satunya pintu masuk publik modul
└── shared/
    ├── ui/              # komponen semantik dasar (Button, Input, Dialog, dll)
    ├── lib/             # apiClient, queryClient, format, cn
    ├── hooks/           # custom hooks umum
    └── styles/          # tokens.css, base.css
```

---

## 2. Arah Impor & Pembatasan Lapisan
* **Arah Impor:** `routes -> features -> shared`.
* **Fitur Mandiri:** Sebuah fitur dilarang mengimpor file dari fitur lain (`features/A` dilarang mengimpor `features/B`).
* **Lapisan Shared:** Folder `shared/` dilarang mengimpor dari `features/`, `routes/`, atau `app/`.
* **Pintu Masuk Terisolasi:** Impor modul fitur dari luar hanya boleh melalui `features/<feature>/index.ts` (dilarang deep import).
* **Komponen Presentasional:** File di `components/` hanya boleh menerima data dan callback via props. Komponen presentasional DILARANG memanggil `services/` atau hooks query langsung.
* Seluruh aturan batas di atas ditegakkan secara otomatis oleh `scripts/check-feature-boundaries.mjs` di CI.

---

## 3. State Management & API Fetching
1. **Server State (TanStack Query):**
   * Semua data eksternal/server dikelola via TanStack Query.
   * Tidak boleh menyimpan salinan data server di store Zustand.
   * Query keys distandarisasi per fitur (`query key factory`).
2. **Client State (Zustand):**
   * Zustand hanya digunakan untuk UI state (status modal terbuka, preferensi filter tabel, sidebar mobile).
3. **apiClient:**
   * Seluruh pemanggilan API wajib melalui `shared/lib/apiClient`.
   * Mengirim kredensial same-origin, header `X-Requested-With: app`, mem-parse envelope, dan memvalidasi tipe dengan Zod jika disediakan skema.
   * Mengotomatisasi redirect login saat terjadi status `401`.
