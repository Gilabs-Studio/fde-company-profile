"use client";

import * as React from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/routing";
import { LandingBrandLogo } from "./LandingBrandLogo";
import { LANDING_NAV_LINKS, LandingHeader } from "./LandingHeader";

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
  return (
    <div className="landing-root relative min-h-screen bg-background text-foreground flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-primary-foreground focus:text-xs focus:font-medium"
      >
        Langsung ke konten utama
      </a>

      <LandingHeader
        headerSurface="dark"
        positionMode="sticky"
        activePath={activePath}
        isAuthenticated={isAuthenticated}
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 py-24 flex flex-col items-center justify-center text-center gap-6"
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
          <Link href="/pricing" className="hover:text-foreground transition-colors cursor-pointer">
            Pricing
          </Link>
        </div>
      </footer>
    </div>
  );
}
