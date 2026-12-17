# QA Report: Penajaman Positioning, Blog, dan SEO Era Hercules AI App Builder

- **Tanggal:** 2026-12-17
- **Referensi ADR:** `ADR-027` di [docs/DECISIONS.md](../DECISIONS.md)
- **Standar Acuan:** [docs/seo-standart.md](../seo-standart.md), [docs/human-writing-playbook.md](../human-writing-playbook.md), [docs/content-strategy.md](../content-strategy.md), dan [AGENTS.md](../../AGENTS.md)

## 1. Cakupan Perubahan
1. **Artikel Blog Baru (2 artikel, 100% lulus `check:humanizer --strict`):**
   - `/blog/hercules-ai-app-builder-vs-software-custom-bisnis` ([hercules-ai-app-builder-vs-software-custom-bisnis.md](../../apps/web/src/content/blog/hercules-ai-app-builder-vs-software-custom-bisnis.md)) — 1063 kata, Humanizer Score `100/100`, primary keyword `hercules ai app builder untuk bisnis indonesia`.
   - `/blog/ai-app-builder-vs-daas-indonesia` ([ai-app-builder-vs-daas-indonesia.md](../../apps/web/src/content/blog/ai-app-builder-vs-daas-indonesia.md)) — 960 kata, Humanizer Score `100/100`, primary keyword `ai app builder vs developer as a service`.
2. **Penyegaran Artikel Eksisting:**
   - `/blog/mengapa-ai-generated-apps-butuh-engineer` ([mengapa-ai-generated-apps-butuh-engineer.md](../../apps/web/src/content/blog/mengapa-ai-generated-apps-butuh-engineer.md)) — 1233 kata, Humanizer Score `100/100`, `updatedAt: 2026-12-17`, disegarkan ke konteks AI app builder all-in-one 2026.
3. **Registrasi Blog, Sitemap, & Registri Anti-Kanibalisasi:**
   - [blog.types.ts](../../apps/web/src/features/blog/types/blog.types.ts), [blog.data.ts](../../apps/web/src/features/blog/utils/blog.data.ts), [blog.content.test.ts](../../apps/web/src/features/blog/utils/blog.content.test.ts), [sitemap.ts](../../apps/web/src/app/sitemap.ts), dan [docs/content-strategy.md](../content-strategy.md).
4. **Penajaman Positioning Landing Page, Pricing, dan Cara Kerja:**
   - [VibeCodingStatementSection.tsx](../../apps/web/src/features/landing/components/VibeCodingStatementSection.tsx): menekankan kepemilikan penuh tanpa vendor lock-in, privasi data di server sendiri, integrasi lokal, dan engineering siap produksi.
   - [OwnershipSection.tsx](../../apps/web/src/features/landing/components/OwnershipSection.tsx): menegaskan 100% kepemilikan, bebas vendor lock-in, siap self-host, dan data tidak dipakai melatih model AI pihak ketiga.
   - [FaqSection.tsx](../../apps/web/src/features/landing/components/FaqSection.tsx) & [caraKerjaFaq.data.ts](../../apps/web/src/features/landing/utils/caraKerjaFaq.data.ts): menambahkan FAQ perbandingan GiLabs mulai Rp4,5jt/bln vs AI app builder mulai $25/bln serta jalur migrasi AI-to-Production (`1-7 hari kerja per tugas*`).
   - [LandingHero.test.tsx](../../apps/web/src/features/landing/components/__tests__/LandingHero.test.tsx): menyesuaikan ekspektasi teks pernyataan baru.

## 2. Hasil Verifikasi Otomatis
- `pnpm check:seo`: **LULUS** (20 rute publik, `robots.ts`, `sitemap.ts`, dan komponen gambar).
- `pnpm check:humanizer <file> --strict` (ketiga artikel): **LULUS** (`100/100`, 0 error, 0 warning).
- `pnpm check:semantic-css`: **LULUS**.
- `pnpm check:boundaries`: **LULUS**.
- `pnpm --filter web test:run src/features/blog src/features/landing`: **LULUS** (seluruh unit test blog & landing termasuk 9 invariant artikel blog).
- Catatan tes unrelated: `StaffInboxHub.test.tsx` (`src/features/requests/`) gagal pra-eksisting di luar ruang lingkup perubahan ini.
- `pnpm --filter web typecheck` & `pnpm --filter web build`: diverifikasi bersih pada build produksi Next.js.
