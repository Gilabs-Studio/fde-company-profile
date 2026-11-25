"use client";

import * as React from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/shared/lib/cn";

interface ShowcaseScenario {
  id: string;
  prompt: string;
  imageUrl: string;
  imageAlt: string;
}

const SHOWCASE_SCENARIOS: ShowcaseScenario[] = [
  {
    id: "pos",
    prompt:
      "Buatkan aplikasi kasir (POS) yang otomatis memotong stok gudang dan mencetak laporan omzet harian.",
    imageUrl:
      "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1920&h=1080&q=85",
    imageAlt: "Tampilan aplikasi kasir dan transaksi bisnis",
  },
  {
    id: "landing",
    prompt:
      "Buatkan landing page perusahaan yang rapi, cepat dibuka di HP, dan langsung terhubung ke pembayaran otomatis.",
    imageUrl:
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1920&h=1080&q=85",
    imageAlt: "Tampilan dashboard website dan laporan bisnis di layar laptop",
  },
  {
    id: "dashboard",
    prompt:
      "Buatkan dasbor penjualan dan stok antar cabang supaya saya bisa memantau bisnis kapan saja dari laptop.",
    imageUrl:
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1920&h=1080&q=85",
    imageAlt: "Tampilan grafik penjualan dan analitik bisnis real-time",
  },
];

export function RequestShowcase() {
  const [activeIdx, setActiveIdx] = React.useState(0);
  const [typedLen, setTypedLen] = React.useState(0);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  const active = SHOWCASE_SCENARIOS[activeIdx];

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  React.useEffect(() => {
    setTypedLen(reducedMotion ? active.prompt.length : 0);
  }, [activeIdx, active.prompt.length, reducedMotion]);

  React.useEffect(() => {
    if (reducedMotion) {
      const cycle = window.setTimeout(() => {
        setActiveIdx((prev) => (prev + 1) % SHOWCASE_SCENARIOS.length);
      }, 4500);
      return () => window.clearTimeout(cycle);
    }

    if (typedLen < active.prompt.length) {
      const t = window.setTimeout(() => {
        setTypedLen((prev) => prev + 1);
      }, 26);
      return () => window.clearTimeout(t);
    }

    const cycle = window.setTimeout(() => {
      setActiveIdx((prev) => (prev + 1) % SHOWCASE_SCENARIOS.length);
    }, 3400);
    return () => window.clearTimeout(cycle);
  }, [typedLen, active.prompt.length, reducedMotion]);

  return (
    <section
      id="demo"
      aria-label="Simulasi Permintaan ke Hasil Aplikasi"
      className="relative z-10 py-16 sm:py-24 w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-start mb-10 sm:mb-14">
        <div className="lg:col-span-5">
          <h2 className="landing-title-grid2 text-3xl sm:text-4xl lg:text-5xl text-foreground">
            Kirim permintaan,
            <br />
            terima aplikasi siap pakai
          </h2>
        </div>

        <div className="lg:col-span-6 lg:col-start-7 space-y-5">
          <div className="min-h-20 flex items-start">
            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
              {active.prompt.slice(0, typedLen)}
              {!reducedMotion && <span className="typing-caret ml-1" aria-hidden="true" />}
            </p>
          </div>

          <div>
            <a
              href="#alur"
              className="inline-flex items-center gap-1.5 text-sm text-foreground/80 hover:text-foreground transition-colors py-1 cursor-pointer"
            >
              <span>Lihat cara kerja</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      <div className="relative w-full aspect-video overflow-hidden rounded-2xl showcase-photo-fade">
        {SHOWCASE_SCENARIOS.map((item, idx) => {
          const isActive = idx === activeIdx;
          return (
            <img
              key={item.id}
              src={item.imageUrl}
              alt={item.imageAlt}
              width={1920}
              height={1080}
              loading="lazy"
              decoding="async"
              aria-hidden={!isActive}
              className={cn(
                "absolute inset-0 h-full w-full object-cover transition-opacity duration-500",
                isActive ? "opacity-100" : "opacity-0 pointer-events-none"
              )}
            />
          );
        })}
      </div>
    </section>
  );
}
