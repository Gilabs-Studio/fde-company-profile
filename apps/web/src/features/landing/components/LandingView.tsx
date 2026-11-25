"use client";

import * as React from "react";
import { Layers, GitBranch, ShieldCheck, LayoutDashboard, LogOut } from "lucide-react";
import { Link } from "@/i18n/routing";
import { formatIDR } from "@/shared/lib/format";
import type { LandingPlan } from "../types/landing.types";
import { RequestShowcase } from "./RequestShowcase";
import {
  FigProductionLayers,
  FigAffordableBlocks,
  FigSafeReviewBars,
  FigStepSignup,
  FigStepBacklog,
  FigStepBuild,
  FigStepDeploy,
} from "./ArchitecturalIllustrations";

export interface LandingViewProps {
  plans: LandingPlan[];
  isAuthenticated: boolean;
  user?: { name: string; email: string } | null;
  onLogout?: () => Promise<void> | void;
}

function getInitials(name?: string): string {
  if (!name) return "U";
  return (
    name
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "U"
  );
}

const WHY_BETTER = [
  {
    fig: "FIG 0.1",
    title: "Siap dipakai dalam 1 bulan",
    detail:
      "Server rapi, backup otomatis, dan siap dipakai sejak hari pertama. Untuk sistem besar seperti ERP, modul terpenting dikerjakan lebih dulu.",
    Illustration: FigProductionLayers,
  },
  {
    fig: "FIG 0.2",
    title: "Biaya lebih terjangkau",
    detail:
      "Biaya bulanan tetap yang jauh lebih hemat dibanding menggaji tim IT sendiri atau membayar proyek baru tiap ada perubahan.",
    Illustration: FigAffordableBlocks,
  },
  {
    fig: "FIG 0.3",
    title: "Bukan sekadar vibe code",
    detail:
      "Di tengah maraknya aplikasi asal jadi, setiap baris tetap direview ketat. Data aman di server Anda, serta seluruh data dan kode 100% milik klien.",
    Illustration: FigSafeReviewBars,
  },
];

const WORKFLOW_STEPS = [
  {
    fig: "FIG 0.1",
    title: "Daftar & bayar",
    detail: "Pilih paket, buat akun usaha Anda, lalu selesaikan pembayaran lewat Xendit.",
    Illustration: FigStepSignup,
  },
  {
    fig: "FIG 0.2",
    title: "Kirim permintaan",
    detail: "Tulis fitur atau aplikasi yang dibutuhkan dan atur urutan prioritasnya.",
    Illustration: FigStepBacklog,
  },
  {
    fig: "FIG 0.3",
    title: "Dikerjakan & diuji",
    detail: "Tim kami mengerjakan permintaan Anda satu per satu dengan uji kualitas ketat.",
    Illustration: FigStepBuild,
  },
  {
    fig: "FIG 0.4",
    title: "Aplikasi meluncur",
    detail: "Anda cek hasilnya, kami pasang ke server Anda lengkap dengan panduan pakai.",
    Illustration: FigStepDeploy,
  },
];

