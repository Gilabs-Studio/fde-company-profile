# Sistem Desain Semantik (Design System)

Dokumen ini mendefinisikan sistem token desain dua lapis, aturan kelas semantik, Tailwind CSS v4, varian komponen, dan implementasi mode gelap.

---

## 1. Arsitektur Dua Lapis Token CSS
Seluruh gaya warna dan metrik didefinisikan di `apps/web/src/shared/styles/tokens.css` dengan Tailwind v4 `@theme`:

1. **Lapis 1 — Token Primitif:**
   * Palet mentah (`--primitive-slate-*`, `--primitive-blue-*`, `--primitive-emerald-*`, `--primitive-amber-*`, `--primitive-rose-*`).
   * Hanya boleh digunakan di dalam file `tokens.css`.
2. **Lapis 2 — Token Semantik:**
   * Token fungsional yang dipetakan dari token primitif:
     * Latar belakang: `surface`, `surface-raised`
     * Batas: `border`, `border-subtle`
     * Teks: `text`, `text-muted`
     * Aksi & Status: `primary`, `primary-hover`, `primary-foreground`, `secondary`, `success`, `warning`, `danger`, `info`, `focus-ring`
     * Metrik: `radius-sm`, `radius-md`, `radius-lg`

---

## 2. Aturan Larangan Keras (Enforced by CI)
Di dalam kode komponen dan rute:
* **DILARANG:** Kode warna hex (`#1e293b`), format rgb/hsl langsung.
* **DILARANG:** Kelas palet mentah bawaan Tailwind (seperti `bg-blue-500`, `text-red-600`, `border-gray-200`).
* **DILARANG:** Nilai arbitrary untuk warna atau ukuran dimensi (seperti `w-[137px]`, `bg-[#f0f]`).
* **DILARANG:** Atribut inline style (`style={{ ... }}` atau `style="..."`).
* Pelanggaran dideteksi dan digagalkan oleh `scripts/check-semantic-css.mjs`.

---

## 3. Implementasi Mode Gelap
* Mode gelap diatur di level token semantik (`prefers-color-scheme: dark` dan selector `[data-theme="dark"]`).
* Nilai token semantik berubah secara otomatis ketika tema berganti, tanpa perlu menambahkan kelas `dark:` di setiap elemen HTML/JSX.
* Meta tag `<meta name="color-scheme" content="light dark">` disertakan pada `<head>` dokumen untuk mencegah Flash of Un-themed Content (FOUC).

---

## 4. Varian Komponen
* Semua komponen dasar (`shared/ui/`) dibangun menggunakan helper `cn` (`clsx` + `tailwind-merge`) dan `class-variance-authority` (`cva`).
* Komponen fitur menyusun komponen yang ada di `shared/ui/` dan dilarang membuat elemen form/tombol kustom yang tidak terstandarisasi.
