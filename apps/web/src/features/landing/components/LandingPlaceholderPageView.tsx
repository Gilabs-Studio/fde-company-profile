"use client";

import * as React from "react";
import { ArrowLeft, Menu, X } from "lucide-react";
import { Link } from "@/i18n/routing";
import { LandingBrandLogo } from "./LandingBrandLogo";
import { LandingFillLink } from "./LandingFillLink";
import { LANDING_NAV_LINKS } from "./LandingView";

export interface LandingPlaceholderPageViewProps {
  activePath: "/cara-kerja" | "/industry" | "/about-us";
  title: string;
  isAuthenticated: boolean;
}

export function LandingPlaceholderPageView({
  activePath,
  title,
  isAuthenticated,
}: LandingPlaceholderPageViewProps) {
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);

  return (
    <div className="landing-root relative min-h-screen bg-background text-foreground flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-primary-foreground focus:text-xs focus:font-medium"
      >
        Langsung ke konten utama
      </a>

      <header
        data-surface="dark"
        className="landing-header sticky top-0 z-40 border-b border-border/60"
      >
        <div className="w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12 py-4 flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center cursor-pointer min-h-11">
            <LandingBrandLogo />
          </Link>

          <nav
            aria-label="Navigasi Utama"
            className="hidden md:flex items-center gap-3 lg:gap-4 text-xs text-muted-foreground"
          >
            {LANDING_NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={activePath === item.href ? "page" : undefined}
                className="landing-nav-link px-3.5 py-2 cursor-pointer"
              >
                {item.label}
              </Link>
            ))}

            <div className="flex items-center gap-2 pl-2">
              {isAuthenticated ? (
                <LandingFillLink
                  href="/dashboard"
                  variant="primary"
                  className="inline-flex items-center justify-center min-h-11 sm:min-h-0 px-4 py-2 rounded-full font-normal cursor-pointer"
                >
                  Dashboard
                </LandingFillLink>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="landing-nav-link min-h-11 sm:min-h-0 px-4 py-2 text-foreground/85 cursor-pointer"
                  >
                    Masuk
                  </Link>
                  <LandingFillLink
                    href="/signup"
                    variant="primary"
                    className="inline-flex items-center justify-center min-h-11 sm:min-h-0 px-4 py-2 rounded-full font-normal cursor-pointer"
                  >
                    Daftar
                  </LandingFillLink>
                </>
              )}
            </div>
          </nav>

          <div className="flex md:hidden items-center gap-2 relative">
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
                {LANDING_NAV_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={activePath === item.href ? "page" : undefined}
                    onClick={() => setMobileNavOpen(false)}
                    className="min-h-11 px-3 py-2.5 rounded-xl text-xs text-foreground hover:bg-secondary flex items-center transition-colors cursor-pointer"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            )}
          </div>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 w-full max-w-6xl mx-auto px-6 sm:px-10 lg:px-12 py-24 flex flex-col items-center justify-center text-center gap-6"
      >
        <h1 className="landing-title-hero text-3xl sm:text-4xl text-foreground">
          {title}
        </h1>
        <Link
          href="/"
          className="landing-nav-link min-h-11 px-4 py-2 gap-2 text-xs text-muted-foreground cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Kembali ke Beranda</span>
        </Link>
      </main>

      <footer className="relative z-10 py-10 max-w-6xl mx-auto px-6 sm:px-10 lg:px-12 w-full flex flex-col md:flex-row items-center justify-between text-xs text-muted-foreground gap-4 border-t border-border/40">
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
          <Link href="/pricing" className="hover:text-foreground transition-colors cursor-pointer">
            Pricing
          </Link>
        </div>
      </footer>
    </div>
  );
}
