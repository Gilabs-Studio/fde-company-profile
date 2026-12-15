"use client";

import * as React from "react";
import { ArrowRight, ArrowUpRight, Search } from "lucide-react";
import { Link } from "@/i18n/routing";
import { cn } from "@/shared/lib/cn";
import type { BlogCategory, BlogIndexState } from "../types/blog.types";

export interface BlogIndexViewProps {
  header: React.ReactNode;
  state: BlogIndexState;
  categories: ReadonlyArray<{ id: BlogCategory; label: string }>;
}

const FOOTER_LINKS = [
  { href: "/daas-indonesia", label: "DaaS Indonesia" },
  { href: "/fde-indonesia", label: "FDE Indonesia" },
  { href: "/kalkulator-biaya-software", label: "Kalkulator Biaya" },
  { href: "/blog", label: "Blog" },
  { href: "/studi-kasus", label: "Studi Kasus" },
  { href: "/pricing", label: "Harga" },
  { href: "/terms", label: "Syarat & Ketentuan" },
  { href: "/privacy", label: "Kebijakan Privasi" },
] as const;

export function BlogIndexView({
  header,
  state,
  categories,
}: BlogIndexViewProps) {
  const {
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    filteredPosts,
  } = state;

  const isFiltering =
    selectedCategory !== "all" || searchQuery.trim().length > 0;
  const featuredLead = !isFiltering ? filteredPosts[0] : undefined;
  const featuredSide = !isFiltering ? filteredPosts.slice(1, 4) : [];

  return (
    <div className="min-h-svh bg-background text-foreground flex flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-primary focus:text-primary-foreground focus:text-xs focus:font-medium"
      >
        Langsung ke konten utama
      </a>

      {header}

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 pt-28 pb-20"
      >
        {/* Top Editorial Header + Segmented Category Tabs */}
        <section
          aria-labelledby="blog-index-heading"
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8"
        >
          <div className="space-y-2 max-w-2xl">
            <h1
              id="blog-index-heading"
              className="text-4xl sm:text-5xl font-normal tracking-tight text-foreground"
            >
              Blog GiLabs
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Panduan praktis dari lapangan tentang Forward Deployed Engineer
              (FDE), Developer as a Service, dan sistem bisnis di Indonesia.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter kategori artikel"
            className="inline-flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-lg border border-border bg-surface-raised self-start md:self-auto shrink-0"
          >
            {categories.map((category) => {
              const isActive = selectedCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setSelectedCategory(category.id)}
                  aria-pressed={isActive}
                  className={cn(
                    "min-h-11 sm:min-h-9 px-3.5 py-1.5 rounded-md text-xs sm:text-sm whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring",
                    isActive
                      ? "bg-primary text-primary-foreground font-medium"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {category.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Latest Editorial Showcase (only on unfiltered view) */}
        {featuredLead ? (
          <section
            aria-labelledby="blog-latest-heading"
            className="pt-6 pb-14"
          >
            <div className="flex items-center justify-between gap-4 pb-6 text-xs text-muted-foreground">
              <h2
                id="blog-latest-heading"
                className="font-medium text-foreground"
              >
                Artikel terbaru
              </h2>
              <span className="tabular-nums">{featuredLead.publishedAt}</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
              {/* Primary Lead Article */}
              <article className="lg:col-span-7 flex flex-col justify-between gap-6 border-t border-border pt-5">
                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="text-foreground font-medium">
                      {featuredLead.categoryLabel}
                    </span>
                    <span className="tabular-nums">
                      {featuredLead.publishedAt}
                    </span>
                  </div>

                  {featuredLead.coverImage ? (
                    <Link
                      href={`/blog/${featuredLead.slug}`}
                      className="block overflow-hidden rounded-lg border border-border bg-surface-sunken cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
                    >
                      <img
                        src={featuredLead.coverImage}
                        alt={featuredLead.coverImageAlt}
                        width={1280}
                        height={720}
                        fetchPriority="high"
                        decoding="async"
                        className="w-full aspect-video object-cover object-center"
                      />
                    </Link>
                  ) : null}

                  <h3 className="text-2xl sm:text-3xl font-normal tracking-tight text-foreground leading-snug">
                    <Link
                      href={`/blog/${featuredLead.slug}`}
                      className="hover:underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-md"
                    >
                      {featuredLead.title}
                    </Link>
                  </h3>

                  <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-xl">
                    {featuredLead.summary}
                  </p>
                </div>

                <div>
                  <Link
                    href={`/blog/${featuredLead.slug}`}
                    className="inline-flex items-center gap-1.5 min-h-11 text-sm font-medium text-foreground hover:text-muted-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-md"
                  >
                    <span>Baca panduan lengkap</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </article>

              {/* Side Editorial Column */}
              <div className="lg:col-span-5 divide-y divide-border border-t border-border">
                {featuredSide.map((post) => (
                  <article key={post.slug} className="py-5 first:pt-5 space-y-2">
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="text-foreground font-medium">
                        {post.categoryLabel}
                      </span>
                      <span className="tabular-nums">{post.publishedAt}</span>
                    </div>
                    <h3 className="text-base sm:text-lg font-medium tracking-tight text-foreground leading-snug">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="hover:underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-md"
                      >
                        {post.title}
                      </Link>
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
                      {post.summary}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {/* All Articles Directory Table (Jakob's Law Editorial Index) */}
        <section
          aria-labelledby="blog-directory-heading"
          className="pt-6 pb-16 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-baseline gap-3">
              <h2
                id="blog-directory-heading"
                className="text-base font-medium text-foreground"
              >
                Semua artikel
              </h2>
              <span className="text-xs text-muted-foreground tabular-nums">
                {filteredPosts.length} artikel
              </span>
            </div>

            <div className="relative w-full sm:w-72">
              <label htmlFor="blog-search-input" className="sr-only">
                Cari artikel
              </label>
              <Search
                className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="blog-search-input"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Cari topik atau judul..."
                className="w-full min-h-11 pl-10 pr-3.5 py-2 rounded-lg border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-focus-ring"
              />
            </div>
          </div>

          {filteredPosts.length === 0 ? (
            <div className="border-t border-b border-border py-12 text-center space-y-3">
              <p className="text-sm text-muted-foreground">
                Tidak ada artikel yang cocok dengan filter atau kata kunci Anda.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("all");
                  setSearchQuery("");
                }}
                className="inline-flex items-center justify-center min-h-11 px-4 py-2 rounded-lg border border-border text-sm text-foreground hover:bg-surface-raised transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                Tampilkan semua artikel
              </button>
            </div>
          ) : (
            <div className="border-t border-border">
              {/* Desktop Column Header */}
              <div
                aria-hidden="true"
                className="hidden md:grid md:grid-cols-12 gap-6 py-3 border-b border-border text-xs font-medium text-muted-foreground"
              >
                <div className="col-span-4">Judul</div>
                <div className="col-span-5">Ringkasan</div>
                <div className="col-span-2">Kategori</div>
                <div className="col-span-1 text-right">Tanggal</div>
              </div>

              <div className="divide-y divide-border border-b border-border">
                {filteredPosts.map((post) => (
                  <Link
                    key={post.slug}
                    href={`/blog/${post.slug}`}
                    className="group grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 py-5 md:py-4 items-baseline hover:bg-surface-raised/60 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
                  >
                    <div className="md:col-span-4 text-sm font-medium text-foreground group-hover:underline underline-offset-4 leading-snug">
                      {post.title}
                    </div>
                    <div className="md:col-span-5 text-sm text-muted-foreground leading-relaxed line-clamp-2">
                      {post.summary}
                    </div>
                    <div className="md:col-span-2 text-xs text-muted-foreground">
                      {post.categoryLabel}
                    </div>
                    <div className="md:col-span-1 md:text-right text-xs text-muted-foreground tabular-nums">
                      {post.publishedAt}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Clean Conversion Strip -> Direct to /signup */}
        <section
          aria-labelledby="blog-cta-heading"
          className="border-t border-border pt-10 flex flex-col md:flex-row md:items-center justify-between gap-6"
        >
          <div className="space-y-1.5 max-w-xl">
            <h2
              id="blog-cta-heading"
              className="text-xl sm:text-2xl font-normal tracking-tight text-foreground"
            >
              Siap bekerja langsung bersama tim FDE GiLabs?
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Satu langganan sudah mencakup layanan Forward Deployed Engineer
              dan pengembangan software bisnis mulai Rp4.500.000/bulan. 100%
              source code milik Anda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/signup"
              className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary-hover text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              <span>Daftar Sekarang</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              href="/kalkulator-biaya-software"
              className="inline-flex items-center justify-center gap-1.5 min-h-11 px-4 py-2.5 rounded-lg border border-border text-sm text-foreground hover:bg-surface-raised transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              <span>Hitung Estimasi Biaya</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="py-8 max-w-6xl mx-auto px-5 sm:px-8 w-full flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-4 border-t border-border">
        <Link
          href="/"
          className="inline-flex items-center min-h-11 font-medium text-foreground hover:text-muted-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-md"
        >
          GiLabs · PT Griya Innovations Labs
        </Link>
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
          {FOOTER_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.href === "/blog" ? "page" : undefined}
              className={cn(
                "inline-flex items-center min-h-11 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-md",
                item.href === "/blog"
                  ? "text-foreground"
                  : "hover:text-foreground"
              )}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </footer>
    </div>
  );
}
