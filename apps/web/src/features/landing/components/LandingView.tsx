"use client";

import * as React from "react";
import { LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import { Link } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import { formatIDR } from "@/shared/lib/format";
import type { LandingPlan } from "../types/landing.types";
import { RequestShowcase } from "./RequestShowcase";
import { OwnershipSection } from "./OwnershipSection";
import { FaqSection } from "./FaqSection";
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

const CAPABILITIES = [
  {
    fig: "FIG 0.1",
    title: "Website & Internal Tools",
    detail:
      "Landing page bisnis, company profile, form operasional, dan utilitas internal ringan yang cepat diakses dan mudah dirawat.",
    Illustration: FigProductionLayers,
  },
  {
    fig: "FIG 0.2",
    title: "Custom Applications & Integrasi",
    detail:
      "Dashboard manajemen, CRM, inventory, sistem kasir, serta integrasi API pihak ketiga seperti payment gateway dan WhatsApp.",
    Illustration: FigAffordableBlocks,
  },
  {
    fig: "FIG 0.3",
    title: "ERP & Pengembangan Multi-Sistem",
    detail:
      "Pengembangan modul ERP bertahap, sinkronisasi lintas divisi, arsitektur teruji, dan review kode ketat di setiap rilis.",
    Illustration: FigSafeReviewBars,
  },
];

const WORKFLOW_STEPS = [
  {
    fig: "FIG 0.1",
    title: "Daftar & bayar",
    detail: "Pilih paket sesuai kapasitas, buat akun perusahaan Anda, lalu selesaikan pembayaran lewat Xendit.",
    Illustration: FigStepSignup,
  },
  {
    fig: "FIG 0.2",
    title: "Kirim permintaan",
    detail: "Tambahkan daftar fitur atau aplikasi ke backlog dan atur urutan prioritas pengerjaannya.",
    Illustration: FigStepBacklog,
  },
  {
    fig: "FIG 0.3",
    title: "Dikerjakan & diuji",
    detail: "Tim kami mengeksekusi task aktif Anda secara paralel atau bertahap dengan uji kualitas terukur.",
    Illustration: FigStepBuild,
  },
  {
    fig: "FIG 0.4",
    title: "Aplikasi meluncur",
    detail: "Anda tinjau hasilnya, lalu kode dan aplikasi siap dipasang ke server milik Anda sendiri.",
    Illustration: FigStepDeploy,
  },
];

const NAV_LINKS = [
  { href: "#kemampuan", label: "Kemampuan" },
  { href: "#alur", label: "Cara Kerja" },
  { href: "#harga", label: "Pricing" },
  { href: "#ownership", label: "Ownership" },
  { href: "#faq", label: "FAQ" },
];

export function LandingView({ plans, isAuthenticated, user, onLogout }: LandingViewProps) {
  const workflowRef = React.useRef<HTMLDivElement | null>(null);
  const capabilitiesRef = React.useRef<HTMLDivElement | null>(null);
  const menuRef = React.useRef<HTMLDivElement | null>(null);
  const mobileNavRef = React.useRef<HTMLDivElement | null>(null);
  const [capabilitiesVisible, setCapabilitiesVisible] = React.useState(false);
  const [workflowVisible, setWorkflowVisible] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);

  React.useEffect(() => {
    if (!menuOpen && !mobileNavOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (menuOpen && menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
      if (mobileNavOpen && mobileNavRef.current && !mobileNavRef.current.contains(e.target as Node)) {
        setMobileNavOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setMobileNavOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen, mobileNavOpen]);

  React.useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      setCapabilitiesVisible(true);
      setWorkflowVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          if (entry.target === capabilitiesRef.current) setCapabilitiesVisible(true);
          if (entry.target === workflowRef.current) setWorkflowVisible(true);
        }
      },
      { threshold: 0.15 }
    );

    if (capabilitiesRef.current) observer.observe(capabilitiesRef.current);
    if (workflowRef.current) observer.observe(workflowRef.current);

    return () => observer.disconnect();
  }, []);

  const primaryHref = isAuthenticated ? "/checkout" : "/signup";

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileNavOpen(false);
    await onLogout?.();
  };

  return (
    <div className="relative min-h-screen bg-background text-foreground flex flex-col overflow-x-hidden">
      {/* Persistent subtle silk curtain backdrop (overlapped by the Hero image at the top) */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-20" aria-hidden="true">
        <img
          src="/images/black_silk_curtain_bg.jpg"
          alt=""
          width={1920}
          height={1080}
          decoding="async"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/90 to-background" />
      </div>

      {/* HERO SECTION */}
      <section className="relative z-10 w-full min-h-screen flex flex-col justify-between">
        {/* Top ~80% Hero Background Image with progressive transparency over silk curtain */}
        <div className="hero-bg-layer" aria-hidden="true">
          <img
            src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1920&h=1080&q=85"
            alt=""
            width={1920}
            height={1080}
            fetchPriority="high"
            className="hero-bg-image"
          />
          <div className="hero-top-vignette" />
        </div>

        <header className="relative z-20 w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12 py-5 sm:py-6 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 cursor-pointer min-h-[44px]">
            <span className="font-normal tracking-tight text-lg text-foreground">GiLabs</span>
            <span className="hidden sm:inline-block text-xs text-muted-foreground pl-3 border-l border-border">
              Layanan Pembuatan Aplikasi
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden md:flex items-center gap-6 text-xs text-muted-foreground"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-foreground transition-colors py-2 cursor-pointer"
              >
                {item.label}
              </a>
            ))}

            {!isAuthenticated || !user ? (
              <div className="flex items-center gap-4 pl-2 border-l border-border/60">
                <Link href="/login" className="hover:text-foreground transition-colors py-2 cursor-pointer">
                  Masuk
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center min-h-[44px] sm:min-h-0 px-4 py-2 rounded-full bg-primary text-primary-foreground font-normal hover:bg-primary-hover transition-colors cursor-pointer"
                >
                  Daftar
                </Link>
              </div>
            ) : (
              <div ref={menuRef} className="relative pl-2 border-l border-border/60">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Menu akun"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="h-11 w-11 rounded-full border border-border bg-surface-raised hover:border-border-strong text-foreground text-xs font-normal flex items-center justify-center transition-colors cursor-pointer"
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
                      <div className="text-xs font-normal text-foreground truncate">{user.name}</div>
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

          {/* Mobile Navigation Controls */}
          <div ref={mobileNavRef} className="flex md:hidden items-center gap-2 relative">
            {!isAuthenticated || !user ? (
              <Link
                href="/signup"
                className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-normal hover:bg-primary-hover transition-colors cursor-pointer"
              >
                Daftar
              </Link>
            ) : (
              <Link
                href="/dashboard"
                aria-label="Buka Dashboard"
                className="h-11 w-11 rounded-full border border-border bg-surface-raised text-foreground text-xs font-normal flex items-center justify-center cursor-pointer"
              >
                {getInitials(user.name)}
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label={mobileNavOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
              aria-expanded={mobileNavOpen}
              className="h-11 w-11 rounded-full border border-border bg-surface-raised/90 text-foreground flex items-center justify-center transition-colors hover:border-border-strong cursor-pointer"
            >
              {mobileNavOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {mobileNavOpen && (
              <nav
                aria-label="Navigasi Seluler"
                className="absolute right-0 top-14 w-64 rounded-2xl border border-border bg-surface-raised p-2 shadow-lg z-50 flex flex-col gap-1"
              >
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className="min-h-[44px] px-3 py-2.5 rounded-xl text-xs text-foreground hover:bg-secondary flex items-center transition-colors cursor-pointer"
                  >
                    {item.label}
                  </a>
                ))}

                <div className="my-1 border-t border-border/60" />

                {!isAuthenticated || !user ? (
                  <Link
                    href="/login"
                    onClick={() => setMobileNavOpen(false)}
                    className="min-h-[44px] px-3 py-2.5 rounded-xl text-xs text-muted-foreground hover:text-foreground hover:bg-secondary flex items-center transition-colors cursor-pointer"
                  >
                    Masuk ke akun
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/dashboard"
                      onClick={() => setMobileNavOpen(false)}
                      className="min-h-[44px] px-3 py-2.5 rounded-xl text-xs text-foreground hover:bg-secondary flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                      <span>Dashboard</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="min-h-[44px] px-3 py-2.5 rounded-xl text-xs text-destructive hover:bg-destructive/10 flex items-center gap-2 text-left transition-colors cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Keluar</span>
                    </button>
                  </>
                )}
              </nav>
            )}
          </div>
        </header>

        {/* Hero main content positioned across the progressive transparency overlap */}
        <main className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12 pb-14 sm:pb-20 pt-24 flex-1 flex flex-col justify-end">
          <div className="w-full flex flex-col lg:flex-row items-start lg:items-end justify-between gap-8 lg:gap-12">
            <div className="max-w-2xl space-y-4">
              <h1 className="landing-title-hero text-4xl sm:text-5xl lg:text-6xl text-foreground">
                Software bisnis siap pakai dengan satu biaya bulanan
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-xl">
                Dari website dan internal tools hingga custom applications dan ERP. Pilih kapasitas pengerjaan sesuai kebutuhan, kode dan data 100% milik Anda.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full sm:w-auto">
              <Link
                href={primaryHref}
                className="inline-flex items-center justify-center min-h-[44px] px-6 py-3 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover text-sm font-normal transition-colors cursor-pointer"
              >
                Mulai berlangganan
              </Link>
              <a
                href="#harga"
                className="inline-flex items-center justify-center min-h-[44px] px-6 py-3 rounded-full border border-border-strong bg-surface-raised/85 hover:bg-secondary text-foreground text-sm font-normal transition-colors cursor-pointer"
              >
                Lihat paket &amp; kapasitas
              </a>
            </div>
          </div>
        </main>
      </section>

      {/* SECTION: Kirim Permintaan (Gambar 1 format: Grid 2 header + bottom photo with progressive fade) */}
      <RequestShowcase />

      {/* SECTION: Kemampuan (Gambar 2 format: Long-form Grid 1 title + 3-col architectural grid) */}
      <section
        id="kemampuan"
        ref={capabilitiesRef}
        className="relative z-10 py-16 sm:py-24 w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12"
      >
        <h2 className="landing-title-longform text-2xl sm:text-4xl lg:text-5xl max-w-4xl mb-14">
          <span className="text-foreground">Kemampuan engineering menyeluruh.</span>{" "}
          <span className="text-muted-foreground">
            Bukan sekadar vibe code. Dari website dan internal tools hingga aplikasi bisnis custom dan pengembangan multi-sistem siap produksi.
          </span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 border-t border-border/60 md:divide-x md:divide-border/60">
          {CAPABILITIES.map(({ fig, title, detail, Illustration }) => (
            <div
              key={fig}
              data-visible={capabilitiesVisible}
              className="group scroll-reveal-fig py-8 md:px-7 first:md:pl-0 last:md:pr-0 flex flex-col justify-between gap-8 border-b md:border-b-0 border-border/60"
            >
              <span className="font-mono text-xs tracking-widest text-muted-foreground">
                {fig}
              </span>

              <div className="py-4">
                <Illustration />
              </div>

              <div className="space-y-2">
                <h3 className="text-base font-normal text-foreground">{title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION: Cara Kerja */}
      <section
        id="alur"
        ref={workflowRef}
        className="relative z-10 py-14 sm:py-20 w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12"
      >
        <div className="mb-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-end">
          <div className="lg:col-span-5">
            <h2 className="landing-title-grid2 text-3xl sm:text-4xl text-foreground">
              Cara kerja yang terukur
            </h2>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Empat langkah sederhana dari aktivasi paket hingga aplikasi siap dipasang di server perusahaan Anda.
            </p>
          </div>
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
              <span className="font-mono text-xs tracking-widest text-muted-foreground">
                {fig}
              </span>

              <div className="py-2 flex items-center justify-center">
                <Illustration />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-sm font-normal text-foreground">{title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION: Pricing (Capacity-based positioning + 8 mandatory transparency specs) */}
      <section
        id="harga"
        className="relative z-10 py-16 sm:py-24 w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12"
      >
        <div className="mb-14 max-w-4xl">
          <h2 className="landing-title-longform text-2xl sm:text-4xl lg:text-5xl">
            <span className="text-foreground">Kapasitas engineering sesuai kebutuhan Anda.</span>{" "}
            <span className="text-muted-foreground">
              Satu biaya bulanan untuk terus mengembangkan software bisnis Anda. Pilih kapasitas pengerjaan sesuai kebutuhan dan tingkatkan paket kapan saja.
            </span>
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {plans.map((plan) => (
            <div
              key={plan.code}
              className={cn(
                "p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors hover:border-border-strong",
                plan.isRecommended ? "pricing-card-featured" : "threads-container"
              )}
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-normal text-foreground">{plan.name}</h3>
                  <span
                    className={cn(
                      "text-xs",
                      plan.isRecommended ? "text-foreground" : "text-muted-foreground"
                    )}
                  >
                    {plan.isRecommended ? "Pilihan utama" : plan.capacityLabel}
                  </span>
                </div>

                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-normal tracking-tight text-foreground tabular-nums">
                      {formatIDR(plan.priceIDR)}
                    </span>
                    <span className="text-xs text-muted-foreground">/ bulan</span>
                  </div>
                  <p className="text-sm text-foreground/90 leading-snug mt-2">
                    {plan.positioning}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1.5">
                    Kapasitas: {plan.capacityLabel} • Unlimited request backlog
                  </p>
                </div>

                <dl className="border-t border-border/60 pt-4 space-y-3">
                  {plan.specs.map((spec) => (
                    <div key={spec.label} className="space-y-0.5">
                      <dt className="text-xs text-muted-foreground">{spec.label}</dt>
                      <dd className="text-xs text-foreground/90 leading-relaxed">{spec.value}</dd>
                    </div>
                  ))}
                </dl>

                <div className="rounded-xl bg-surface-sunken/80 border border-border/60 px-3.5 py-3 text-xs text-muted-foreground leading-relaxed">
                  {plan.scopeNote}
                </div>
              </div>

              <Link
                href={isAuthenticated ? plan.ctaHref : `/signup?plan=${plan.code}`}
                className={cn(
                  "w-full min-h-[44px] py-2.5 px-4 rounded-xl text-xs font-normal tracking-tight transition-colors flex items-center justify-center cursor-pointer",
                  plan.isRecommended
                    ? "bg-primary text-primary-foreground hover:bg-primary-hover"
                    : "bg-secondary text-secondary-foreground border border-border hover:bg-secondary-hover"
                )}
              >
                {plan.ctaLabel}
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-6 threads-container-raised px-6 py-5 text-xs text-muted-foreground leading-relaxed space-y-2">
          <p>
            <strong className="text-foreground font-medium">Unlimited request vs batas kapasitas aktif:</strong> Anda dapat mengirim permintaan tanpa batas ke backlog kapan saja, namun pengerjaan berjalan sesuai kapasitas task aktif paralel di paket Anda (1 di Starter, 2 di Growth, dan hingga 4 di Scale).
          </p>
          <p>
            <strong className="text-foreground font-medium">Infrastruktur &amp; biaya pihak ketiga:</strong> Harga langganan belum termasuk biaya sewa server/cloud, domain, layanan berbayar pihak ketiga (payment gateway, WhatsApp API, email provider), migrasi data besar, maupun audit keamanan khusus di luar scope paket.
          </p>
        </div>
      </section>

      {/* SECTION: Ownership (Gambar 3 colored showcase cards) */}
      <OwnershipSection />

      {/* SECTION: FAQ */}
      <FaqSection />

      {/* SECTION: Closing CTA */}
      <section
        id="mulai"
        aria-labelledby="cta-heading"
        className="relative z-10 py-16 sm:py-24 w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12"
      >
        <div className="threads-container-raised p-8 sm:p-12 lg:p-16 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <h2 id="cta-heading" className="landing-title-grid2 text-3xl sm:text-4xl text-foreground">
              Mulai kembangkan software bisnis Anda hari ini.
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Pilih kapasitas pengerjaan yang tepat untuk tim Anda, kirim permintaan pertama lewat portal, dan miliki seluruh kode serta infrastrukturnya.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <Link
              href={primaryHref}
              className="inline-flex items-center justify-center min-h-[44px] px-6 py-3 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover text-sm font-normal transition-colors cursor-pointer"
            >
              Mulai berlangganan
            </Link>
            <a
              href="#harga"
              className="inline-flex items-center justify-center min-h-[44px] px-6 py-3 rounded-full border border-border-strong bg-background hover:bg-secondary text-foreground text-sm font-normal transition-colors cursor-pointer"
            >
              Lihat paket &amp; harga
            </a>
          </div>
        </div>
      </section>

      {/* Minimal Borderless Footer */}
      <footer className="relative z-10 py-10 max-w-6xl mx-auto px-6 sm:px-10 lg:px-12 w-full flex flex-col md:flex-row items-center justify-between text-xs text-muted-foreground gap-4 border-t border-border/40">
        <span>GiLabs Langganan Pembuatan Aplikasi</span>
        <div className="flex flex-wrap items-center gap-6">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              {item.label}
            </a>
          ))}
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
