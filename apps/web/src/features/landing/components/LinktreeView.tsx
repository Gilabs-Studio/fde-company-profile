"use client";

import * as React from "react";
import {
  ArrowUpRight,
  Building2,
  Check,
  Code2,
  Globe,
  Layers,
  MessageCircle,
  Share2,
} from "lucide-react";
import { Link } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import { ProgressiveImage } from "@/shared/ui/progressive-image";
import type { LinktreeIconKind, LinktreeLinkItem, LinktreePageState } from "../types/landing.types";
import {
  LINKTREE_FEATURED_LINK,
  LINKTREE_LINKS,
  LINKTREE_PROFILE,
  LINKTREE_SOCIALS,
} from "../utils/linktree.data";
import { LandingBrandLogo } from "./LandingBrandLogo";

export interface LinktreeViewProps {
  state: LinktreePageState;
}

function LinktreeIcon({ kind, className }: { kind: LinktreeIconKind; className?: string }) {
  switch (kind) {
    case "whatsapp":
      return <MessageCircle className={className} aria-hidden="true" />;
    case "growgi":
      return <Layers className={className} aria-hidden="true" />;
    case "salesview":
      return <Building2 className={className} aria-hidden="true" />;
    case "gilabs":
      return <Globe className={className} aria-hidden="true" />;
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      );
    case "tiktok":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
        </svg>
      );
    case "linkedin":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
          <rect width="4" height="12" x="2" y="9" />
          <circle cx="4" cy="4" r="2" />
        </svg>
      );
    default:
      return <Code2 className={className} aria-hidden="true" />;
  }
}

