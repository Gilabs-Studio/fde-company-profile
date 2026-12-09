# Rencana & Laporan QA: Halaman `/linktree` (`gilabs.id/linktree`)

## 1. Tujuan
Menambahkan halaman publik `/linktree` bergaya Linktree (seperti referensi gambar) dengan estetika visual halaman `/mahasiswa` (`mahasiswa-ambient-bg`, `threads-container-raised`, `mahasiswa-text-highlight`, `mahasiswa-pill-shadow`, dan token semantik Tailwind v4).

## 2. Daftar Tautan & Konten Wajib
- WhatsApp: `+62 813-6795-4062` (`https://wa.me/6281367954062`)
- GrowGi: `https://growgi.gilabs.id/id` — POS, HRIS & Pembukuan (Rp98rb)
- SalesView: `https://salesview.id/en` — ERP
- GiLabs: `https://gilabs.id` (`/`) — FDE, DaaS & Custom Software
- Instagram: `https://www.instagram.com/gilabs.id/`
- TikTok: `https://www.tiktok.com/@gilabs.id`
- LinkedIn: `https://www.linkedin.com/company/113306920/`

## 3. Checklist Modern Web Guidance (`card`, `accessibility`)
- Single-destination cards membungkus `<article>` di dalam satu `<a>` / `<Link>` tanpa nested interactive element.
- Daftar tautan dibungkus `<ul>` / `<li>`.
- Satu `<h1>` per halaman, hierarki heading berurutan (`h1` -> `h2`).
- Target sentuh minimal `44px` (`min-h-11 min-w-11`), `:focus-visible` jelas, dan `aria-live="polite"` untuk status salin tautan.
- Mendukung mode terang & gelap via token semantik (tanpa kelas `dark:` atau warna hardcoded).

## 4. Hasil Verifikasi
- `pnpm --filter web test:run src/features/landing/components/__tests__/LinktreeView.test.tsx`: **Lulus (2/2 tests)**
- `pnpm --filter web typecheck`: **Lulus**
- `pnpm check:semantic-css`: **Lulus**
- `pnpm check:boundaries`: **Lulus**
- `pnpm --filter web build`: **Lulus** (`○ /linktree` prerendered static)
