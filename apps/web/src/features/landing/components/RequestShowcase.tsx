"use client";

import * as React from "react";
import { ArrowRight, CheckCircle2, FileText, Send } from "lucide-react";
import { cn } from "@/shared/lib/cn";

interface ShowcaseScenario {
  id: string;
  requestNumber: string;
  requestTitle: string;
  statusLabel: string;
  statusTone: "warning" | "success";
  description: string;
  clientDate: string;
  replyDate: string;
  clientComment: string;
  replyComment: string;
  composerText: string;
  deliverLabel: string;
  imageUrl: string;
  imageAlt: string;
}

const SHOWCASE_SCENARIOS: ShowcaseScenario[] = [
  {
    id: "pos",
    requestNumber: "104",
    requestTitle: "Aplikasi kasir (POS) & stok gudang",
    statusLabel: "Review",
    statusTone: "warning",
    description:
      "Transaksi kasir otomatis memotong stok gudang dan mengekspor laporan omzet harian.",
    clientDate: "Hari ke-1",
    replyDate: "Hari ke-4",
    clientComment:
      "Pastikan kasir tetap bisa mencatat penjualan saat koneksi lambat dan stok per cabang terpisah.",
    replyComment:
      "Modul kasir dan sinkronisasi stok sudah selesai diuji. Silakan cek di staging sebelum dirilis ke server Anda.",
    composerText: "Sudah sesuai, lanjut rilis ke server produksi",
    deliverLabel: "POS & Stok Gudang",
    imageUrl:
      "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1920&h=1080&q=85",
    imageAlt: "Tampilan aplikasi kasir dan transaksi bisnis",
  },
  {
    id: "landing",
    requestNumber: "108",
    requestTitle: "Website perusahaan & checkout Xendit",
    statusLabel: "Review",
    statusTone: "warning",
    description:
      "Halaman profil perusahaan cepat dibuka di ponsel dan terhubung ke invoice Xendit otomatis.",
    clientDate: "Hari ke-1",
    replyDate: "Hari ke-3",
    clientComment:
      "Tolong tambahkan dukungan pembayaran QRIS dan Virtual Account langsung dari halaman paket.",
    replyComment:
      "Website dan integrasi webhook pembayaran Xendit sudah terpasang di staging untuk Anda tinjau.",
    composerText: "Pembayaran QRIS sudah oke, siap diaktifkan",
    deliverLabel: "Website & Checkout",
    imageUrl:
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1920&h=1080&q=85",
    imageAlt: "Tampilan dashboard website dan laporan bisnis di layar laptop",
  },
  {
    id: "dashboard",
    requestNumber: "112",
    requestTitle: "Dasbor penjualan & stok antar cabang",
    statusLabel: "Selesai",
    statusTone: "success",
    description:
      "Pemantauan omzet harian, stok menipis, dan hak akses per kepala cabang dalam satu dasbor.",
    clientDate: "Hari ke-1",
    replyDate: "Hari ke-5",
    clientComment:
      "Kepala cabang hanya boleh melihat data cabangnya sendiri, sedangkan owner melihat semua cabang.",
    replyComment:
      "Pembatasan akses per cabang dan grafik omzet real-time sudah aktif di server produksi Anda.",
    composerText: "Data seluruh cabang sudah cocok, terima kasih",
    deliverLabel: "Dasbor Multi-Cabang",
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
    setTypedLen(reducedMotion ? active.composerText.length : 0);
  }, [activeIdx, active.composerText.length, reducedMotion]);

  React.useEffect(() => {
    if (reducedMotion) {
      const cycle = window.setTimeout(() => {
        setActiveIdx((prev) => (prev + 1) % SHOWCASE_SCENARIOS.length);
      }, 5500);
      return () => window.clearTimeout(cycle);
    }

    if (typedLen < active.composerText.length) {
      const t = window.setTimeout(() => {
        setTypedLen((prev) => prev + 1);
      }, 32);
      return () => window.clearTimeout(t);
    }

    const cycle = window.setTimeout(() => {
      setActiveIdx((prev) => (prev + 1) % SHOWCASE_SCENARIOS.length);
    }, 3800);
    return () => window.clearTimeout(cycle);
  }, [typedLen, active.composerText.length, reducedMotion]);

  const handleNextScenario = () => {
    setActiveIdx((prev) => (prev + 1) % SHOWCASE_SCENARIOS.length);
  };

  return (
    <section
      id="demo"
      aria-label="Simulasi Permintaan ke Hasil Aplikasi"
      className="relative z-10 pt-24 pb-20 sm:pt-28 sm:pb-28 w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-start mb-10 sm:mb-14">
        <div className="lg:col-span-5">
          <h2 className="landing-title-grid2 text-3xl sm:text-4xl lg:text-5xl text-foreground">
            Kirim permintaan,
            <br />
            pantau progresnya
          </h2>
        </div>

        <div className="lg:col-span-6 lg:col-start-7 space-y-4">
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            Ajukan request di portal klien, diskusikan detailnya lewat komentar asinkron, lalu tinjau hasilnya sebelum dirilis ke server Anda.
          </p>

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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-0 items-start">
        {/* Card 1 (Foreground Left): Portal Request Card + Async Comments */}
        <div className="lg:col-start-1 lg:col-end-6 lg:row-start-1 relative z-20 showcase-thread-card flex flex-col">
          <div className="px-5 py-3.5 border-b border-border/60 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
              <span className="font-mono text-muted-foreground shrink-0">#{active.requestNumber}</span>
              <span className="text-foreground truncate">{active.requestTitle}</span>
            </div>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 shrink-0",
                active.statusTone === "success" ? "text-success" : "text-warning"
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  active.statusTone === "success" ? "bg-success" : "bg-warning"
                )}
              />
              <span>{active.statusLabel}</span>
            </span>
          </div>

          <div className="p-5 space-y-4">
            <div className="rounded-lg border border-border/60 bg-background/60 px-3.5 py-2.5">
              <p className="text-xs text-muted-foreground leading-relaxed">
                {active.description}
              </p>
            </div>

            <div className="border-t border-border/60 pt-3.5 space-y-3.5">
              <div className="text-xs text-muted-foreground">Komentar request</div>

              <div className="flex items-start gap-3">
                <div
                  aria-hidden="true"
                  className="h-7 w-7 rounded-full border border-border bg-secondary text-foreground text-xs flex items-center justify-center shrink-0 mt-0.5"
                >
                  KL
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-foreground">Klien</span>
                    <span className="text-muted-foreground">{active.clientDate}</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {active.clientComment}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div
                  aria-hidden="true"
                  className="h-7 w-7 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center shrink-0 mt-0.5"
                >
                  GL
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-foreground">Tim GiLabs</span>
                    <span className="text-muted-foreground">{active.replyDate}</span>
                  </div>
                  <p className="text-xs text-foreground/90 leading-relaxed">
                    {active.replyComment}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="px-4 py-3 border-t border-border/60 bg-surface-sunken/70 rounded-b-xl">
            <div className="rounded-lg border border-border bg-background/80 px-3 py-2 flex items-center justify-between gap-2">
              <div className="text-xs text-muted-foreground truncate">
                <span>{active.composerText.slice(0, typedLen)}</span>
                {!reducedMotion && <span className="typing-caret ml-0.5" aria-hidden="true" />}
              </div>
              <button
                type="button"
                onClick={handleNextScenario}
                aria-label="Lihat contoh request berikutnya"
                className="min-h-11 min-w-11 shrink-0 rounded-lg bg-accent-blue text-accent-blue-foreground hover:opacity-90 transition-opacity flex items-center justify-center cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Card 2 (Background Right): Delivered Application Preview */}
        <div className="lg:col-start-5 lg:col-end-13 lg:row-start-1 lg:mt-8 relative z-10 showcase-deliver-card overflow-hidden">
          <div className="relative w-full aspect-video bg-surface-sunken">
            {SHOWCASE_SCENARIOS.map((item, idx) => {
              const isActive = idx === activeIdx;
              return (
                <img
                  key={item.id}
                  src={item.imageUrl}
                  alt={item.imageAlt}
                  width={1920}
                  height={1080}
                  loading={idx === 0 ? undefined : "lazy"}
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
      </div>
    </section>
  );
}