function LinkDestinationWrapper({
  href,
  external,
  className,
  children,
}: {
  href: string;
  external: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

function LinktreeVisualCard({ item }: { item: LinktreeLinkItem }) {
  return (
    <LinkDestinationWrapper
      href={item.href}
      external={item.external}
      className="group block rounded-2xl border border-border bg-background/80 overflow-hidden hover:border-foreground/30 transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
    >
      <article className="flex flex-col">
        {item.imageSrc && (
          <div className="relative aspect-video w-full overflow-hidden bg-muted">
            <ProgressiveImage
              src={item.imageSrc}
              alt={item.imageAlt ?? item.title}
              width={960}
              height={540}
              decoding="async"
              wrapperClassName="w-full h-full"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
        )}
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="min-w-0 text-left">
            <h2 className="text-sm font-medium text-foreground leading-snug">
              {item.title}
            </h2>
            {item.subtitle && (
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                {item.subtitle}
              </p>
            )}
          </div>
          <ArrowUpRight
            className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </div>
      </article>
    </LinkDestinationWrapper>
  );
}

function LinktreeListCard({ item }: { item: LinktreeLinkItem }) {
  if (item.imageSrc) {
    return (
      <li>
        <LinktreeVisualCard item={item} />
      </li>
    );
  }

  const isWhatsapp = item.id === "whatsapp-cta";

  return (
    <li>
      <LinkDestinationWrapper
        href={item.href}
        external={item.external}
        className={cn(
          "group block rounded-2xl transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
          isWhatsapp
            ? "mahasiswa-pill-shadow bg-success text-primary-foreground hover:bg-primary-hover"
            : "threads-container-raised hover:border-foreground/30 hover:bg-surface-raised/90"
        )}
      >
        <article className="min-h-14 px-4 py-3.5 flex items-center gap-3.5">
          <span
            className={cn(
              "h-10 w-10 rounded-xl shrink-0 inline-flex items-center justify-center border",
              isWhatsapp
                ? "border-primary-foreground/20 bg-foreground text-primary-foreground"
                : "border-border bg-background/70 text-foreground"
            )}
          >
            <LinktreeIcon kind={item.icon} className="h-4.5 w-4.5" />
          </span>

          <div className="min-w-0 flex-1 text-left">
            <h2
              className={cn(
                "text-sm font-medium leading-snug",
                isWhatsapp ? "text-primary-foreground" : "text-foreground"
              )}
            >
              {item.title}
            </h2>
            {item.subtitle && (
              <p
                className={cn(
                  "mt-0.5 text-xs leading-relaxed",
                  isWhatsapp ? "text-primary-foreground/85" : "text-muted-foreground"
                )}
              >
                {item.subtitle}
              </p>
            )}
          </div>

          <ArrowUpRight
            className={cn(
              "h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5",
              isWhatsapp ? "text-primary-foreground/85" : "text-muted-foreground group-hover:text-foreground"
            )}
            aria-hidden="true"
          />
        </article>
      </LinkDestinationWrapper>
    </li>
  );
}

/**
 * Linktree-style hub page (`/linktree`) styled with the `/mahasiswa` ambient gradient,
 * semantic tokens, and raised thread cards.
 */
export function LinktreeView({ state }: LinktreeViewProps) {
  return (
    <div className="relative min-h-svh bg-background text-foreground flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-primary-foreground focus:text-xs focus:font-medium"
      >
        Langsung ke konten utama
      </a>

      {/* Soft ambient semantic gradient wash matching /mahasiswa */}
      <div className="mahasiswa-ambient-bg fixed inset-0 pointer-events-none z-0" aria-hidden="true" />

      <main
        id="main-content"
        tabIndex={-1}
        className="relative z-10 flex-1 w-full max-w-lg mx-auto px-4 sm:px-6 py-8 sm:py-12 flex flex-col gap-6"
      >
        {/* Centered Linktree Card Shell */}
        <div className="threads-container-raised p-5 sm:p-7 flex flex-col gap-6">
          {/* Top Bar: Brand mark (left) & Share button (right) */}
          <header className="flex items-center justify-between gap-3">
            <Link
              href="/"
              aria-label="Beranda GiLabs"
              className="inline-flex items-center min-h-11 px-3 cursor-pointer"
            >
              <LandingBrandLogo className="h-4" />
            </Link>

            <button
              type="button"
              onClick={state.handleShare}
              aria-label={state.copied ? "Tautan disalin" : "Bagikan halaman ini"}
              className="inline-flex items-center justify-center gap-1.5 min-h-11 min-w-11 px-3 rounded-full border border-border bg-background/70 text-foreground hover:bg-background transition-colors cursor-pointer text-xs font-medium"
            >
              {state.copied ? (
                <>
                  <Check className="h-4 w-4 text-success" aria-hidden="true" />
                  <span>Disalin</span>
                </>
              ) : (
                <Share2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </header>

          <p className="sr-only" role="status" aria-live="polite">
            {state.shareStatusText}
          </p>

          {/* Profile Header */}
          <section aria-labelledby="linktree-profile-heading" className="flex flex-col items-center text-center gap-3">
            <div className="w-20 h-20 rounded-full border border-border bg-background overflow-hidden">
              <ProgressiveImage
                src={LINKTREE_PROFILE.avatarSrc}
                alt={LINKTREE_PROFILE.avatarAlt}
                width={256}
                height={256}
                decoding="async"
                wrapperClassName="w-full h-full"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-1">
              <h1
                id="linktree-profile-heading"
                className="text-2xl sm:text-3xl font-normal tracking-tight text-foreground"
              >
                @gilabs<span className="mahasiswa-text-highlight">.id</span>
              </h1>
              <p className="text-sm font-medium text-foreground/90">
                {LINKTREE_PROFILE.tagline}
              </p>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-sm leading-relaxed">
                {LINKTREE_PROFILE.bio}
              </p>
            </div>

            {/* Social Icon Row */}
            <nav aria-label="Media sosial dan kontak cepat GiLabs" className="pt-1">
              <ul className="flex flex-wrap items-center justify-center gap-2">
                {LINKTREE_SOCIALS.map((social) => (
                  <li key={social.id}>
                    <LinkDestinationWrapper
                      href={social.href}
                      external={social.external}
                      className="inline-flex items-center justify-center min-h-11 min-w-11 rounded-full border border-border bg-background/70 text-foreground hover:bg-background hover:border-foreground/30 transition-colors cursor-pointer"
                    >
                      <span className="sr-only">{social.label}</span>
                      <LinktreeIcon kind={social.icon} className="h-4.5 w-4.5" />
                    </LinkDestinationWrapper>
                  </li>
                ))}
              </ul>
            </nav>
          </section>

          {/* Featured Hero Card (gilabs.id FDE, DaaS, Custom Software) */}
          <LinktreeVisualCard item={LINKTREE_FEATURED_LINK} />

          {/* Stacked Link Cards */}
          <section aria-label="Daftar tautan GiLabs">
            <ul className="flex flex-col gap-3">
              {LINKTREE_LINKS.map((item) => (
                <LinktreeListCard key={item.id} item={item} />
              ))}
            </ul>
          </section>
        </div>

        {/* Minimal Footer */}
        <footer className="py-2 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground px-1">
          <span>PT Griya Innovations Labs</span>
          <div className="flex items-center gap-4">
            <Link href="/" className="hover:text-foreground transition-colors cursor-pointer">
              gilabs.id
            </Link>
            <Link href="/mahasiswa" className="hover:text-foreground transition-colors cursor-pointer">
              Paket Mahasiswa
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
