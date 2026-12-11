# Standar SEO & Content Humanizer — GiLabs (`PT Griya Innovations Labs`)

Dokumen ini adalah panduan wajib bagi developer dan AI coding agent setiap kali membuat atau mengubah halaman publik (landing page, halaman solusi/industri, maupun artikel blog SEO) di `https://gilabs.id`.

Seluruh aturan di bawah ini diselaraskan dengan dokumentasi resmi **Google Search Central** (SEO Starter Guide, Crawling & Indexing, Sitemaps, Robots, JS SEO, Lazy Loading, Valid Page Metadata, Creating Helpful Content, Using Generative AI Content, AI Optimization Guide, dan Gen-AI Controls).

---

## 1. Identitas Kanonik & Entitas Perusahaan

| Parameter | Nilai Baku |
| :--- | :--- |
| **Domain Kanonik Utama** | `https://gilabs.id` (set via `NEXT_PUBLIC_SITE_URL`) |
| **URL Sitemap Resmi** | `https://gilabs.id/sitemap.xml` |
| **Nama Merek** | GiLabs |
| **Badan Hukum** | PT Griya Innovations Labs |
| **Lokasi** | Semarang, Indonesia |
| **Email Kontak / Privasi** | `hello@gilabs.id` / `privacy@gilabs.id` |
| **Bahasa Utama** | `id` (`locale: "id_ID"`, `inLanguage: "id-ID"`) |

> **Aturan Domain Kanonik:** Jangan pernah mencampur `www.gilabs.id` dan `gilabs.id` di `canonical`, `sitemap.ts`, `robots.ts`, atau JSON-LD. Pastikan `www.gilabs.id` melakukan **HTTP 301 Redirect** ke `https://gilabs.id`.

---

## 2. Daftar Linter & Tools di Repositori Ini

Setiap perubahan halaman publik atau artikel blog **WAJIB** lulus seluruh perintah berikut sebelum commit/deploy:

```bash
# 1. Linter SEO Google Search Central (metadata, canonical, OG, JSON-LD, robots, sitemap, img)
pnpm check:seo

# 2. Linter Humanizer & Anti-AI-Slop untuk artikel blog / markdown
pnpm check:humanizer
# atau untuk satu file spesifik (mode ketat):
pnpm check:humanizer apps/web/src/content/blog/artikel-baru.mdx --strict

# 3. Verifikasi desain semantik & batas arsitektur
pnpm check:semantic-css
pnpm check:boundaries

# 4. Uji deteksi linter (self-test)
node scripts/check-seo.mjs --test-violations
node scripts/check-blog-humanizer.mjs --test-violations
```

### Skill Agent yang Tersedia di Lingkungan Ini
- **`modern-web-guidance`**: Wajib dijalankan sebelum mengubah HTML/CSS/JS frontend (LCP, CLS, semantic landmarks, aksesibilitas).
- **`antislop-copywriting`**: Muat bersama dokumen ini dan [docs/human-writing-playbook.md](./human-writing-playbook.md) setiap kali menulis atau menyunting copy landing page, studi kasus, atau artikel blog agar bebas pola AI generik.

---

## 3. Aturan Teknis SEO (Next.js App Router)

### 3.1 Server Component & Metadata (`page.tsx`)
1. **Dilarang `"use client"` di `page.tsx` halaman publik.** Seluruh metadata, canonical, dan `<script type="application/ld+json">` harus ter-render langsung di HTML awal (SSR/SSG) agar Googlebot tidak perlu menunggu eksekusi JavaScript.
2. **`title` unik tanpa duplikasi suffix:** `layout.tsx` sudah memakai `title.template: "%s | GiLabs"`. Jangan tulis `| GiLabs` lagi pada `metadata.title` halaman turunan (panjang ideal `<= 60` karakter).
3. **`description` informatif:** 110–160 karakter, spesifik menjawab pencarian pengguna, tanpa *keyword stuffing*.
4. **`alternates.canonical` wajib diisi** pada setiap halaman indeks publik (contoh: `canonical: "/blog/judul-artikel"`).
5. **`openGraph` & `twitter` wajib di-override** pada setiap halaman publik agar tidak mewarisi judul/URL homepage saat dibagikan.

