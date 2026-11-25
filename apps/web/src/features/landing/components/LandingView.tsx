import * as React from "react";
import { Layers, GitBranch, ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/routing";
import { formatIDR } from "@/shared/lib/format";
import type { LandingPlan } from "../types/landing.types";

export interface LandingViewProps {
  plans: LandingPlan[];
  isAuthenticated: boolean;
}

const REQUEST_CAPABILITIES = [
  {
    title: "Aplikasi Bisnis",
    detail: "Web app, portal pelanggan, admin dashboard, dan SaaS MVP.",
  },
  {
    title: "Sistem & Modul ERP",
    detail: "Inventory, purchasing, sales, finance, HRIS, absensi, dan payroll bertahap.",
  },
  {
    title: "API & Integrasi",
    detail: "Backend API, migrasi database, payment gateway, dan notifikasi WhatsApp.",
  },
  {
    title: "Production & Maintenance",
    detail: "Deployment, CI/CD, backup database, monitoring error, dan bug fixing.",
  },
];

const PRODUCTION_STANDARDS = [
  "Code review dan pengujian workflow kritis sebelum rilis ke production.",
  "Authentication, authorization, dan isolasi data multi-tenant.",
  "Database migration terkelola dengan rencana backup dan pemulihan.",
  "Environment staging/production, SSL, logging, dan dokumentasi handover.",
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Pilih paket dan aktifkan langganan",
    detail: "Pembayaran bulanan di muka. Kapasitas aktif mengikuti paket yang disepakati.",
  },
  {
    step: "02",
    title: "Onboarding bisnis dan akses teknis",
    detail: "Tim memahami workflow bisnis, repository, infrastruktur, dan baseline keamanan.",
  },
  {
    step: "03",
    title: "Masukkan request ke backlog bersama",
    detail: "Request dapat dikirim tanpa batas selama langganan aktif, lalu diprioritaskan bersama.",
  },
  {
    step: "04",
    title: "Eksekusi sesuai kapasitas slot aktif",
    detail: "Pekerjaan besar dipecah menjadi milestone dengan estimasi dan acceptance criteria jelas.",
  },
  {
    step: "05",
    title: "Review, rilis production, dan handover",
    detail: "Setiap perubahan diuji, dirilis ke environment disepakati, dan didokumentasikan.",
  },
];

