# QA Report: Hero Mosaic Simple Stretching Reveal

## 1. Ringkasan Perubahan
Merevert seluruh efek berlebihan (SVG `<feDisplacementMap>`, lapisan `.showcase-concave-silk`, bayangan meniscus, dan distorsi berlebih) kembali ke baseline bersih sebelumnya, lalu menambahkan efek **stretching sederhana** yang sinkron antara bukaan mozaik dan section putih berikutnya:
- **`triangleReveal.utils.ts`**: Menambahkan `computeRevealStretch(revealProgress)` (`0 -> 1 -> 0`) dan peregangan halus (`scaleX: 1 + 0.035*s`, `scaleY: 1 + 0.075*s`) yang sinkron antara `computeTriangleClipPath` dan `drawTriangleRingOverlay`, serta memudarkan seluruh kotak mozaik hingga bersih pada `revealProgress >= 0.96` sehingga tidak ada kotak tersisa setelah animasi selesai.
- **`useLandingHeroSequence.ts` & `base.css`**: Meneruskan `--reveal-stretch` ke `.showcase-sticky-box` dan menerapkannya lewat `transform: scale3d(...)` pada `.vibe-statement-stage` (dinonaktifkan otomatis pada `@media (prefers-reduced-motion: reduce)`).

## 2. Verifikasi
- `pnpm check:semantic-css`: **PASS**
- `pnpm check:boundaries`: **PASS**
- `pnpm --filter web typecheck`: **PASS**
- `pnpm --filter web exec vitest run src/features/landing/`: **PASS** (7 berkas tes, 31/31 tes lulus)
- `pnpm --filter web build`: **PASS** (41/41 rute)
- **Browser QA (Chrome DevTools MCP, `1280x800`)**:
  - Mid-reveal (`0.48`): tampilan mozaik bersih seperti semula tanpa kilatan putih/bayangan berlebih, `--reveal-stretch="1.0000"`, `transform: matrix(1.035, 0, 0, 1.075, 0, 0)`, `overflowX: false`.
  - Completed (`1.00`): `--reveal-stretch="0.0000"`, `clipPath: "none"`, `transform: matrix(1, 0, 0, 1, 0, 0)`, bersih tanpa kotak sisa.