### 3.2 Crawling, `robots.ts`, `sitemap.ts`, dan `noindex`
1. **Jangan blokir halaman `noindex` di `robots.ts`!** (Sesuai Google `block-indexing` doc). Contoh: `/checkout` memakai `robots: { index: false, follow: true }` — Googlebot harus diizinkan merayapi `/checkout` agar bisa membaca tag `noindex` tersebut.
2. **Daftarkan setiap halaman publik baru di `apps/web/src/app/sitemap.ts`**, termasuk ekstensi `images: [...]` untuk gambar hero/ilustrasi utama halaman tersebut.
3. **Link harus crawlable:** selalu gunakan `<Link href="...">` (`<a href>` native), bukan `<div onClick={router.push}>`.
4. **URL bersih:** huruf kecil, dipisah tanda hubung (`-`), deskriptif, tanpa parameter query untuk halaman konten utama (contoh: `/blog/sistem-pos-resep-hpp-fnb`, bukan `/blog?id=12`).

### 3.3 Gambar, Video, dan Core Web Vitals
1. Setiap `<img>` wajib punya atribut `alt` (deskripsi bermakna untuk gambar konten, `alt=""` untuk gambar dekoratif) serta `width` & `height` untuk mencegah CLS.
2. **Jangan gabungkan `loading="lazy"` dengan `fetchPriority="high"`** pada gambar LCP/hero. Gambar LCP memakai `fetchPriority="high"` + `<link rel="preload" as="image">`, sedangkan gambar di bawah fold memakai `loading="lazy"` native dengan `src` valid.

### 3.4 Structured Data (JSON-LD) Wajib
- **Landing / Solusi / Industri:** `BreadcrumbList` + `Service` (+ `FAQPage` jika ada FAQ).
- **Artikel Blog (`/blog/[slug]`):** `BreadcrumbList` + `BlogPosting` (wajib punya `headline`, `description`, `image`, `datePublished`, `dateModified`, `author`, `publisher` mengarah ke `${SITE_URL}/#organization`, `mainEntityOfPage`).

### 3.5 AI Search & Gen-AI Controls
- Google AI Overviews dan AI Mode memakai fondasi SEO standar (konten orisinal, terstruktur, faktual, dan mudah di-crawl). Tidak perlu trik "AEO/GEO" terpisah.
- Pertahankan `max-snippet: -1`, `max-image-preview: "large"`, `max-video-preview: -1` dan jangan memblokir `Google-Extended` agar konten GiLabs tetap bisa dikutip di fitur AI Google dengan atribusi tautan.

---

## 4. Standar Blog & Content Humanizer (Anti-Penalti AI Google)

Google Search **tidak** memblokir konten yang dibantu AI secara otomatis, tetapi **menghukum berat *scaled content abuse* dan konten generik tanpa nilai tambah** (*Creating Helpful Content* & *Using Generative AI Content*).

Agar setiap artikel blog GiLabs aman di Google Search Console dan kuat di peringkat pencarian:

### 4.1 Prinsip E-E-A-T (Experience, Expertise, Authoritativeness, Trust)
Setiap artikel blog **WAJIB** memuat:
1. **Frontmatter lengkap:** `title`, `description`, `publishedAt`, `updatedAt`, `author` (nama engineer/penulis nyata atau `Tim Engineering GiLabs`, **dilarang** `Admin`/`AI`/`Bot`), `category`, `coverImage`.
2. **Pengalaman nyata (First-Hand Experience):** sertakan minimal 1 contoh kasus teknis, alur arsitektur, angka/estimasi realistis, kesalahan umum di lapangan, atau potongan kode/skema yang benar-benar relevan dengan bisnis klien Indonesia (F&B, Retail, Distribusi, ERP, dsb.).
3. **Kedalaman substantif:** minimal ~450–800 kata yang padat daging (bukan dipanjangkan dengan basa-basi).
4. **Dilarang mengarang fakta:** jangan menulis statistik, nama klien, atau kutipan ahli tanpa sumber nyata yang bisa diverifikasi.

### 4.2 Pola AI-Slop yang Dilarang (Dicek Otomatis oleh `pnpm check:humanizer`)
- **Sisa chatbot:** *"Semoga membantu!"*, *"Jika Anda memiliki pertanyaan lebih lanjut..."*, *"Tentu, berikut adalah..."*
- **Pembuka klise AI:** *"Di era digital saat ini..."*, *"Di tengah pesatnya perkembangan..."*, *"Tidak dapat dipungkiri bahwa..."*, *"Mari kita bahas/selami..."*, *"Tanpa basa-basi lagi..."*
- **Buzzword kosong:** *"game-changer"*, *"mengubah permainan"*, *"membawa bisnis ke level berikutnya"*, *"mengoptimalkan potensi penuh"*, *"holistik dan komprehensif"*, *"delve into"*, *"tapestry"*, *"testament to"*.
- **Klaim bombastis tanpa bukti:** *"Dipercaya ribuan perusahaan"*, *"#1 di Indonesia"*, *"Para ahli mengatakan..."*
- **Em-dash (`—`) / double-hyphen (`--`) berulang:** ganti dengan koma, titik, titik dua, atau tanda kurung.
- **Paralelisme negatif berulang:** *"bukan sekadar X, melainkan Y"*, *"bukan hanya X, tetapi juga Y"*.
- **Emoji dekoratif di heading/bullet:** `🚀`, `💡`, `✅`, `🔥` di awal heading atau daftar.
- **Template bullet mekanis:** 4+ bullet beruntun berpola `- **Label:** Penjelasan...` (ubah sebagian jadi paragraf mengalir).
- **Ritme kalimat datar (monoton):** selingi kalimat pendek (6–10 kata) dan kalimat panjang (18–28 kata) agar *burstiness* natural (`CV >= 0.30`).

