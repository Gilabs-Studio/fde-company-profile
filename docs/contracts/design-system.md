# Sistem Desain Semantik (Design System)

Dokumen ini mendefinisikan sistem token desain dua lapis, aturan kelas semantik, Tailwind CSS v4, varian komponen, tipografi, spacing, z-index, bayangan, dan implementasi mode gelap untuk GiLabs Portal (`app.gilabs.id`).

---

## 1. Arsitektur Dua Lapis Token CSS
Seluruh gaya warna, metrik, tipografi, dan animasi didefinisikan di `apps/web/src/shared/styles/tokens.css` dengan integrasi Tailwind v4 `@theme`:

### 1.1 Lapis 1 — Token Primitif
Token primitif adalah fondasi mentah yang **hanya boleh digunakan di dalam file `tokens.css`**:
* **Palet Warna Primitif (Skala 50–950):**
  * Slate (`--primitive-slate-50` s/d `--primitive-slate-950`) — Netral dingin
  * Blue (`--primitive-blue-50` s/d `--primitive-blue-950`) — Brand utama GiLabs
  * Emerald (`--primitive-emerald-50` s/d `--primitive-emerald-950`) — Status sukses
  * Amber (`--primitive-amber-50` s/d `--primitive-amber-950`) — Status peringatan
  * Rose (`--primitive-rose-50` s/d `--primitive-rose-950`) — Status bahaya / destruktif
  * Cyan (`--primitive-cyan-50` s/d `--primitive-cyan-950`) — Status informasi
  * Purple (`--primitive-purple-50` s/d `--primitive-purple-950`) — Aksen sekunder
* **Warna Murni:** `--primitive-white`, `--primitive-black`, `--primitive-transparent`.
* **Tipografi:** System Font Stack (`--font-family-sans`, `--font-family-mono`) tanpa overhead download eksternal, memastikan 0 byte payload font dan rendering instan tanpa CLS.
* **Spacing Primitif:** `--spacing-0` (0px) hingga `--spacing-16` (64px).
* **Radius Primitif:** `--radius-none` (0px), `--radius-sm` (4px), `--radius-md` (6px), `--radius-lg` (8px), `--radius-full` (9999px).
* **Bayangan Primitif:** `--shadow-sm`, `--shadow-md`, `--shadow-lg`.
* **Z-Index Primitif:** `--z-dropdown` (1000), `--z-sticky` (1020), `--z-drawer` (1040), `--z-modal` (1050), `--z-popover` (1060), `--z-tooltip` (1070), `--z-toast` (1080).
* **Durasi Animasi:** `--duration-fast` (150ms), `--duration-normal` (200ms), `--duration-slow` (300ms).

### 1.2 Lapis 2 — Token Semantik
Token semantik memetakan fungsi UI ke token primitif dan beradaptasi secara otomatis antara mode terang dan gelap:
* **Permukaan & Latar Belakang:**
  * `surface`: Latar belakang utama dokumen (`bg-surface`).
  * `surface-raised`: Permukaan card, panel, dan kontainer terangkat (`bg-surface-raised`).
  * `surface-overlay`: Latar modal dialog, dropdown menu, dan drawer (`bg-surface-overlay`).
  * `surface-sunken`: Latar input field dan well (`bg-surface-sunken`).
* **Batas (Border):**
  * `border`: Garis batas standar (`border-border`).
  * `border-subtle`: Garis pemisah / divider halus (`border-border-subtle`).
  * `border-strong`: Garis batas interaktif / hover (`border-border-strong`).
* **Teks & Tipografi:**
  * `text`: Teks utama dengan kontras tinggi (`text-text`).
  * `text-muted`: Teks sekunder, bantuan, dan label redup (`text-text-muted`).
  * `text-subtle`: Teks placeholder dan status non-aktif (`text-text-subtle`).
  * `text-inverse`: Teks kontras pada latar belakang berlawanan (`text-text-inverse`).
* **Brand & Aksi Interaktif:**
  * `primary`, `primary-hover`, `primary-active`, `primary-foreground`
  * `secondary`, `secondary-hover`, `secondary-active`, `secondary-foreground`
* **Status Fungsional:**
  * Sukses: `success`, `success-hover`, `success-foreground`, `success-subtle`
  * Peringatan: `warning`, `warning-hover`, `warning-foreground`, `warning-subtle`
  * Bahaya: `danger`, `danger-hover`, `danger-active`, `danger-foreground`, `danger-subtle`
  * Info: `info`, `info-hover`, `info-foreground`, `info-subtle`
  * Cincin Fokus: `focus-ring` (digunakan pada `:focus-visible`)

---

## 2. Aturan Larangan Keras (Enforced by CI)
Di dalam seluruh kode komponen (`apps/web/src/shared/ui/`), rute, dan fitur:
1. **DILARANG:** Kode warna hex (`#1e293b`), format rgb/hsl langsung.
2. **DILARANG:** Kelas palet mentah Tailwind bawaan (seperti `bg-blue-500`, `text-red-600`, `border-gray-200`).
3. **DILARANG:** Nilai arbitrary untuk warna atau ukuran dimensi (seperti `w-[137px]`, `bg-[#f0f]`), kecuali pengecualian target sentuh minimal 44px (`min-h-[44px]`, `min-w-[44px]`) dan micro-interaction scale (`active:scale-[0.98]`).
4. **DILARANG:** Atribut inline style (`style={{ ... }}` atau `style="..."`).
5. **DILARANG:** Menulis CSS di luar `tokens.css`, `base.css`, dan kelas utilitas semantik.
6. Pelanggaran dideteksi dan digagalkan secara otomatis oleh `scripts/check-semantic-css.mjs`.

---

## 3. Implementasi Mode Gelap
* Mode gelap diatur di level token semantik melalui media query `(prefers-color-scheme: dark)` dan selector atribut `[data-theme="dark"]`.
* Nilai variabel semantik berubah secara otomatis ketika tema berganti, **tanpa perlu menambahkan kelas `dark:` di setiap elemen JSX**.
* Elemen form dan layout tetap memiliki kontras tinggi yang memenuhi WCAG AA.
* Pengguna dapat memilih tema (Terang, Gelap, atau Mengikuti Sistem) melalui ThemeToggle pada shell aplikasi.

---

## 4. Varian Komponen
* Semua komponen dasar (`shared/ui/`) dibangun menggunakan helper `cn` (`clsx` + `tailwind-merge`) dan `class-variance-authority` (`cva`).
* Elemen interaktif wajib memiliki:
  * Kursor pointer: `cursor-pointer`.
  * Target sentuh minimum 44px pada layar sentuh: `min-h-[44px]` (atau ukuran ringkas untuk tombol sekunder dengan padding memadai).
  * Efek penekanan mikro (active feedback): `active:scale-[0.98]`.
  * Transisi halus: `transition-all duration-200`.
* Komponen fitur wajib menyusun komponen yang ada di `shared/ui/` dan dilarang membuat elemen form/tombol kustom sendiri.
