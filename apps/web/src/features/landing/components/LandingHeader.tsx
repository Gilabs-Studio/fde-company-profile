"use client";

import * as React from "react";
import { ArrowUpRight, ChevronDown, LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import { Link } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import type { IndustrySlug, LandingHeaderSurface } from "../types/landing.types";
import {
  INDUSTRY_NAV_COPY,
  INDUSTRY_SHOWCASE_ITEMS,
} from "../utils/industries.data";
import { LandingBrandLogo } from "./LandingBrandLogo";
import { LandingFillLink } from "./LandingFillLink";

export const LANDING_NAV_LINKS = [
  { href: "/cara-kerja", label: "Cara Kerja" },
  { href: "/industry", label: "Industri" },
  { href: "/studi-kasus", label: "Studi Kasus" },
  { href: "/pricing", label: "Harga" },
  { href: "/about-us", label: "Tentang Kami" },
] as const;

export interface LandingHeaderProps {
  headerSurface?: LandingHeaderSurface;
  positionMode?: "fixed" | "sticky";
  activePath?:
    | "/cara-kerja"
    | "/industry"
    | "/studi-kasus"
    | "/pricing"
    | "/about-us"
    | "/mahasiswa"
    | "/daas-indonesia"
    | "/fde-indonesia"
    | "/kalkulator-biaya-software"
    | "/blog";
  activeIndustrySlug?: IndustrySlug;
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

/**
 * Shared landing header with adaptive surface transitions, unified Industry pill border,
 * and a minimalist 2-grid floating Industry popover.
 */
export function LandingHeader({
  headerSurface = "dark",
  positionMode = "fixed",
  activePath,
  activeIndustrySlug,
  isAuthenticated,
  user,
  onLogout,
}: LandingHeaderProps) {
  const menuRef = React.useRef<HTMLDivElement | null>(null);
  const mobileNavRef = React.useRef<HTMLDivElement | null>(null);
  const industryWrapRef = React.useRef<HTMLDivElement | null>(null);
  const industryPopoverRef = React.useRef<HTMLDivElement | null>(null);
  const closeTimerRef = React.useRef<number | null>(null);
  const industryPanelId = React.useId();

  const [menuOpen, setMenuOpen] = React.useState(false);
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const [mobileIndustryOpen, setMobileIndustryOpen] = React.useState(false);
  const [industryOpen, setIndustryOpen] = React.useState(false);

  const isCompactHeader = headerSurface !== "hero";

  const clearCloseTimer = React.useCallback(() => {
    if (closeTimerRef.current !== null && typeof window !== "undefined") {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const positionPopoverFallback = React.useCallback(() => {
    const wrapEl = industryWrapRef.current;
    const popEl = industryPopoverRef.current;
    if (!wrapEl || !popEl || typeof window === "undefined") return;
    const supportsAnchor =
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("position-area", "block-end");
    if (supportsAnchor) return;

    const triggerRect = wrapEl.getBoundingClientRect();
    const popRect = popEl.getBoundingClientRect();
    const popWidth = popRect.width || Math.min(576, window.innerWidth - 32);
    const popHeight = popRect.height || 320;

    let left = triggerRect.left + triggerRect.width / 2 - popWidth / 2;
    left = Math.max(16, Math.min(left, window.innerWidth - popWidth - 16));

    let top = triggerRect.bottom + 10;
    if (top + popHeight > window.innerHeight - 16) {
      top = Math.max(16, triggerRect.top - popHeight - 10);
    }

    popEl.style.setProperty("--nav-pop-top", `${Math.round(top)}px`);
    popEl.style.setProperty("--nav-pop-left", `${Math.round(left)}px`);
  }, []);

  const openIndustryPanel = React.useCallback(() => {
    clearCloseTimer();
    setIndustryOpen(true);
    const popEl = industryPopoverRef.current;
    if (popEl && typeof popEl.showPopover === "function") {
      try {
        if (!popEl.matches(":popover-open")) {
          popEl.showPopover();
        }
      } catch {
        // Fallback controlled by data-open attribute
      }
    }
    if (typeof window !== "undefined") {
      window.requestAnimationFrame(positionPopoverFallback);
    }
  }, [clearCloseTimer, positionPopoverFallback]);

  const closeIndustryPanel = React.useCallback(() => {
    clearCloseTimer();
    setIndustryOpen(false);
    const popEl = industryPopoverRef.current;
    if (popEl && typeof popEl.hidePopover === "function") {
      try {
        if (popEl.matches(":popover-open")) {
          popEl.hidePopover();
        }
      } catch {
        // Fallback controlled by data-open attribute
      }
    }
  }, [clearCloseTimer]);

  const scheduleCloseIndustryPanel = React.useCallback(() => {
    clearCloseTimer();
    if (typeof window === "undefined") return;
    closeTimerRef.current = window.setTimeout(() => {
      closeIndustryPanel();
    }, 140);
  }, [clearCloseTimer, closeIndustryPanel]);

  React.useEffect(() => {
    return () => clearCloseTimer();
  }, [clearCloseTimer]);

  React.useEffect(() => {
    const popEl = industryPopoverRef.current;
    if (!popEl) return;
    const handleToggle = (event: Event) => {
      const toggleEvent = event as ToggleEvent;
      if (toggleEvent.newState === "open") {
        setIndustryOpen(true);
        window.requestAnimationFrame(positionPopoverFallback);
      } else if (toggleEvent.newState === "closed") {
        setIndustryOpen(false);
      }
    };
    popEl.addEventListener("toggle", handleToggle);
    return () => popEl.removeEventListener("toggle", handleToggle);
  }, [positionPopoverFallback]);

  React.useEffect(() => {
    if (!menuOpen && !mobileNavOpen && !industryOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuOpen && menuRef.current && !menuRef.current.contains(target)) {
        setMenuOpen(false);
      }
      if (mobileNavOpen && mobileNavRef.current && !mobileNavRef.current.contains(target)) {
        setMobileNavOpen(false);
      }
      if (
        industryOpen &&
        industryWrapRef.current &&
        !industryWrapRef.current.contains(target)
      ) {
        closeIndustryPanel();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setMobileNavOpen(false);
        closeIndustryPanel();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen, mobileNavOpen, industryOpen, closeIndustryPanel]);

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileNavOpen(false);
    await onLogout?.();
  };

  return (
    <header
      data-surface={headerSurface}
      className={cn(
        "landing-header inset-x-0 z-40",
        positionMode === "fixed"
          ? "fixed top-0"
          : "sticky top-0 border-b border-border/60"
      )}
    >
      <div
        className={cn(
          "w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 flex items-center justify-between gap-6 transition-all duration-200",
          positionMode === "sticky"
            ? "py-4"
            : isCompactHeader
              ? "py-3.5 sm:py-4"
              : "py-5 sm:py-6"
        )}
      >
        <Link href="/" className="flex items-center cursor-pointer min-h-11">
          <LandingBrandLogo />
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Navigasi Utama"
          className="hidden md:flex items-center gap-3 lg:gap-4 text-xs text-muted-foreground"
        >
          <Link
            href="/cara-kerja"
            aria-current={activePath === "/cara-kerja" ? "page" : undefined}
            className="landing-nav-link px-3.5 py-2 cursor-pointer"
          >
            Cara Kerja
          </Link>

          {/* Unified Single-Border Industry Pill + Minimalist 2-Grid Floating Popover */}
          <div
            ref={industryWrapRef}
            className="nav-industry-wrap"
            onPointerEnter={(e) => {
              if (e.pointerType !== "touch") {
                openIndustryPanel();
              }
            }}
            onPointerLeave={(e) => {
              if (e.pointerType !== "touch") {
                scheduleCloseIndustryPanel();
              }
            }}
            onBlur={(e) => {
              const nextTarget = e.relatedTarget as Node | null;
              if (nextTarget && !e.currentTarget.contains(nextTarget)) {
                closeIndustryPanel();
              }
            }}
          >
            <div
              className="nav-industry-pill"
              data-open={industryOpen ? "true" : "false"}
              data-active={activePath === "/industry" ? "true" : "false"}
            >
              <Link
                href="/industry"
                aria-current={activePath === "/industry" ? "page" : undefined}
                onClick={() => closeIndustryPanel()}
                className="landing-nav-link nav-industry-pill-link cursor-pointer"
              >
                Industri
              </Link>

              <button
                type="button"
                aria-label="Buka daftar industri"
                aria-expanded={industryOpen}
                aria-controls={industryPanelId}
                onClick={() => {
                  if (industryOpen) {
                    closeIndustryPanel();
                  } else {
                    openIndustryPanel();
                  }
                }}
                className="nav-industry-pill-chev cursor-pointer"
              >
                <ChevronDown
                  className="nav-industry-chevron h-3.5 w-3.5"
                  aria-hidden="true"
                />
              </button>
            </div>

            <div
              ref={industryPopoverRef}
              id={industryPanelId}
              popover="auto"
              data-open={industryOpen ? "true" : "false"}
              aria-label="Jelajahi pendekatan industri"
              className="nav-industry-popover"
            >
              <div className="nav-industry-grid">
                {/* Left Grid: Minimal Title + 1-Line Copy + CTA */}
                <div className="nav-industry-left">
                  <div className="space-y-2.5">
                    <h2 className="text-sm sm:text-base font-normal leading-snug tracking-tight">
                      {INDUSTRY_NAV_COPY.title}
                    </h2>
                    <p className="text-xs leading-relaxed nav-industry-muted">
                      {INDUSTRY_NAV_COPY.body}
                    </p>
                  </div>

                  <Link
                    href="/industry"
                    onClick={() => closeIndustryPanel()}
                    className="nav-industry-all-link cursor-pointer"
                  >
                    <span>{INDUSTRY_NAV_COPY.ctaLabel}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {/* Right Grid: Clean 7 Industry URLs */}
                <div className="nav-industry-right">
                  {INDUSTRY_SHOWCASE_ITEMS.map((item) => {
                    const isCurrent = activeIndustrySlug === item.id;
                    return (
                      <Link
                        key={item.id}
                        href={`/industry/${item.id}`}
                        aria-current={isCurrent ? "page" : undefined}
                        onClick={() => closeIndustryPanel()}
                        className="nav-industry-link cursor-pointer"
                      >
                        <span className="text-xs font-normal truncate">
                          {item.name}
                        </span>
                        <ArrowUpRight
                          className="nav-industry-link-arrow h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <Link
            href="/studi-kasus"
            aria-current={activePath === "/studi-kasus" ? "page" : undefined}
            className="landing-nav-link px-3.5 py-2 cursor-pointer"
          >
            Studi Kasus
          </Link>

          <Link
            href="/pricing"
            aria-current={activePath === "/pricing" ? "page" : undefined}
            className="landing-nav-link px-3.5 py-2 cursor-pointer"
          >
            Harga
          </Link>

          <Link
            href="/about-us"
            aria-current={activePath === "/about-us" ? "page" : undefined}
            className="landing-nav-link px-3.5 py-2 cursor-pointer"
          >
            Tentang Kami
          </Link>

          {!isAuthenticated || !user ? (
            <div className="flex items-center gap-2 pl-2">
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
            </div>
          ) : (
            <div ref={menuRef} className="relative">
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
                    <div className="text-xs font-normal text-foreground truncate">
                      {user.name}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {user.email}
                    </div>
                  </div>

                  <Link
                    href="/dashboard"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="w-full min-h-11 sm:min-h-0 px-3 py-2 rounded-xl text-xs font-medium text-foreground hover:bg-secondary flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <LayoutDashboard
                      className="h-3.5 w-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span>Dashboard</span>
                  </Link>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="w-full min-h-11 sm:min-h-0 px-3 py-2 rounded-xl text-xs font-medium text-destructive hover:bg-destructive/10 flex items-center gap-2 transition-colors cursor-pointer"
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
            <LandingFillLink
              href="/signup"
              variant="primary"
              className="inline-flex items-center justify-center min-h-11 px-4 py-2 rounded-full text-xs font-normal cursor-pointer"
            >
              Daftar
            </LandingFillLink>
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
              className="nav-mobile-drawer absolute right-0 top-14 w-72 rounded-2xl border border-border bg-surface-raised p-2 shadow-lg z-50 flex flex-col gap-1"
            >
              <Link
                href="/cara-kerja"
                aria-current={activePath === "/cara-kerja" ? "page" : undefined}
                onClick={() => setMobileNavOpen(false)}
                className="min-h-11 px-3 py-2.5 rounded-xl text-xs text-foreground hover:bg-secondary flex items-center transition-colors cursor-pointer"
              >
                Cara Kerja
              </Link>

              <div className="flex flex-col">
                <div className="flex items-center justify-between gap-1">
                  <Link
                    href="/industry"
                    aria-current={activePath === "/industry" ? "page" : undefined}
                    onClick={() => setMobileNavOpen(false)}
                    className="flex-1 min-h-11 px-3 py-2.5 rounded-xl text-xs text-foreground hover:bg-secondary flex items-center transition-colors cursor-pointer"
                  >
                    Industri
                  </Link>
                  <button
                    type="button"
                    aria-label="Tampilkan daftar industri"
                    aria-expanded={mobileIndustryOpen}
                    onClick={() => setMobileIndustryOpen((prev) => !prev)}
                    className="h-11 w-11 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary flex items-center justify-center cursor-pointer"
                  >
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform",
                        mobileIndustryOpen && "rotate-180"
                      )}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                {mobileIndustryOpen && (
                  <div className="pl-3 pr-1 pb-1 flex flex-col gap-0.5">
                    {INDUSTRY_SHOWCASE_ITEMS.map((item) => (
                      <Link
                        key={item.id}
                        href={`/industry/${item.id}`}
                        aria-current={activeIndustrySlug === item.id ? "page" : undefined}
                        onClick={() => setMobileNavOpen(false)}
                        className="min-h-11 px-3 py-2 rounded-xl text-xs text-muted-foreground hover:text-foreground hover:bg-secondary flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <span>{item.name}</span>
                        <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <Link
                href="/studi-kasus"
                aria-current={activePath === "/studi-kasus" ? "page" : undefined}
                onClick={() => setMobileNavOpen(false)}
                className="min-h-11 px-3 py-2.5 rounded-xl text-xs text-foreground hover:bg-secondary flex items-center transition-colors cursor-pointer"
              >
                Studi Kasus
              </Link>

              <Link
                href="/pricing"
                aria-current={activePath === "/pricing" ? "page" : undefined}
                onClick={() => setMobileNavOpen(false)}
                className="min-h-11 px-3 py-2.5 rounded-xl text-xs text-foreground hover:bg-secondary flex items-center transition-colors cursor-pointer"
              >
                Harga
              </Link>

              <Link
                href="/about-us"
                aria-current={activePath === "/about-us" ? "page" : undefined}
                onClick={() => setMobileNavOpen(false)}
                className="min-h-11 px-3 py-2.5 rounded-xl text-xs text-foreground hover:bg-secondary flex items-center transition-colors cursor-pointer"
              >
                Tentang Kami
              </Link>

              <div className="my-1 border-t border-border/60" />

              {!isAuthenticated || !user ? (
                <Link
                  href="/login"
                  onClick={() => setMobileNavOpen(false)}
                  className="min-h-11 px-3 py-2.5 rounded-xl text-xs text-muted-foreground hover:text-foreground hover:bg-secondary flex items-center transition-colors cursor-pointer"
                >
                  Masuk ke akun
                </Link>
              ) : (
                <>
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileNavOpen(false)}
                    className="min-h-11 px-3 py-2.5 rounded-xl text-xs text-foreground hover:bg-secondary flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <LayoutDashboard
                      className="h-3.5 w-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span>Dashboard</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="min-h-11 px-3 py-2.5 rounded-xl text-xs text-destructive hover:bg-destructive/10 flex items-center gap-2 text-left transition-colors cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Keluar</span>
                  </button>
                </>
              )}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
