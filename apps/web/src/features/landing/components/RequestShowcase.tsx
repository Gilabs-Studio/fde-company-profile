"use client";

import * as React from "react";
import { LazyMotion, LayoutGroup, m } from "framer-motion";

const loadMotionFeatures = () => import("framer-motion").then((mod) => mod.domMax);
import { ArrowRight, CheckCircle2, FileText, GripVertical, Plus } from "lucide-react";
import { Link } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import { ProgressiveImage } from "@/shared/ui/progressive-image";

type LeftPhase = "compose" | "gantt-allocate" | "gantt-done";

interface FeatureItemSpec {
  id: string;
  title: string;
  kind: string;
  startCol: number;
  initialSpan: number;
  finalSpan: number;
  rangeLabel: string;
}

interface ShowcaseScenario {
  id: string;
  requestNumber: string;
  projectTitle: string;
  features: [FeatureItemSpec, FeatureItemSpec, FeatureItemSpec];
  imageSrc: string;
  imageSrcSet: string;
  imageAlt: string;
}

const COL_START_CLASSES: Record<number, string> = {
  1: "col-start-1",
  2: "col-start-2",
  3: "col-start-3",
  4: "col-start-4",
  5: "col-start-5",
  6: "col-start-6",
  7: "col-start-7",
};

const COL_SPAN_CLASSES: Record<number, string> = {
  1: "col-span-1",
  2: "col-span-2",
  3: "col-span-3",
  4: "col-span-4",
  5: "col-span-5",
  6: "col-span-6",
  7: "col-span-7",
};

const GANTT_DAYS = ["01", "02", "03", "04", "05", "06", "07"] as const;

const SHOWCASE_SCENARIOS: ReadonlyArray<ShowcaseScenario> = [
  {
    id: "pos",
    requestNumber: "104",
    projectTitle: "Sistem Kasir & Denah Outlet",
    features: [
      {
        id: "pos-1",
        title: "Antrean pesanan dapur",
        kind: "Fitur",
        startCol: 1,
        initialSpan: 2,
        finalSpan: 2,
        rangeLabel: "01-02",
      },
      {
        id: "pos-2",
        title: "Status pembayaran meja",
        kind: "Integrasi",
        startCol: 3,
        initialSpan: 2,
        finalSpan: 2,
        rangeLabel: "03-04",
      },
      {
        id: "pos-3",
        title: "Denah lantai meja T1-T12",
        kind: "Fitur",
        startCol: 5,
        initialSpan: 1,
        finalSpan: 3,
        rangeLabel: "05-07",
      },
    ],
    imageSrc: "/images/showcase/pos-floor-layout.webp",
    imageSrcSet:
      "/images/showcase/pos-floor-layout-960w.webp 960w, /images/showcase/pos-floor-layout.webp 1600w",
    imageAlt: "Tampilan penuh aplikasi Denah Lantai & Kasir POS Outlet",
  },
  {
    id: "visit",
    requestNumber: "108",
    projectTitle: "Visit Planner & Rute Kunjungan",
    features: [
      {
        id: "visit-1",
        title: "Jadwal kunjungan staf",
        kind: "Fitur",
        startCol: 1,
        initialSpan: 2,
        finalSpan: 2,
        rangeLabel: "01-02",
      },
      {
        id: "visit-2",
        title: "Check-in & dokumentasi",
        kind: "Fitur",
        startCol: 3,
        initialSpan: 2,
        finalSpan: 2,
        rangeLabel: "03-04",
      },
      {
        id: "visit-3",
        title: "Navigasi rute multi-kota",
        kind: "Integrasi",
        startCol: 5,
        initialSpan: 1,
        finalSpan: 3,
        rangeLabel: "05-07",
      },
    ],
    imageSrc: "/images/showcase/visit-planner-map.webp",
    imageSrcSet:
      "/images/showcase/visit-planner-map-960w.webp 960w, /images/showcase/visit-planner-map.webp 1600w",
    imageAlt: "Tampilan penuh aplikasi Visit Planner dan pemetaan rute kunjungan",
  },
  {
    id: "sales",
    requestNumber: "112",
    projectTitle: "Dashboard Sales Overview",
    features: [
      {
        id: "sales-1",
        title: "Ringkasan omzet & order",
        kind: "Fitur",
        startCol: 1,
        initialSpan: 2,
        finalSpan: 2,
        rangeLabel: "01-02",
      },
      {
        id: "sales-2",
        title: "Tabel produk terjual",
        kind: "Peningkatan",
        startCol: 3,
        initialSpan: 2,
        finalSpan: 2,
        rangeLabel: "03-04",
      },
      {
        id: "sales-3",
        title: "Rekap performa manager",
        kind: "Fitur",
        startCol: 5,
        initialSpan: 1,
        finalSpan: 3,
        rangeLabel: "05-07",
      },
    ],
    imageSrc: "/images/showcase/sales-overview-analytics.webp",
    imageSrcSet:
      "/images/showcase/sales-overview-analytics-960w.webp 960w, /images/showcase/sales-overview-analytics.webp 1600w",
    imageAlt: "Tampilan penuh aplikasi Dashboard Sales Overview",
  },
  {
    id: "crm",
    requestNumber: "116",
    projectTitle: "CRM & Deal Pipeline",
    features: [
      {
        id: "crm-1",
        title: "Konversi lead ke pipeline",
        kind: "Fitur",
        startCol: 1,
        initialSpan: 2,
        finalSpan: 2,
        rangeLabel: "01-02",
      },
      {
        id: "crm-2",
        title: "Skor kualifikasi BANT",
        kind: "Peningkatan",
        startCol: 3,
        initialSpan: 2,
        finalSpan: 2,
        rangeLabel: "03-04",
      },
      {
        id: "crm-3",
        title: "Log aktivitas & lokasi klien",
        kind: "Integrasi",
        startCol: 5,
        initialSpan: 1,
        finalSpan: 3,
        rangeLabel: "05-07",
      },
    ],
    imageSrc: "/images/showcase/crm-deal-pipeline.webp",
    imageSrcSet:
      "/images/showcase/crm-deal-pipeline-960w.webp 960w, /images/showcase/crm-deal-pipeline.webp 1600w",
    imageAlt: "Tampilan penuh aplikasi CRM Deal Pipeline",
  },
];

