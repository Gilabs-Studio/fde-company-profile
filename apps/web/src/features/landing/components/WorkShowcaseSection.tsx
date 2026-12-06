"use client";

import * as React from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { ProgressiveImage } from "@/shared/ui/progressive-image";
import { TiltedCard, TiltedCardLayer } from "@/shared/ui/tilted-card";
import type { LandingWorkShowcaseState } from "../types/landing.types";

export interface WorkShowcaseItem {
  id: string;
  title: string;
  caption: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  ctaIsRoute?: boolean;
  imageSrc: string;
  imageSrcSet?: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  videoSrc: string;
}

const WORK_VIDEO_BASE_URL = "https://media.gilabs.id/gilabs-media/fde-company-profile";

export const WORK_SHOWCASE_ITEMS: ReadonlyArray<WorkShowcaseItem> = [
  {
    id: "custom-business-software",
    title: "Custom Software",
    caption: "ERP, CRM, HRIS & Procurement",
    description:
      "Bangun sistem bisnis terintegrasi mulai dari ERP, CRM, HRIS, inventory, procurement, hingga workflow management yang mengikuti alur operasional perusahaan Anda.",
    ctaLabel: "Lihat paket Growth",
    ctaHref: "/pricing",
    ctaIsRoute: true,
    imageSrc: "/images/showcase/work/custom-software.webp",
    imageSrcSet:
      "/images/showcase/work/custom-software-800w.webp 800w, /images/showcase/work/custom-software.webp 1600w",
    imageAlt:
      "Dashboard Custom Business Software untuk ERP, CRM, HRIS, inventory, procurement, dan workflow management",
    imageWidth: 1600,
    imageHeight: 800,
    videoSrc: `${WORK_VIDEO_BASE_URL}/custom-software.webm`,
  },
  {
    id: "ai-automation",
    title: "AI & Automation",
    caption: "AI Assistant & Workflow Automation",
    description:
      "Otomatiskan proses berulang lewat AI assistant, chatbot bisnis, pemrosesan dokumen otomatis, dan workflow automation yang terhubung langsung ke sistem Anda.",
    ctaLabel: "Lihat cara kerja",
    ctaHref: "/cara-kerja",
    ctaIsRoute: true,
    imageSrc: "/images/showcase/work/ai.webp",
    imageSrcSet:
      "/images/showcase/work/ai-800w.webp 800w, /images/showcase/work/ai.webp 1600w",
    imageAlt:
      "Editor workflow AI & Automation untuk AI assistant, chatbot bisnis, document processing, dan workflow automation",
    imageWidth: 1600,
    imageHeight: 900,
    videoSrc: `${WORK_VIDEO_BASE_URL}/ai.webm`,
  },
  {
    id: "website-digital-experience",
    title: "Website & Digital Experience",
    caption: "Company Profile & Customer Portal",
    description:
      "Hadirkan company profile, landing page, customer portal, hingga web application berstandar editorial yang cepat diakses dan mudah dirawat jangka panjang.",
    ctaLabel: "Lihat paket Starter",
    ctaHref: "/pricing",
    ctaIsRoute: true,
    imageSrc: "/images/showcase/work/website.webp",
    imageAlt:
      "Website & Digital Experience untuk company profile, landing page, customer portal, dan web application",
    imageWidth: 800,
    imageHeight: 450,
    videoSrc: `${WORK_VIDEO_BASE_URL}/website.webm`,
  },
];

type OrbitSlot = "active" | "next" | "prev" | "back";

function resolveOrbitSlot(index: number, activeIndex: number, total: number): OrbitSlot {
  if (index === activeIndex || total <= 1) return "active";
  const diff = (((index - activeIndex) % total) + total) % total;
  if (diff === 1) return "next";
  if (diff === total - 1) return "prev";
  return "back";
}

export interface WorkShowcaseSectionProps {
  workShowcase?: LandingWorkShowcaseState;
}

/**
 * Presentational "Hasil Pekerjaan" section featuring a 3-card circular orbiting TiltedCard showcase
 * with protruding 3D badges on the left and a scroll-driven Ontology list on the right.
 */
