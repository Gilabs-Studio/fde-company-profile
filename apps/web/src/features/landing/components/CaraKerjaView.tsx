"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { ProgressiveImage } from "@/shared/ui/progressive-image";
import { TiltedCard } from "@/shared/ui/tilted-card";
import type { CaraKerjaSimulationState } from "../types/landing.types";
import { CARA_KERJA_FAQS } from "../utils/caraKerjaFaq.data";
import { CaraKerjaStage } from "./CaraKerjaStage";
import { EditorialFaqSection } from "./EditorialFaqSection";
import { LandingBrandLogo } from "./LandingBrandLogo";
import { LANDING_NAV_LINKS, LandingHeader } from "./LandingHeader";
import { WORK_SHOWCASE_ITEMS } from "./WorkShowcaseSection";

export interface CaraKerjaViewProps {
  simulation: CaraKerjaSimulationState;
  isAuthenticated: boolean;
  user?: { name: string; email: string } | null;
  onLogout?: () => Promise<void> | void;
}

const EDITORIAL_STEPS: ReadonlyArray<{
  id: string;
  title: string;
  description: string;
  proof: string;
}> = [
  {
    id: "form",
    title: "Isi Formulir",
    description:
      "Tulis alur kerja aplikasi yang Anda butuhkan, susun daftar fitur awal, dan pilih gaya tampilan beserta warnanya di portal.",
    proof: "Tersedia jalur konsultasi tertulis bila cakupan belum pasti.",
  },
  {
    id: "queue",
    title: "Atur Prioritas",
    description:
      "Forward Deployed Engineer meninjau kebutuhan Anda dan memberi perkiraan hari kerja, sementara Anda bebas menggeser urutan antrean.",
    proof: "Pengerjaan berjalan 1, 2, hingga 4 slot aktif paralel sesuai paket.",
  },
  {
    id: "workspace",
    title: "Pantau Progres",
    description:
      "Ikuti penyelesaian setiap modul lewat daftar fitur maupun jadwal Gantt, lengkap dengan bukti uji dan diskusi langsung bersama tim engineer.",
    proof: "Penyesuaian ruang lingkup dikelola terbuka lewat Change Request.",
  },
  {
    id: "delivery",
    title: "Terima Kode",
    description:
      "Unduh seluruh arsip source code dari menu Asset, lalu jalankan aplikasi langsung di VPS atau akun cloud perusahaan Anda melalui menu Aplikasi.",
    proof: "Seluruh kode sumber, repositori Git, dan database milik Anda.",
  },
];

interface ClosingPillar {
  index: string;
  title: string;
  body: string;
  ctaLabel: string;
  href: string;
}

/**
 * Clean 3-section editorial `/cara-kerja` page matching the visual restraint of the reference layout
 * with GiLabs design tokens and plain-language Indonesian copy.
 */