export function RequestShowcase() {
  const sectionRef = React.useRef<HTMLElement | null>(null);
  const [scenarioIdx, setScenarioIdx] = React.useState(0);
  const [phase, setPhase] = React.useState<LeftPhase>("compose");
  const [typedLen, setTypedLen] = React.useState(0);
  const [featureAdded, setFeatureAdded] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [isVisible, setIsVisible] = React.useState(true);
  const [isTabHidden, setIsTabHidden] = React.useState(false);

  const active = SHOWCASE_SCENARIOS[scenarioIdx] ?? SHOWCASE_SCENARIOS[0];
  const thirdFeature = active.features[2];

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  // Pause simulation timers when off-screen or when browser tab is backgrounded
  React.useEffect(() => {
    const el = sectionRef.current;
    if (typeof document !== "undefined") {
      const onVisibility = () => setIsTabHidden(document.hidden);
      onVisibility();
      document.addEventListener("visibilitychange", onVisibility);

      let observer: IntersectionObserver | null = null;
      if (el && typeof IntersectionObserver !== "undefined") {
        observer = new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            if (entry) setIsVisible(entry.isIntersecting);
          },
          { rootMargin: "150px 0px", threshold: 0 }
        );
        observer.observe(el);
      }

      return () => {
        document.removeEventListener("visibilitychange", onVisibility);
        observer?.disconnect();
      };
    }
  }, []);

  // Reset compose typing state when scenario switches
  React.useEffect(() => {
    if (reducedMotion) {
      setTypedLen(thirdFeature.title.length);
      setFeatureAdded(true);
      setPhase("gantt-done");
      return;
    }
    setPhase("compose");
    setTypedLen(0);
    setFeatureAdded(false);
  }, [scenarioIdx, thirdFeature.title.length, reducedMotion]);

  // Synchronized automatic loop (gated by viewport visibility & foreground tab):
  // 1) Left types & adds feature -> 2) Left morphs & allocates Gantt -> 3) Right reveals finished screenshot once both left steps complete
  React.useEffect(() => {
    if (!isVisible || isTabHidden) return;

    if (reducedMotion) {
      const cycle = window.setTimeout(() => {
        setScenarioIdx((prev) => (prev + 1) % SHOWCASE_SCENARIOS.length);
      }, 5000);
      return () => window.clearTimeout(cycle);
    }

    if (phase === "compose") {
      if (typedLen < thirdFeature.title.length) {
        const t = window.setTimeout(() => {
          setTypedLen((prev) => Math.min(thirdFeature.title.length, prev + 1));
        }, 36);
        return () => window.clearTimeout(t);
      }

      if (!featureAdded) {
        const commitTimer = window.setTimeout(() => {
          setFeatureAdded(true);
        }, 260);
        return () => window.clearTimeout(commitTimer);
      }

      const toGanttTimer = window.setTimeout(() => {
        setPhase("gantt-allocate");
      }, 800);
      return () => window.clearTimeout(toGanttTimer);
    }

    if (phase === "gantt-allocate") {
      const finishGanttTimer = window.setTimeout(() => {
        setPhase("gantt-done");
      }, 1150);
      return () => window.clearTimeout(finishGanttTimer);
    }

    const nextScenarioTimer = window.setTimeout(() => {
      setScenarioIdx((prev) => (prev + 1) % SHOWCASE_SCENARIOS.length);
    }, 3400);
    return () => window.clearTimeout(nextScenarioTimer);
  }, [
    phase,
    typedLen,
    thirdFeature.title.length,
    featureAdded,
    scenarioIdx,
    reducedMotion,
    isVisible,
    isTabHidden,
  ]);

  const isGantt = phase === "gantt-allocate" || phase === "gantt-done";
  const isDone = phase === "gantt-done";

  return (
    <section
      ref={sectionRef}
      id="demo"
      aria-label="Simulasi Permintaan ke Hasil Aplikasi"
      className="relative z-10 min-h-svh flex flex-col justify-center pt-20 pb-12 sm:pt-24 sm:pb-16 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12"
    >
      {/* Minimalist 2-Column Editorial Header (vertically balanced inside 100svh) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12 items-start mb-8 sm:mb-10">
        <div className="lg:col-span-5">
          <h2 className="landing-title-grid2 text-3xl sm:text-4xl lg:text-5xl text-foreground">
            Kirim permintaan,
            <br />
            pantau progresnya
          </h2>
        </div>

        <div className="lg:col-span-6 lg:col-start-7 space-y-2.5">
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            Kami memahami kebutuhan bisnis kamu, lalu membangun software yang tepat dengan bantuan AI untuk mempercepat proses development, tanpa mengabaikan kualitas dan standar engineering.
          </p>

          <div>
            <Link
              href="/cara-kerja"
              className="inline-flex items-center gap-1.5 text-sm text-foreground/80 hover:text-foreground transition-colors py-1 cursor-pointer"
            >
              <span>Lihat cara kerja</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* Signature Overlapping 2-Card Layout: Left (Compose -> Gantt Morph) + Right (Full 1600x900 Screenshot) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-0 items-center">
        {/* Card 1 (Foreground Left): Minimalist Feature Composer Morphing into Gantt UI */}
        <div className="lg:col-start-1 lg:col-end-6 lg:row-start-1 relative z-20 showcase-thread-card flex flex-col overflow-hidden">
          {/* Minimal Card Header */}
          <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
              <span className="font-mono text-muted-foreground shrink-0">
                #{active.requestNumber}
              </span>
              <span className="text-foreground font-medium truncate">{active.projectTitle}</span>
            </div>

            <span
              className={cn(
                "inline-flex items-center gap-1.5 shrink-0 transition-colors",
                isDone ? "text-success" : isGantt ? "text-info" : "text-muted-foreground"
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  isDone ? "bg-success" : isGantt ? "bg-info" : "bg-warning"
                )}
              />
              <span>{isDone ? "Selesai" : isGantt ? "Jadwal Gantt" : "Tambah Fitur"}</span>
            </span>
          </div>

          {/* Morphing Body: Feature List <-> Gantt Timeline */}
          <LazyMotion features={loadMotionFeatures} strict>
          <LayoutGroup id={`left-card-${active.id}`}>
            <div className="p-4 min-h-64 flex flex-col justify-between gap-3">
              {!isGantt ? (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-muted-foreground px-0.5">
                      <span>Daftar Fitur</span>
                      <span>Prioritas</span>
                    </div>

                    {active.features.slice(0, 2).map((feat, idx) => (
                      <m.div
                        key={feat.id}
                        layoutId={`row-${feat.id}`}
                        className="px-3 py-2 rounded-lg border border-border/70 bg-background/70 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <GripVertical
                            className="h-3.5 w-3.5 text-muted-foreground shrink-0"
                            aria-hidden="true"
                          />
                          <span className="text-foreground truncate">{feat.title}</span>
                        </div>
                        <span className="text-muted-foreground shrink-0">{feat.kind}</span>
                      </m.div>
                    ))}

                    {featureAdded && (
                      <m.div
                        key={thirdFeature.id}
                        layoutId={`row-${thirdFeature.id}`}
                        initial={reducedMotion ? false : { opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ type: "spring", stiffness: 360, damping: 28 }}
                        className="px-3 py-2 rounded-lg border border-accent-blue/60 bg-info-subtle/35 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <GripVertical
                            className="h-3.5 w-3.5 text-info shrink-0"
                            aria-hidden="true"
                          />
                          <span className="text-foreground font-medium truncate">
                            {thirdFeature.title}
                          </span>
                        </div>
                        <span className="text-info shrink-0">{thirdFeature.kind}</span>
                      </m.div>
                    )}
                  </div>

                  {/* Minimalist Add-Feature Input Footer */}
                  <div className="pt-2 border-t border-border/60">
                    <div className="rounded-lg border border-border bg-background px-3 py-2 flex items-center justify-between gap-2">
                      <div className="text-xs text-foreground truncate">
                        {featureAdded ? (
                          <span className="text-muted-foreground">Menyusun ke timeline Gantt...</span>
                        ) : (
                          <>
                            <span>{thirdFeature.title.slice(0, typedLen)}</span>
                            {!reducedMotion && (
                              <span className="typing-caret ml-0.5" aria-hidden="true" />
                            )}
                          </>
                        )}
                      </div>
                      <span
                        aria-hidden="true"
                        className="h-7 w-7 shrink-0 rounded-md bg-accent-blue text-accent-blue-foreground flex items-center justify-center"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex flex-col justify-between gap-2.5">
                  {/* Minimalist 7-Day Gantt Header */}
                  <div className="grid grid-cols-12 items-center text-xs text-muted-foreground pb-1.5 border-b border-border/60">
                    <span className="col-span-5 truncate">Fitur</span>
                    <div className="col-span-7 grid grid-cols-7 text-center font-mono text-xs">
                      {GANTT_DAYS.map((d) => (
                        <span key={d}>{d}</span>
                      ))}
                    </div>
                  </div>

                  {/* Shared-Layout Feature Rows Morphing into Gantt Bars */}
                  <div className="space-y-2.5 my-auto">
                    {active.features.map((feat, idx) => {
                      const span =
                        idx === 2 && phase === "gantt-allocate"
                          ? feat.initialSpan
                          : feat.finalSpan;
                      const barDone = idx === 0 || isDone;

                      return (
                        <m.div
                          key={feat.id}
                          layoutId={`row-${feat.id}`}
                          transition={{ type: "spring", stiffness: 320, damping: 28 }}
                          className="grid grid-cols-12 items-center gap-2 py-1 text-xs"
                        >
                          <span className="col-span-5 text-foreground truncate pr-1">
                            {feat.title}
                          </span>

                          <div className="col-span-7 grid grid-cols-7 items-center bg-surface-sunken/80 rounded-md p-0.5">
                            <m.div
                              layout
                              transition={{ type: "spring", stiffness: 280, damping: 24 }}
                              className={cn(
                                "h-6 rounded px-1.5 flex items-center justify-between gap-1 text-xs font-medium",
                                COL_START_CLASSES[feat.startCol] ?? "col-start-1",
                                COL_SPAN_CLASSES[span] ?? "col-span-2",
                                barDone
                                  ? "bg-success text-primary-foreground"
                                  : "bg-accent-blue text-accent-blue-foreground"
                              )}
                            >
                              <span className="font-mono text-xs truncate">{feat.rangeLabel}</span>
                              {barDone && (
                                <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                              )}
                            </m.div>
                          </div>
                        </m.div>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                    <span>Alokasi jadwal engineer</span>
                    <span className={cn(isDone && "text-success font-medium")}>
                      {isDone ? "Rilis siap di server Anda" : "Mengatur durasi fitur..."}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </LayoutGroup>
          </LazyMotion>
        </div>

        {/* Card 2 (Background Right): Full 1600x900 Progressive-Fade Showcase Image (waits until both left animations finish) */}
        <div className="lg:col-start-5 lg:col-end-13 lg:row-start-1 lg:mt-8 relative z-10 showcase-deliver-card overflow-hidden">
          <div className="relative w-full aspect-video bg-surface-sunken flex items-center justify-center">
            {SHOWCASE_SCENARIOS.map((item, idx) => {
              const isCurrentScenario = idx === scenarioIdx;
              const imgState = !isCurrentScenario
                ? "hidden"
                : isDone
                  ? "ready"
                  : "waiting";

              return (
                <ProgressiveImage
                  key={item.id}
                  src={item.imageSrc}
                  srcSet={item.imageSrcSet}
                  sizes="(max-width: 1024px) 92vw, 800px"
                  alt={item.imageAlt}
                  width={1600}
                  height={900}
                  loading="lazy"
                  decoding="async"
                  wrapperClassName="showcase-preview-img absolute inset-0 h-full w-full"
                  wrapperDataState={imgState}
                  wrapperAriaHidden={!isCurrentScenario}
                  className="h-full w-full object-contain"
                />
              );
            })}

            {!isDone && !reducedMotion && (
              <div className="relative z-10 px-3.5 py-1.5 rounded-full border border-border bg-surface-raised/90 text-xs text-muted-foreground">
                {!isGantt ? "Menunggu daftar fitur..." : "Menyelesaikan jadwal Gantt..."}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
