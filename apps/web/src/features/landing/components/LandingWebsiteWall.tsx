"use client";

import * as React from "react";
import { ProgressiveImage } from "@/shared/ui/progressive-image";
import type { LandingParallaxWallState } from "../types/landing.types";

export interface ShowcaseWebsiteItem {
  id: string;
  imageSrc: string;
  imageAlt: string;
}

const WEBSITE_COLUMNS: ReadonlyArray<ReadonlyArray<ShowcaseWebsiteItem>> = [
  // Kolom 0 — bergerak ke ATAS (tampil di mobile & desktop)
  [
    {
      id: "la-table",
      imageSrc: "/images/showcase/landing/la-table-fine-dining.webp",
      imageAlt: "Desain website restoran fine dining La Table Éternelle",
    },
    {
      id: "buildly",
      imageSrc: "/images/showcase/landing/buildly-property.webp",
      imageAlt: "Landing page kontraktor bangunan dan properti Buildly",
    },
    {
      id: "driveloop",
      imageSrc: "/images/showcase/landing/driveloop-mobility.webp",
      imageAlt: "Website penyewaan mobil dan katalog armada DriveLoop",
    },
    // {
    //   id: "adiguna-catalog",
    //   imageSrc: "/images/showcase/landing/adiguna-catalog-showcase.webp",
    //   imageAlt: "Halaman katalog mesin CNC presisi PT Adiguna Presisi Nusantara",
    // },
    {
      id: "ticketing-countdown",
      imageSrc: "/images/showcase/landing/ticketing-countdown.webp",
      imageAlt: "Landing page penjualan tiket konser dan hitung mundur acara",
    },
  ],
  // Kolom 1 — bergerak ke BAWAH (tampil di mobile & desktop)
  [
    // {
    //   id: "nusantara2",
    //   imageSrc: "/images/showcase/landing/nusantara-fashion.webp",
    //   imageAlt: "Website editorial brand fashion minimalis Nusantara",
    // },
    {
      id: "adiguna-industrial",
      imageSrc: "/images/showcase/landing/adiguna-industrial.webp",
      imageAlt: "Website korporat industri permesinan CNC dan manufaktur presisi",
    },
    {
      id: "nusantara",
      imageSrc: "/images/showcase/landing/nusantara-fashion.webp",
      imageAlt: "Website editorial brand fashion minimalis Nusantara",
    },
    {
      id: "tastybite",
      imageSrc: "/images/showcase/landing/tastybite-culinary.webp",
      imageAlt: "Website pemesanan menu restoran dan studio kuliner TastyBite",
    },
    // {
    //   id: "adiguna-cnc",
    //   imageSrc: "/images/showcase/landing/adiguna-cnc-hero.webp",
    //   imageAlt: "Landing page solusi permesinan industri dan konsultasi teknis",
    // },
  ],
  // Kolom 2 — bergerak ke ATAS (tampil di desktop >= 1024px)
  [
    {
      id: "vistaprops",
      imageSrc: "/images/showcase/landing/vistaprops-real-estate.webp",
      imageAlt: "Website pemasaran kawasan komersial dan gedung perkantoran VistaProps",
    },
    {
      id: "gke-supply",
      imageSrc: "/images/showcase/landing/gke-supply-chain.webp",
      imageAlt: "Website distribusi komponen industri dan rantai pasok B2B",
    },
    {
      id: "aegis-financial",
      imageSrc: "/images/showcase/landing/aegis-financial.webp",
      imageAlt: "Portal korporat jaringan agensi finansial dan proteksi asuransi",
    },
    {
      id: "sipepeg2",
      imageSrc: "/images/showcase/landing/sipepeg-public-portal.webp",
      imageAlt: "Portal digital akses permohonan dan pelacakan berkas layanan terpadu",
    },
    // {
    //   id: "ticketing-festival",
    //   imageSrc: "/images/showcase/landing/ticketing-festival.webp",
    //   imageAlt: "Website presale tiket acara dan konferensi eksklusif",
    // },
  ],
  // Kolom 3 — bergerak ke BAWAH (tampil di desktop >= 1024px)
  [
    {
      id: "polines",
      imageSrc: "/images/showcase/landing/polines-academic.webp",
      imageAlt: "Portal akademik dan penerimaan mahasiswa pendidikan tinggi vokasi",
    },
    // {
    //   id: "adhara-works",
    //   imageSrc: "/images/showcase/landing/adhara-selected-works.webp",
    //   imageAlt: "Halaman galeri karya pilihan dengan tipografi editorial berani",
    // },
    {
      id: "maritime",
      imageSrc: "/images/showcase/landing/maritime-ship-agency.webp",
      imageAlt: "Website perusahaan keagenan kapal pelabuhan dan logistik maritim",
    },
    {
      id: "sipepeg",
      imageSrc: "/images/showcase/landing/sipepeg-public-portal.webp",
      imageAlt: "Portal digital akses permohonan dan pelacakan berkas layanan terpadu",
    },
    {
      id: "adhara-portfolio",
      imageSrc: "/images/showcase/landing/adhara-creative-portfolio.webp",
      imageAlt: "Website portofolio profesional kreator dan pemasaran digital",
    },
  ],
];

export interface LandingWebsiteWallProps {
  parallaxWall?: LandingParallaxWallState;
}

export function LandingWebsiteWall({ parallaxWall }: LandingWebsiteWallProps) {
  return (
    <div className="w-full flex flex-col gap-8 sm:gap-12 relative z-10 min-h-svh">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12 items-center mb-8 sm:mb-10  justify-center max-w-6xl mx-auto px-6 sm:px-10 lg:px-12">
        <div className="lg:col-span-5">
          <h2 className="landing-title-grid2 text-3xl sm:text-4xl lg:text-5xl text-foreground">
            AI boleh bantu
            <br />
            Selera tetap utama
          </h2>
        </div>

        <div className="lg:col-span-6 lg:col-start-7 space-y-2.5">
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            Setiap website dirancang dengan perhatian pada visual, detail, dan pengalaman pengguna. Dari layout hingga micro-interactions, semuanya punya alasan untuk ada
          </p>
        </div>
      </div>

      <div
        ref={parallaxWall?.wallRef}
        className="landing-wall-viewport"
        role="region"
        aria-label="Galeri hasil desain website dan landing page"
      >
        <div className="landing-wall-clip-shell">
          <div className="landing-wall-stage">
            <div className="landing-wall-track">
              {WEBSITE_COLUMNS.map((items, colIndex) => (
                <div
                  key={`wall-col-${colIndex}`}
                  data-col={colIndex}
                  className="landing-wall-col"
                >
                  {items.map((item) => (
                    <div key={item.id} className="landing-wall-card">
                      <ProgressiveImage
                        src={item.imageSrc}
                        alt={item.imageAlt}
                        width={960}
                        height={540}
                        loading="lazy"
                        decoding="async"
                        wrapperClassName="h-full w-full"
                        placeholderClassName="object-cover object-top"
                        className="landing-wall-card-img"
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