export function CaraKerjaView({
  simulation,
  isAuthenticated,
  user,
  onLogout,
}: CaraKerjaViewProps) {
  const primaryHref = isAuthenticated ? "/dashboard" : "/signup";
  const primaryLabel = isAuthenticated ? "Buka Dashboard" : "Mulai berlangganan";

  const closingPillars: ReadonlyArray<ClosingPillar> = [
    {
      index: "01",
      title: "Tanpa spek rumit",
      body: "Cukup ceritakan kendala operasional Anda. Engineer kami memetakan daftar fitur dan perkiraan hari kerja tertulis sebelum mulai membangun.",
      ctaLabel: "Lihat studi industri",
      href: "/industry",
    },
    {
      index: "02",
      title: "100% milik Anda",
      body: "Seluruh source code, skema database, dan repositori Git diserahkan penuh untuk berjalan di VPS atau cloud perusahaan Anda sendiri.",
      ctaLabel: "Lihat paket & kapasitas",
      href: "/pricing",
    },
    {
      index: "03",
      title: "Biaya tetap bulanan",
      body: "Pilih 1, 2, atau 4 slot pengerjaan paralel tanpa biaya tak terduga per fitur, dan ubah urutan prioritas kapan saja lewat portal.",
      ctaLabel: primaryLabel,
      href: primaryHref,
    },
  ];

  return (
    <div className="landing-root relative min-h-svh bg-background text-foreground flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-primary-foreground focus:text-xs focus:font-medium"
      >
        Langsung ke konten utama
      </a>

      {/* Stuck backdrop for the dark hero; covered naturally by the light sheet below */}
      <div className="ck-hero-stuck-bg fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
        <ProgressiveImage
          src="/images/black_silk_curtain_bg.webp"
          alt=""
          width={1376}
          height={768}
          fetchPriority="high"
          decoding="sync"
          wrapperClassName="h-full w-full"
          className="h-full w-full object-cover object-center opacity-40"
        />
        <div className="absolute inset-0 bg-linear-to-b from-background/35 via-background/70 to-background/92" />
      </div>

      {/* Adaptive Minimal Top Header */}
      <LandingHeader
        headerSurface={simulation.headerSurface}
        positionMode="fixed"
        activePath="/cara-kerja"
        isAuthenticated={isAuthenticated}
        user={user}
        onLogout={onLogout}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col">
        {/* SECTION 1: Image 1 Opening Hero (Left 3-card preview stack, Right headline + scroll cue) */}
        <section
          aria-labelledby="cara-kerja-hero-heading"
          className="ck-hero"
        >
          <div className="relative z-10 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
              {/* Left: stacked tilted cards (ERP center, CRM top, Automasi bottom) */}
              <div className="lg:col-span-6 order-2 lg:order-1 flex justify-center lg:justify-start">
                <div
                  ref={simulation.heroStackRef}
                  className="ck-hero-showcase"
                  aria-label="Contoh hasil pekerjaan GiLabs"
                  onPointerEnter={() => simulation.setHeroHovered(true)}
                  onPointerLeave={() => simulation.setHeroHovered(false)}
                >
                  {WORK_SHOWCASE_ITEMS.map((item, idx) => {
                    const slot = simulation.getHeroSlot(idx);
                    const isCenter = slot === "center";
                    return (
                      <div
                        key={item.id}
                        data-slot={slot}
                        className="ck-hero-stack-item"
                                      >
                        <TiltedCard
                          containerWidth="100%"
                          containerHeight="100%"
                          imageWidth="100%"
                          imageHeight="100%"
                          rotateAmplitude={isCenter ? 10 : 0}
                          scaleOnHover={isCenter ? 1.025 : 1.03}
                          glare={isCenter ? 0.42 : 0}
                          shadow={isCenter ? 0.36 : 0.16}
                          parallax={isCenter ? 1 : 0}
                          floating={isCenter && !simulation.reducedMotion}
                          showTooltip={false}
                          intro={false}
                          radius="0.875rem"
                          captionText={isCenter ? undefined : `Tampilkan ${item.title}`}
                          altText={item.imageAlt}
                          onClick={isCenter ? undefined : () => simulation.selectHeroCard(idx)}
                          displayOverlayContent={false}
                        >
                          <div className="work-orbit-card-surface">
                            <ProgressiveImage
                              src={item.imageSrc}
                              alt={item.imageAlt}
                              width={item.imageWidth}
                              height={item.imageHeight}
                              loading={idx === 0 ? "eager" : "lazy"}
                              decoding="async"
                              wrapperClassName="h-full w-full"
                              className="h-full w-full object-contain"
                            />
                            <video
                              ref={simulation.setHeroVideoRef(idx)}
                              data-src={item.videoSrc}
                              data-playing="false"
                              className="work-orbit-video"
                              width={1280}
                              height={720}
                              muted
                              loop
                              playsInline
                              preload="none"
                              disablePictureInPicture
                              aria-hidden="true"
                              tabIndex={-1}
                            />
                          </div>
                        </TiltedCard>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: label and headline */}
              <div className="lg:col-span-6 order-1 lg:order-2 space-y-6">

                <h1
                  id="cara-kerja-hero-heading"
                  className="landing-title-hero text-4xl sm:text-5xl lg:text-6xl text-foreground max-w-2xl"
                >
                  Kirim kebutuhan bisnis Anda. Kami bangun sampai siap pakai.
                </h1>
              </div>
            </div>
          </div>

          {/* Bottom-center scroll cue (moves slower than the page on scroll) */}
          <div ref={simulation.heroCueWrapRef} className="ck-hero-cue-wrap">
            <button
              type="button"
              onClick={simulation.scrollToTheater}
              aria-label="Gulir ke simulasi cara kerja"
              className="ck-hero-down cursor-pointer"
            >
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* SECTION 2 & 3: Seamless Light Editorial Sheet (.landing-surface-white) */}
        <section
          id="simulasi-portal"
          ref={simulation.lightSectionRef}
          data-light-section="true"
          aria-labelledby="simulasi-portal-heading"
          className="landing-surface-white faq-curtain-upper relative z-20 w-full"
        >
          {/* Image 2 Sticky Walkthrough Split (Left Pure-White Dashboard Animation, Right Clean Accordion) */}
          <div
            ref={simulation.walkthroughTrackRef}
            data-reduced-motion={simulation.reducedMotion ? "true" : "false"}
            className="ck-walkthrough-track w-full"
          >
            <div className="ck-walkthrough-stage w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12 items-end mb-8 sm:mb-10">
                <div className="lg:col-span-5">
                  <h2
                    id="simulasi-portal-heading"
                    className="landing-title-grid2 text-3xl sm:text-4xl text-foreground"
                  >
                    Dari permintaan pertama hingga aplikasi berjalan di server Anda.
                  </h2>
                </div>
                <div className="lg:col-span-6 lg:col-start-7">
                  <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                    Tidak perlu rapat panjang untuk memulai. Tulis kebutuhan aplikasi Anda di portal, pantau progres tiap fitur secara terbuka, lalu terima seluruh kodenya.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                <div className="lg:col-span-7">
                  <CaraKerjaStage simulation={simulation} />
                </div>

                <div className="lg:col-span-5">
                  <ol className="ck-editorial-list" aria-label="Tahapan pengerjaan di portal GiLabs">
                    {EDITORIAL_STEPS.map((step, idx) => {
                      const isActive = idx === simulation.activeStepIndex;
                      return (
                        <li
                          key={step.id}
                          data-active={isActive ? "true" : "false"}
                          className="ck-editorial-item"
                        >
                          <button
                            type="button"
                            aria-expanded={isActive}
                            onClick={() => simulation.selectStep(idx, true)}
                            className="ck-editorial-trigger cursor-pointer"
                          >
                            {step.title}
                          </button>

                          <div className="ck-editorial-detail" aria-hidden={!isActive}>
                            <div className="ck-editorial-detail-inner">
                              <div className="ck-editorial-detail-body space-y-2">
                                <p className="text-sm text-muted-foreground leading-relaxed">
                                  {step.description}
                                </p>
                                <p className="text-xs text-foreground font-medium">
                                  {step.proof}
                                </p>
                              </div>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 3: Borderless Editorial Close (Web Copywriting Laws + Micro-Animations) */}
          <div
            aria-labelledby="kepastian-kerja-heading"
            className="w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 pt-12 pb-24 sm:pt-16 sm:pb-32"
          >
            <motion.div
              initial={simulation.reducedMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12 items-end"
            >
              <div className="lg:col-span-6">
                <h2
                  id="kepastian-kerja-heading"
                  className="landing-title-grid2 text-3xl sm:text-4xl lg:text-5xl text-foreground"
                >
                  Bangun sistem sendiri tanpa risiko terkunci di vendor.
                </h2>
              </div>
              <div className="lg:col-span-5 lg:col-start-8">
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  Setiap langganan dirancang agar biaya terkendali di awal dan hasil akhirnya tetap menjadi aset penuh perusahaan Anda.
                </p>
              </div>
            </motion.div>

            <div className="ck-close-grid grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-14 mt-14 sm:mt-16">
              {closingPillars.map((pillar, idx) => (
                <motion.div
                  key={pillar.index}
                  initial={simulation.reducedMotion ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  className="flex flex-col justify-between gap-6"
                >
                  <div className="space-y-3">
                    <span className="block text-xs font-mono text-muted-foreground tabular-nums">
                      {pillar.index}
                    </span>
                    <h3 className="text-xl sm:text-2xl text-foreground font-normal tracking-tight">
                      {pillar.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {pillar.body}
                    </p>
                  </div>

                  <div>
                    <Link href={pillar.href} className="ck-close-link cursor-pointer">
                      <span>{pillar.ctaLabel}</span>
                      <ArrowUpRight className="ck-close-arrow h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </Link>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: Dark FAQ with Under-Curtain Parallax Reveal over Cached Curtain Backdrop */}
        <EditorialFaqSection
          items={CARA_KERJA_FAQS}
          openIndex={simulation.openFaqIndex}
          onToggle={simulation.toggleFaq}
          heading="Pertanyaan umum."
          description="Jawaban singkat seputar alur pengajuan, slot pengerjaan, perubahan ruang lingkup, hingga kepemilikan kode."
          sectionId="faq-cara-kerja"
          headingId="cara-kerja-faq-heading"
          idPrefix="ck-faq-panel"
        />
      </main>

      {/* Minimal Dark Footer */}
      <footer className="relative z-10 py-10 max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 w-full flex flex-col md:flex-row items-center justify-between text-xs text-muted-foreground gap-4 border-t border-border/40">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 hover:text-foreground transition-colors cursor-pointer"
        >
          <LandingBrandLogo className="h-5" />
          <span>PT Griya Innovations Labs</span>
        </Link>
        <div className="flex flex-wrap items-center justify-center md:justify-end gap-x-6 gap-y-2">
          {LANDING_NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              {item.label}
            </Link>
          ))}
          <Link href="/daas-indonesia" className="hover:text-foreground transition-colors cursor-pointer">
            DaaS Indonesia
          </Link>
          <Link href="/fde-indonesia" className="hover:text-foreground transition-colors cursor-pointer">
            FDE Indonesia
          </Link>
          <Link href="/kalkulator-biaya-software" className="hover:text-foreground transition-colors cursor-pointer">
            Kalkulator Biaya
          </Link>
          <Link href="/terms" className="hover:text-foreground transition-colors cursor-pointer">
            Syarat &amp; Ketentuan
          </Link>
          <Link href="/privacy" className="hover:text-foreground transition-colors cursor-pointer">
            Kebijakan Privasi
          </Link>
        </div>
      </footer>
    </div>
  );
}
