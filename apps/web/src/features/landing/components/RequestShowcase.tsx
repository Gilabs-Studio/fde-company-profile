"use client";

import * as React from "react";
import { cn } from "@/shared/lib/cn";

interface ShowcaseScenario {
  id: string;
  category: string;
  prompt: string;
  imageUrl: string;
  imageAlt: string;
}

const SHOWCASE_SCENARIOS: ShowcaseScenario[] = [
  {
    id: "pos",
    category: "Aplikasi Kasir",
    prompt:
      "Buatkan aplikasi kasir (POS) yang otomatis memotong stok gudang dan mencetak laporan omzet harian.",
    imageUrl:
      "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1920&h=1080&q=85",
    imageAlt: "Tampilan aplikasi kasir dan transaksi bisnis",
  },
  {
    id: "landing",
    category: "Website Bisnis",
    prompt:
      "Buatkan landing page perusahaan yang rapi, cepat dibuka di HP, dan langsung terhubung ke pembayaran otomatis.",
    imageUrl:
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1920&h=1080&q=85",
    imageAlt: "Tampilan dashboard website dan laporan bisnis di layar laptop",
  },
  {
    id: "dashboard",
    category: "Laporan Cabang",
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Grid 1 Kiri: Super minimalis clean, headline se-style Section 3 dan ketik permintaan */}
        <div className="lg:col-span-5 space-y-6">
          <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight leading-tight">
            <span className="text-foreground">Kirim permintaan.</span>{" "}
            <span className="text-muted-foreground">Terima aplikasi siap pakai.</span>
          </h2>

          <div className="border-t border-border/60 pt-5 space-y-4">
            <div className="text-xs font-medium text-muted-foreground">
              {active.category}
            </div>

            <div className="min-h-16 flex items-start">
              <p className="text-sm sm:text-base text-foreground leading-relaxed">
                {active.prompt.slice(0, typedLen)}
                {!reducedMotion && <span className="typing-caret ml-1" aria-hidden="true" />}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2" aria-hidden="true">
              {SHOWCASE_SCENARIOS.map((item, idx) => (
                <div
                  key={item.id}
                  className={cn(
                    "h-0.5 rounded-full transition-colors duration-300",
                    idx === activeIdx ? "bg-foreground" : "bg-border"
                  )}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Grid 2 Kanan: Gambar 1920x1080 (16:9) penuh tanpa placeholder */}
        <div className="lg:col-span-7 relative overflow-hidden rounded-2xl border border-border/60 bg-surface-raised aspect-video">
          {SHOWCASE_SCENARIOS.map((item, idx) => {
            const isActive = idx === activeIdx;
            return (
              <img
                key={item.id}
                src={item.imageUrl}
                alt={item.imageAlt}
                width={1920}
                height={1080}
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
      </div>
    </section>
  );
}