export function LandingView({ plans, isAuthenticated, user, onLogout }: LandingViewProps) {
  const workflowRef = React.useRef<HTMLDivElement | null>(null);
  const whyRef = React.useRef<HTMLDivElement | null>(null);
  const menuRef = React.useRef<HTMLDivElement | null>(null);
  const [whyVisible, setWhyVisible] = React.useState(false);
  const [workflowVisible, setWorkflowVisible] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);

  React.useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  React.useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      setWhyVisible(true);
      setWorkflowVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          if (entry.target === whyRef.current) setWhyVisible(true);
          if (entry.target === workflowRef.current) setWorkflowVisible(true);
        }
      },
      { threshold: 0.15 }
    );

    if (whyRef.current) observer.observe(whyRef.current);
    if (workflowRef.current) observer.observe(workflowRef.current);

    return () => observer.disconnect();
  }, []);

  const primaryHref = isAuthenticated ? "/checkout" : "/signup";
  const primaryLabel = "Mulai";

  const handleLogout = async () => {
    setMenuOpen(false);
    await onLogout?.();
  };

  return (
    <div className="relative min-h-screen bg-background text-foreground flex flex-col overflow-x-hidden">
      {/* Subtle monochrome silk backdrop */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-20" aria-hidden="true">
        <img
          src="/images/black_silk_curtain_bg.jpg"
          alt=""
          width={1920}
          height={1080}
          fetchPriority="high"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/95 to-background" />
      </div>

      {/* HERO SECTION */}
      <section className="relative z-10 w-full min-h-screen flex flex-col justify-between">
        <header className="w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12 py-5 sm:py-6 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 cursor-pointer min-h-[44px]">
            <span className="font-semibold tracking-tight text-lg text-foreground">GiLabs</span>
            <span className="hidden sm:inline-block text-xs text-muted-foreground pl-3 border-l border-border">
              Layanan Pembuatan Aplikasi
            </span>
          </Link>

          <nav aria-label="Navigasi Utama" className="flex items-center gap-4 sm:gap-6 text-xs text-muted-foreground">
            <a href="#keunggulan" className="hover:text-foreground transition-colors py-2 cursor-pointer">
              Keunggulan
            </a>
            <a href="#alur" className="hover:text-foreground transition-colors py-2 cursor-pointer">
              Cara Kerja
            </a>
            <a href="#harga" className="hover:text-foreground transition-colors py-2 cursor-pointer">
              Harga
            </a>
            {!isAuthenticated || !user ? (
              <>
                <Link href="/login" className="hover:text-foreground transition-colors py-2 cursor-pointer">
                  Masuk
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center min-h-[44px] sm:min-h-0 px-4 py-2 rounded-full bg-primary text-primary-foreground font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
                >
                  Daftar
                </Link>
              </>
            ) : (
              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Menu akun"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="h-11 w-11 rounded-full border border-border bg-surface-raised hover:border-border-strong text-foreground text-xs font-semibold flex items-center justify-center transition-colors cursor-pointer"
                >
                  {getInitials(user.name)}
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    aria-label="Menu pengguna"
                    className="absolute right-0 mt-2 w-56 rounded-2xl border border-border bg-surface-raised p-1.5 shadow-lg z-50"
                  >
                    <div className="px-3 py-2 border-b border-border/60 mb-1">
                      <div className="text-xs font-semibold text-foreground truncate">{user.name}</div>
                      <div className="text-xs text-muted-foreground truncate">{user.email}</div>
                    </div>

                    <Link
                      href="/dashboard"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-xl text-xs font-medium text-foreground hover:bg-secondary flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                      <span>Dashboard</span>
                    </Link>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="w-full min-h-[44px] sm:min-h-0 px-3 py-2 rounded-xl text-xs font-medium text-destructive hover:bg-destructive/10 flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Keluar</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </nav>
        </header>

        <main className="w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12 pb-12 sm:pb-16 pt-8 flex-1 flex flex-col justify-end">
          <div className="w-full flex flex-col lg:flex-row items-start lg:items-end justify-between gap-10">
            <div className="flex flex-col xl:flex-row items-start xl:items-center gap-6 xl:gap-8 max-w-3xl">
              <div className="shrink-0">
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-foreground leading-none">
                  GiLabs
                </h1>
                <p className="text-xs text-muted-foreground font-medium mt-2">
                  Tim pembuat aplikasi berlangganan
                </p>
              </div>

              <div className="hidden xl:block w-px h-24 bg-border shrink-0" aria-hidden="true" />

              <div className="max-w-md space-y-3">
                <div className="xl:hidden w-12 h-px bg-border" aria-hidden="true" />
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  Bangun aplikasi bisnis siap pakai dengan biaya bulanan tetap. Bukan sekadar vibe code, data aman di server Anda, dan 100% kode milik klien.
                </p>
              </div>
            </div>

            <div className="w-full lg:w-auto lg:min-w-96 max-w-md flex flex-col gap-3">
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3 w-full">
                <a
                  href="#demo"
                  className="threads-container-raised p-4 flex flex-col items-center justify-center gap-2 hover:border-border-strong transition-colors text-center cursor-pointer"
                >
                  <Layers className="h-5 w-5 text-foreground" aria-hidden="true" />
                  <span className="text-xs font-medium text-muted-foreground">Aplikasi &amp; ERP</span>
                </a>
                <a
                  href="#keunggulan"
                  className="threads-container-raised p-4 flex flex-col items-center justify-center gap-2 hover:border-border-strong transition-colors text-center cursor-pointer"
                >
                  <GitBranch className="h-5 w-5 text-foreground" aria-hidden="true" />
                  <span className="text-xs font-medium text-muted-foreground">Pembayaran &amp; Sistem</span>
                </a>
                <a
                  href="#alur"
                  className="threads-container-raised p-4 flex flex-col items-center justify-center gap-2 hover:border-border-strong transition-colors text-center cursor-pointer"
                >
                  <ShieldCheck className="h-5 w-5 text-foreground" aria-hidden="true" />
                  <span className="text-xs font-medium text-muted-foreground">Siap Pakai</span>
                </a>
              </div>

              <div className="grid grid-cols-2 gap-3 w-full">
                <a
                  href="#harga"
                  className="flex items-center justify-center min-h-[44px] px-4 rounded-xl bg-surface-raised hover:bg-secondary text-foreground border border-border text-xs sm:text-sm font-medium transition-colors cursor-pointer text-center"
                >
                  Lihat harga
                </a>
                <Link
                  href={primaryHref}
                  className="flex items-center justify-center min-h-[44px] px-4 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs sm:text-sm font-semibold transition-colors cursor-pointer text-center"
                >
                  {primaryLabel}
                </Link>
              </div>
            </div>
          </div>
        </main>
      </section>

      {/* SECTION 2: Automated 2-Grid Showcase (Typing Request + Full Unsplash Image) */}
      <RequestShowcase />

      {/* SECTION 3: "Kenapa model ini lebih baik?" (1-row architectural grid) */}
      <section
        id="keunggulan"
        ref={whyRef}
        className="relative z-10 py-16 sm:py-24 w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12"
      >
        <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight leading-tight max-w-3xl mb-12">
          <span className="text-foreground">Kenapa model ini lebih baik.</span>{" "}
          <span className="text-muted-foreground">
            Bukan sekadar vibe code. Aplikasi siap pakai dalam 1 bulan, biaya terjangkau, data aman di klien, dan 100% kode milik Anda.
          </span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 border-t border-border/60 md:divide-x md:divide-border/60">
          {WHY_BETTER.map(({ fig, title, detail, Illustration }) => (
            <div
              key={fig}
              data-visible={whyVisible}
              className="group scroll-reveal-fig py-8 md:px-7 first:md:pl-0 last:md:pr-0 flex flex-col justify-between gap-8 border-b md:border-b-0 border-border/60"
            >
              <span className="text-xs font-medium tracking-widest text-muted-foreground">
                {fig}
              </span>

              <div className="py-4">
                <Illustration />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-foreground">{title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 4: 1-row Scroll-Driven "Cara kerja" + Minimalist SVGs */}
      <section
        id="alur"
        ref={workflowRef}
        className="relative z-10 py-14 sm:py-20 w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12"
      >
        <div className="mb-10 max-w-2xl space-y-2">
          <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight leading-tight">
            <span className="text-foreground">Cara kerja.</span>{" "}
            <span className="text-muted-foreground">
              Empat langkah sederhana dari daftar hingga aplikasi siap digunakan.
            </span>
          </h2>
        </div>

        <div className="scroll-progress-track mb-2" aria-hidden="true">
          <div className="scroll-progress-bar" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-b border-border/60 lg:divide-x lg:divide-border/60">
          {WORKFLOW_STEPS.map(({ fig, title, detail, Illustration }) => (
            <div
              key={fig}
              data-visible={workflowVisible}
              className="group scroll-reveal-fig py-7 lg:px-6 first:lg:pl-0 last:lg:pr-0 flex flex-col justify-between gap-6 border-b sm:border-b-0 border-border/60"
            >
              <span className="text-xs font-medium tracking-widest text-muted-foreground">
                {fig}
              </span>

              <div className="py-2 flex items-center justify-center">
                <Illustration />
              </div>

              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-foreground">{title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 5: Consistent Pricing */}
      <section id="harga" className="relative z-10 py-16 sm:py-24 w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12">
        <div className="mb-12 max-w-3xl">
          <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight leading-tight">
            <span className="text-foreground">Paket langganan.</span>{" "}
            <span className="text-muted-foreground">
              Pilih kapasitas kerja yang sesuai dengan kebutuhan bisnis Anda saat ini.
            </span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <div
              key={plan.code}
              className="threads-container p-6 flex flex-col justify-between gap-6 hover:border-border-strong transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="text-sm font-semibold text-foreground">{plan.name}</h3>
                  <span className="text-xs font-medium text-muted-foreground">{plan.capacityLabel}</span>
                </div>

                <div className="mb-3">
                  <div className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                    {formatIDR(plan.priceIDR)}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    per bulan ({plan.targetCustomer})
                  </div>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed mb-5">
                  {plan.description}
                </p>

                <div className="border-t border-border/60 pt-4">
                  <ul className="space-y-2 text-xs text-foreground/85">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5">
                        <span className="mt-1.5 h-1 w-1 rounded-full bg-muted-foreground shrink-0" aria-hidden="true" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <Link
                href={isAuthenticated ? plan.ctaHref : `/signup?plan=${plan.code}`}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-semibold text-xs tracking-tight transition-colors hover:bg-primary-hover flex items-center justify-center cursor-pointer"
              >
                {plan.ctaLabel}
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-6 threads-container-raised px-6 py-4 text-xs text-muted-foreground leading-relaxed">
          <strong className="text-foreground font-medium">Catatan:</strong> Harga paket belum termasuk biaya sewa server/domain, layanan berbayar pihak ketiga, pemindahan data lama dalam jumlah besar, serta pemeriksaan keamanan khusus di luar paket.
        </div>
      </section>

      {/* Minimal Borderless Footer */}
      <footer className="relative z-10 py-10 max-w-6xl mx-auto px-6 sm:px-10 lg:px-12 w-full flex flex-col md:flex-row items-center justify-between text-xs text-muted-foreground gap-4 border-t border-border/40">
        <span>GiLabs Langganan Pembuatan Aplikasi</span>
        <div className="flex flex-wrap items-center gap-6">
          <a href="#keunggulan" className="hover:text-foreground transition-colors cursor-pointer">
            Keunggulan
          </a>
          <a href="#alur" className="hover:text-foreground transition-colors cursor-pointer">
            Cara Kerja
          </a>
          <a href="#harga" className="hover:text-foreground transition-colors cursor-pointer">
            Harga
          </a>
          <Link href="/signup" className="hover:text-foreground transition-colors cursor-pointer">
            Daftar
          </Link>
          <Link href="/login" className="hover:text-foreground transition-colors cursor-pointer">
            Masuk
          </Link>
        </div>
      </footer>
    </div>
  );
}
