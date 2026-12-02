"use client";

import * as React from "react";
import type { LandingIndustriesState } from "../types/landing.types";

export interface IndustryShowcaseItem {
  id: string;
  name: string;
  caption: string;
  imageSrc: string;
  imageAlt: string;
}

export const INDUSTRY_SHOWCASE_ITEMS: ReadonlyArray<IndustryShowcaseItem> = [
  {
    id: "fnb",
    name: "F&B",
    caption: "POS kasir, stok bahan baku, dan laporan multi-outlet dalam satu sistem.",
    imageSrc: "/images/showcase/industries/fnb.webp",
    imageAlt: "Suasana kedai kopi dan operasional bisnis kuliner F&B",
  },
  {
    id: "retail",
    name: "Retail",
    caption: "Penjualan, inventori, dan margin setiap toko selalu terpantau real-time.",
    imageSrc: "/images/showcase/industries/retail.webp",
    imageAlt: "Interior toko retail modern dengan rak produk tertata rapi",
  },
  {
    id: "distribusi-logistik",
    name: "Distribusi & Logistik",
    caption: "Rute pengiriman, gudang, dan order grosir terhubung tanpa selisih data.",
    imageSrc: "/images/showcase/industries/distribusi-logistik.webp",
    imageAlt: "Kontainer pengiriman dan operasional logistik distribusi",
  },
  {
    id: "jasa-profesional",
    name: "Jasa Profesional",
    caption: "Pipeline klien, progres proyek, dan penagihan lebih rapi dan terukur.",
    imageSrc: "/images/showcase/industries/jasa-profesional.webp",
    imageAlt: "Ruang kerja modern untuk tim konsultan dan jasa profesional",
  },
  {
    id: "manufaktur",
    name: "Manufaktur",
    caption: "Lini produksi, kontrol kualitas, dan pemeliharaan mesin dalam satu model.",
    imageSrc: "/images/showcase/industries/manufaktur.webp",
    imageAlt: "Lini otomasi pabrik dan sistem produksi manufaktur",
  },
  {
    id: "pendidikan-kesehatan",
    name: "Pendidikan & Kesehatan",
    caption: "Administrasi layanan, jadwal, dan rekam data dengan akses yang aman.",
    imageSrc: "/images/showcase/industries/pendidikan-kesehatan.webp",
    imageAlt: "Lingkungan institusi pendidikan dan layanan publik",
  },
  {
    id: "properti-konstruksi",
    name: "Properti & Konstruksi",
    caption: "Proyek lapangan, unit, dan laporan biaya terpantau dari satu dasbor.",
    imageSrc: "/images/showcase/industries/properti-konstruksi.webp",
    imageAlt: "Fasad gedung komersial dan pengembangan properti modern",
  },
];

export interface IndustriesShowcaseSectionProps {
  industriesState?: LandingIndustriesState;
}

/**
 * Editorial "Industri" section matching refrence3.html on the seamless white surface.
 * Hovering, focusing, or clicking any industry name crossfades the preview card and caption.
 */
export function IndustriesShowcaseSection({ industriesState }: IndustriesShowcaseSectionProps) {
  const [fallbackActive, setFallbackActive] = React.useState(0);
  const [fallbackPrevious, setFallbackPrevious] = React.useState<number | null>(null);

  const activeIndex = industriesState?.activeIndex ?? fallbackActive;
  const previousIndex = industriesState ? industriesState.previousIndex : fallbackPrevious;
  const selectIndustry = (nextIndex: number) => {
    if (industriesState) {
      industriesState.selectIndustry(nextIndex);
      return;
    }
    if (nextIndex === fallbackActive) return;
    setFallbackPrevious(fallbackActive);
    setFallbackActive(nextIndex);
  };
  const activeItem = INDUSTRY_SHOWCASE_ITEMS[activeIndex] ?? INDUSTRY_SHOWCASE_ITEMS[0];

  return (
    <div className="industry-showcase-wrap w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Left Column: Editorial Heading + Interactive Industry List */}
        <div className="lg:col-span-7 industry-showcase-left">
          <h2 id="industri-heading" className="industry-showcase-heading">
            Kita bekerja dengan berbagai macam industri
          </h2>

          <div
            className="industry-showcase-names"
            role="group"
            aria-label="Daftar industri yang kami tangani"
          >
            {INDUSTRY_SHOWCASE_ITEMS.map((item, idx) => {
              const isActive = idx === activeIndex;
              const isLast = idx === INDUSTRY_SHOWCASE_ITEMS.length - 1;

              return (
                <button
                  key={item.id}
                  type="button"
                  data-active={isActive ? "true" : "false"}
                  aria-pressed={isActive}
                  onMouseEnter={() => selectIndustry(idx)}
                  onFocus={() => selectIndustry(idx)}
                  onClick={() => selectIndustry(idx)}
                  className="industry-showcase-name"
                >
                  <span className="industry-showcase-word">{item.name}</span>
                  <span className="industry-showcase-a" aria-hidden="true">
                    {!isLast && <i className="industry-showcase-slash">|</i>}
                    <span className="industry-showcase-arrow">→</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Crossfading Editorial Image Card + Bottom Caption */}
        <div className="lg:col-span-5">
          <div
            className="industry-showcase-card"
            aria-live="polite"
            aria-label={activeItem.name}
          >
            <div className="industry-showcase-pics">
              {INDUSTRY_SHOWCASE_ITEMS.map((item, idx) => {
                const state =
                  idx === activeIndex
                    ? "active"
                    : idx === previousIndex
                      ? "under"
                      : "idle";

                return (
                  <img
                    key={item.id}
                    src={item.imageSrc}
                    alt={idx === activeIndex ? item.imageAlt : ""}
                    width={800}
                    height={1000}
                    loading="eager"
                    decoding="async"
                    data-state={state}
                    aria-hidden={idx !== activeIndex}
                    className="industry-showcase-img"
                  />
                );
              })}
              <div className="industry-showcase-scrim" aria-hidden="true" />
            </div>

            <div className="industry-showcase-captions">
              {INDUSTRY_SHOWCASE_ITEMS.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <p
                    key={item.id}
                    data-active={isActive ? "true" : "false"}
                    aria-hidden={!isActive}
                    className="industry-showcase-caption"
                  >
                    {item.caption}
                  </p>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