---

## 5. Template Cepat Halaman Blog SEO Baru

```tsx
// apps/web/src/app/blog/[slug]/page.tsx
import type { Metadata } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getBlogPost((await params).slug);
  return {
    title: post.title, // TANPA "| GiLabs" (otomatis dari layout.tsx)
    description: post.description, // 110-160 karakter
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: `${post.title} | GiLabs`,
      description: post.description,
      url: `/blog/${post.slug}`,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.author],
      images: [{ url: post.coverImage, alt: post.coverImageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${post.title} | GiLabs`,
      description: post.description,
      images: [post.coverImage],
    },
  };
}

// Wajib render JSON-LD BlogPosting + BreadcrumbList di dalam Server Component!
```

---

## 6. Ekosistem Open-Source yang Sudah Terpasang di Repositori

Selain linter bawaan (`scripts/check-seo.mjs` dan `scripts/check-blog-humanizer.mjs`), paket open-source berikut **sudah terpasang** di repositori ini dan siap langsung dijalankan:

### SEO & Technical Auditing (Terpasang)
- **Unlighthouse (`@unlighthouse/cli`)** — Jalankan `pnpm seo:unlighthouse` (saat `pnpm dev:web` atau server produksi lokal berjalan) untuk merayapi seluruh URL situs/blog lewat sitemap & link internal lalu menampilkan skor Google Lighthouse (SEO, Performance, Accessibility, CWV) tiap halaman.
- **Lighthouse CI (`@lhci/cli` + `lighthouserc.json`)** — Jalankan `pnpm seo:lhci` untuk audit otomatis seluruh rute publik utama dengan batas minimum skor SEO `>= 90`.
- **`schema-dts` (di `apps/web`)** — Paket TypeScript resmi Schema.org. Gunakan `import type { BlogPosting, BreadcrumbList, WithContext } from "schema-dts";` agar seluruh JSON-LD tervalidasi saat `tsc`.

### Prose Linting & Anti-AI Humanizer (Terpasang)
- **`textlint` + `textlint-rule-write-good` + `textlint-rule-no-todo` (`.textlintrc.json`)** — Jalankan `pnpm lint:prose <path-artikel.md>` untuk mendeteksi *weasel words*, kalimat pasif berlebihan, klise, dan sisa `TODO` pada Markdown/MDX.
- **`antislop-copywriting` (Skill terpasang)** — Muat saat menulis/menyunting copy & blog untuk menjaga suara tulisan tetap natural dan bebas pola LLM.

### Referensi Open-Source Opsional Tambahan (Jika Dibutuhkan)
- **Vale (`vale`) + `thhb/vale-ai-tells`** — Linter prosa berbasis YAML untuk editor/CI.
- **`yanstd888/humanizer-lint`** — CLI Python zero-dependency untuk metrik MATTR & ritme kalimat.
- **`qzxcle/signs-of-ai-writing-skill`** — Skill agent berbasis panduan komunitas *Wikipedia: Signs of AI writing*.

---

## 7. Alur Publikasi & Submit ke Google Search Console

1. Tulis artikel / halaman baru dengan pendekatan *people-first* dan detail konkret.
2. Jalankan `pnpm check:humanizer <file>` (untuk blog) dan pastikan skor tinggi & 0 error.
3. Jalankan `pnpm check:seo && pnpm check:semantic-css && pnpm check:boundaries`.
4. Jalankan `pnpm --filter web build` dan pastikan rute muncul sebagai `○` (Static) atau `●` (SSG).
5. Setelah deploy ke `https://gilabs.id`:
   - Cek `https://gilabs.id/sitemap.xml` sudah memuat URL baru.
   - Uji JSON-LD di [Google Rich Results Test](https://search.google.com/test/rich-results).
   - Di **Google Search Console**, gunakan **URL Inspection → Test Live URL → Request Indexing** untuk halaman baru yang diprioritaskan.