export function WorkShowcaseSection({ workShowcase }: WorkShowcaseSectionProps) {
  const [fallbackIndex, setFallbackIndex] = React.useState(0);
  const total = WORK_SHOWCASE_ITEMS.length;
  const activeIndex = workShowcase?.activeIndex ?? fallbackIndex;
  const reducedMotion = workShowcase?.reducedMotion ?? false;

  const handleSelect = (index: number) => {
    if (workShowcase) {
      workShowcase.selectItem(index);
    } else {
      setFallbackIndex(index);
    }
  };

  return (
    <div
      ref={workShowcase?.trackRef}
      data-reduced-motion={reducedMotion ? "true" : "false"}
      className="work-showcase-track w-full"
    >
      <div className="work-showcase-stage w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        <div className="mb-6 sm:mb-8 text-center">
          <h2
            id="kemampuan-heading"
            className="landing-title-grid2 text-3xl sm:text-4xl lg:text-5xl text-foreground"
          >
            Hasil Pekerjaan
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: 3D Circular Orbiting TiltedCard Showcase with Protruding Badges */}
          <div ref={workShowcase?.stageRef} className="lg:col-span-7 work-orbit-stage">
            {WORK_SHOWCASE_ITEMS.map((item, idx) => {
              const isActive = idx === activeIndex;
              const slot = resolveOrbitSlot(idx, activeIndex, total);

              return (
                <div
                  key={item.id}
                  ref={workShowcase?.setOrbitItemRef(idx)}
                  data-active={isActive ? "true" : "false"}
                  data-slot={slot}
                  className="work-orbit-item"
                >
                  <TiltedCard
                    containerWidth="100%"
                    containerHeight="100%"
                    imageWidth="100%"
                    imageHeight="100%"
                    rotateAmplitude={isActive ? 10 : 0}
                    scaleOnHover={isActive ? 1.02 : 1.04}
                    glare={isActive ? 0.42 : 0}
                    shadow={isActive ? 0.36 : 0.16}
                    parallax={isActive ? 1 : 0}
                    floating={isActive && !reducedMotion}
                    showTooltip={false}
                    intro={false}
                    radius="0.875rem"
                    captionText={!isActive ? `Tampilkan ${item.title}` : undefined}
                    altText={item.imageAlt}
                    onClick={!isActive ? () => handleSelect(idx) : undefined}
                    displayOverlayContent={true}
                    overlayDepth={28}
                    overlayContent={
                      <TiltedCardLayer depth={18} className="pointer-events-none">
                        <span className="work-orbit-badge-title">{item.title}</span>

                        <Link
                          href="/cara-kerja"
                          tabIndex={isActive ? undefined : -1}
                          aria-hidden={!isActive ? true : undefined}
                          className="work-orbit-badge-cta"
                        >
                          <span>Lihat cara kerja</span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </Link>
                      </TiltedCardLayer>
                    }
                  >
                    <div className="work-orbit-card-surface">
                      <ProgressiveImage
                        src={item.imageSrc}
                        srcSet={item.imageSrcSet}
                        sizes={item.imageSrcSet ? "(max-width: 1024px) 92vw, 580px" : undefined}
                        alt={item.imageAlt}
                        width={item.imageWidth}
                        height={item.imageHeight}
                        loading="lazy"
                        decoding="async"
                        wrapperClassName="h-full w-full"
                        className="h-full w-full object-contain"
                      />
                      <video
                        ref={workShowcase?.setVideoRef(idx)}
                        data-src={item.videoSrc}
                        data-playing="false"
                        className="work-orbit-video"
                        width={1280}
                        height={720}
                        autoPlay
                        muted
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

          {/* Right Column: Scroll-Driven Ontology Accordion List */}
          <div className="lg:col-span-5 work-ontology-panel">
            <ol className="work-ontology-list" aria-label="Kategori hasil pekerjaan GiLabs">
              {WORK_SHOWCASE_ITEMS.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <li
                    key={item.id}
                    data-active={isActive ? "true" : "false"}
                    className="work-ontology-item"
                  >
                    <button
                      type="button"
                      aria-expanded={isActive}
                      onClick={() => handleSelect(idx)}
                      className="work-ontology-trigger cursor-pointer"
                    >
                      {item.title}
                    </button>

                    <div className="work-ontology-detail" aria-hidden={!isActive}>
                      <div className="work-ontology-detail-inner">
                        <div className="work-ontology-detail-body space-y-2">
                          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                            {item.description}
                          </p>
                          {item.ctaIsRoute ? (
                            <Link
                              href={item.ctaHref}
                              tabIndex={isActive ? undefined : -1}
                              className="work-ontology-link"
                            >
                              <span>{item.ctaLabel}</span>
                              <ArrowRight
                                className="work-ontology-link-arrow h-4 w-4"
                                aria-hidden="true"
                              />
                            </Link>
                          ) : (
                            <a
                              href={item.ctaHref}
                              tabIndex={isActive ? undefined : -1}
                              className="work-ontology-link"
                            >
                              <span>{item.ctaLabel}</span>
                              <ArrowRight
                                className="work-ontology-link-arrow h-4 w-4"
                                aria-hidden="true"
                              />
                            </a>
                          )}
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
  );
}