export function LandingView({ plans, isAuthenticated }: LandingViewProps) {
  const portalHref = isAuthenticated ? "/dashboard" : "/login";
  const portalLabel = isAuthenticated ? "Buka Dashboard" : "Masuk Portal";

  return (
    <div className="relative min-h-screen bg-background text-foreground flex flex-col overflow-x-hidden">
      {/* Subtle monochrome silk texture backdrop */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-25" aria-hidden="true">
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

      {/* HERO SECTION: Lean full-viewport editorial layout */}
      <section className="relative z-10 w-full min-h-screen flex flex-col justify-between">
        <header className="w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 py-5 sm:py-6 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 cursor-pointer min-h-[44px]">
            <span className="font-bold tracking-tight text-lg text-foreground">GiLabs</span>
            <span className="hidden sm:inline-block text-xs text-muted-foreground pl-3 border-l border-border">
              Engineering Subscription
            </span>
          </Link>

          <nav aria-label="Navigasi Utama" className="flex items-center gap-4 sm:gap-7 text-xs text-muted-foreground">
            <a href="#cakupan" className="hover:text-foreground transition-colors py-2 cursor-pointer">
              Cakupan
            </a>
            <a href="#alur" className="hover:text-foreground transition-colors py-2 cursor-pointer">
              Alur
            </a>
            <a href="#harga" className="hover:text-foreground transition-colors py-2 cursor-pointer">
              Harga
            </a>
            <Link
              href={portalHref}
              className="inline-flex items-center justify-center min-h-[44px] sm:min-h-0 px-4 py-2 rounded-full bg-primary text-primary-foreground font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
            >
              {isAuthenticated ? "Dashboard" : "Masuk"}
            </Link>
          </nav>
        </header>

        <main className="w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 pb-10 sm:pb-14 pt-8 flex-1 flex flex-col justify-end">
          <div className="w-full flex flex-col lg:flex-row items-start lg:items-end justify-between gap-10">
            {/* Left Column: Core Positioning */}
            <div className="flex flex-col xl:flex-row items-start xl:items-center gap-6 xl:gap-8 max-w-3xl">
              <div className="shrink-0">
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground leading-none">
                  GiLabs
                </h1>
                <p className="text-xs text-muted-foreground font-medium mt-2">
                  Tim engineering sesuai kebutuhan bisnis
                </p>
              </div>

              <div className="hidden xl:block w-px h-24 bg-border shrink-0" aria-hidden="true" />

              <div className="max-w-md space-y-3">
                <div className="xl:hidden w-12 h-px bg-border" aria-hidden="true" />
                <p className="text-sm sm:text-base text-foreground/90 leading-relaxed">
                  Bangun aplikasi, kembangkan modul ERP, integrasikan sistem, dan deploy ke production dengan biaya bulanan yang terencana, tanpa harus merekrut tim engineering internal.
                </p>
              </div>
            </div>

            {/* Right Column: 3 Capability Tiles + 2 Direct CTAs */}
            <div className="w-full lg:w-auto lg:min-w-96 max-w-md flex flex-col gap-3">
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3 w-full">
                <a
                  href="#cakupan"
                  className="threads-container-raised p-4 sm:p-5 flex flex-col items-center justify-center gap-2.5 hover:border-border-strong transition-colors text-center cursor-pointer"
                >
                  <Layers className="h-6 w-6 text-foreground" aria-hidden="true" />
                  <span className="text-xs font-medium text-muted-foreground">Aplikasi & ERP</span>
                </a>
                <a
                  href="#cakupan"
                  className="threads-container-raised p-4 sm:p-5 flex flex-col items-center justify-center gap-2.5 hover:border-border-strong transition-colors text-center cursor-pointer"
                >
                  <GitBranch className="h-6 w-6 text-foreground" aria-hidden="true" />
                  <span className="text-xs font-medium text-muted-foreground">API & Integrasi</span>
                </a>
                <a
                  href="#cakupan"
                  className="threads-container-raised p-4 sm:p-5 flex flex-col items-center justify-center gap-2.5 hover:border-border-strong transition-colors text-center cursor-pointer"
                >
                  <ShieldCheck className="h-6 w-6 text-foreground" aria-hidden="true" />
                  <span className="text-xs font-medium text-muted-foreground">Siap Production</span>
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
                  href={portalHref}
                  className="flex items-center justify-center min-h-[44px] px-4 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs sm:text-sm font-semibold transition-colors cursor-pointer text-center"
                >
                  {portalLabel}
                </Link>
              </div>
            </div>
          </div>
        </main>
      </section>

      {/* SECTION 2: Scope & Production-Ready Standard */}
      <section id="cakupan" className="relative z-10 py-16 sm:py-24 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12">
        <div className="mb-10 max-w-2xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Satu langganan untuk kebutuhan software berkelanjutan
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Unlimited request dalam backlog, dikerjakan sesuai kapasitas paket dan prioritas yang disepakati.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 threads-container overflow-hidden">
            <div className="px-6 py-4 border-b border-border/60">
              <h3 className="text-sm font-semibold text-foreground">Apa yang bisa diminta</h3>
            </div>
            <div className="divide-y divide-border/50">
              {REQUEST_CAPABILITIES.map((item) => (
                <div key={item.title} className="px-6 py-4 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-6">
                  <span className="text-sm font-medium text-foreground shrink-0">{item.title}</span>
                  <span className="text-xs text-muted-foreground sm:text-right">{item.detail}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 threads-container p-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-foreground">Standar Production-Ready</h3>
              <ul className="space-y-3 text-xs text-muted-foreground leading-relaxed">
                {PRODUCTION_STANDARDS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-foreground shrink-0" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="pt-4 border-t border-border/60 text-xs text-muted-foreground leading-relaxed">
              Menggunakan AI-assisted workflow dengan review dan verifikasi engineer. Penetration testing dan audit kepatuhan formal disepakati terpisah.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 3: Subscription Workflow */}
      <section id="alur" className="relative z-10 py-14 sm:py-20 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12">
        <div className="mb-8 max-w-2xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Cara kerja subscription
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Alur sederhana dari prioritas backlog hingga rilis ke production.
          </p>
        </div>

        <div className="threads-container overflow-hidden divide-y divide-border/50">
          {WORKFLOW_STEPS.map((item) => (
            <div key={item.step} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
              <span className="text-xs font-mono text-muted-foreground shrink-0">{item.step}</span>
              <span className="text-sm font-semibold text-foreground sm:w-72 shrink-0">{item.title}</span>
              <span className="text-xs text-muted-foreground leading-relaxed">{item.detail}</span>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 4: Pricing */}
      <section id="harga" className="relative z-10 py-16 sm:py-24 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12">
        <div className="mb-10 max-w-2xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Paket langganan bulanan
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Pembayaran bulanan di muka. Estimasi dan prioritas disepakati sebelum pengerjaan dimulai.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <div
              key={plan.code}
              className="threads-container p-6 flex flex-col justify-between gap-6 hover:border-border-strong transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="text-base font-bold text-foreground tracking-tight">{plan.name}</h3>
                  <span className="text-xs font-medium text-muted-foreground">{plan.capacityLabel}</span>
                </div>

                <div className="mb-3">
                  <div className="text-2xl sm:text-3xl font-bold text-foreground font-mono">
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
                  <ul className="space-y-2.5 text-xs text-foreground/85">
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
                href={isAuthenticated ? "/billing" : plan.ctaHref}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-semibold text-xs tracking-tight transition-colors hover:bg-primary-hover flex items-center justify-center cursor-pointer"
              >
                {isAuthenticated ? "Kelola di Billing" : plan.ctaLabel}
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-6 threads-container-raised px-6 py-4 text-xs text-muted-foreground leading-relaxed">
          <strong className="text-foreground font-medium">Batasan komersial:</strong> Biaya langganan belum termasuk cloud hosting atau VPS, domain, biaya API pihak ketiga (email/SMS/WhatsApp), lisensi berbayar, migrasi data skala besar, serta dukungan 24/7 atau penetration testing di luar SLA paket.
        </div>
      </section>

      {/* Minimal Borderless Footer */}
      <footer className="relative z-10 py-10 max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 w-full flex flex-col md:flex-row items-center justify-between text-xs text-muted-foreground gap-4 border-t border-border/40">
        <span>GiLabs Engineering Subscription</span>
        <div className="flex flex-wrap items-center gap-6">
          <a href="#cakupan" className="hover:text-foreground transition-colors cursor-pointer">
            Cakupan
          </a>
          <a href="#alur" className="hover:text-foreground transition-colors cursor-pointer">
            Alur Kerja
          </a>
          <a href="#harga" className="hover:text-foreground transition-colors cursor-pointer">
            Harga
          </a>
          <Link href={portalHref} className="hover:text-foreground transition-colors cursor-pointer">
            {portalLabel}
          </Link>
        </div>
      </footer>
    </div>
  );
}
