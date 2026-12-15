"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Plus } from "lucide-react";
import { Link } from "@/i18n/routing";
import { MarkdownBlocks } from "@/shared/ui/markdown-blocks";
import type { BlogPostMeta, BlogStory } from "../types/blog.types";

export interface BlogDetailViewProps {
  header: React.ReactNode;
  post: BlogPostMeta;
  story: BlogStory;
  relatedPosts: ReadonlyArray<BlogPostMeta>;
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

export function BlogDetailView({
  header,
  post,
  story,
  relatedPosts,
}: BlogDetailViewProps) {
  const tocItems = story.blocks.filter(
    (block): block is { type: "h2"; text: string; id: string } =>
      block.type === "h2"
  );
  const visibleRelatedPosts = relatedPosts.slice(0, 3);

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
        {/* Clean Editorial Article Header */}
        <header className="max-w-3xl space-y-4 pb-8 border-b border-border">
          <div>
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 min-h-11 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-md"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Semua artikel</span>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
            <span className="text-foreground font-medium">
              {post.categoryLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span>{post.publishedAt}</span>
            <span aria-hidden="true">·</span>
            <span>{story.readingMinutes} menit baca</span>
            <span aria-hidden="true">·</span>
            <span>{post.author}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-normal tracking-tight text-foreground leading-tight">
            {post.title}
          </h1>

          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
            {post.summary}
          </p>
        </header>

        {/* 2-Column Familiar Editorial Body + Sticky Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_17rem] gap-10 lg:gap-14 items-start pt-8">
          {/* Left Main Reading Column */}
          <div className="min-w-0 max-w-3xl space-y-12">
            {post.coverImage && post.coverImage !== "/images/og-image.webp" ? (
              <figure className="space-y-2">
                <div className="overflow-hidden rounded-lg border border-border bg-surface-sunken">
                  <img
                    src={post.coverImage}
                    alt={post.coverImageAlt}
                    width={1280}
                    height={720}
                    fetchPriority="high"
                    decoding="async"
                    className="w-full aspect-video object-cover object-center"
                  />
                </div>
                {post.coverCaption ? (
                  <figcaption className="text-xs text-muted-foreground">
                    {post.coverCaption}
                  </figcaption>
                ) : null}
              </figure>
            ) : null}

            {/* Mobile-Only Collapsible TOC */}
            {tocItems.length >= 2 ? (
              <details className="lg:hidden group mahasiswa-faq-item border-b border-border pb-2">
                <summary className="faq-summary min-h-11 py-3 flex items-center justify-between gap-4 text-sm font-medium text-foreground cursor-pointer hover:text-foreground/85 transition-colors focus-visible:outline-2 focus-visible:outline-focus-ring rounded-md">
                  <span>Daftar isi ({tocItems.length} bagian)</span>
                  <Plus
                    className="faq-plus h-4 w-4 text-muted-foreground shrink-0"
                    aria-hidden="true"
                  />
                </summary>
                <nav aria-label="Daftar isi artikel" className="pb-4 pt-1">
                  <ol className="space-y-1">
                    {tocItems.map((item, idx) => (
                      <li key={item.id}>
                        <a
                          href={`#${item.id}`}
                          className="min-h-11 py-1.5 flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-md"
                        >
                          <span className="tabular-nums text-xs">
                            {idx + 1}.
                          </span>
                          <span>{item.text}</span>
                        </a>
                      </li>
                    ))}
                  </ol>
                </nav>
              </details>
            ) : null}

            {/* Article Prose, Tables, Callouts, & Flow Diagrams */}
            <article className="space-y-6">
              <MarkdownBlocks blocks={story.blocks} />
            </article>

            {/* Primary Conversion Block -> Direct to /signup */}
            <section
              aria-labelledby="blog-detail-signup-heading"
              className="border-t border-b border-border py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
            >
              <div className="space-y-1.5 max-w-lg">
                <h2
                  id="blog-detail-signup-heading"
                  className="text-xl font-normal tracking-tight text-foreground"
                >
                  Langganan GiLabs sudah termasuk tim FDE.
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Daftar sekarang untuk mulai membangun software bisnis Anda
                  secara bertahap mulai Rp4.500.000/bulan dengan 100%
                  kepemilikan kode.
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
              </div>
            </section>

            {/* Related Services & Tools */}
            {post.relatedLinks.length > 0 ? (
              <section
                aria-labelledby="blog-related-services-heading"
                className="space-y-4"
              >
                <h2
                  id="blog-related-services-heading"
                  className="text-lg font-medium tracking-tight text-foreground"
                >
                  Halaman terkait
                </h2>

                <div className="divide-y divide-border border-t border-b border-border">
                  {post.relatedLinks.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="group flex items-start justify-between gap-4 min-h-11 py-4 hover:bg-surface-raised/50 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="text-sm font-medium text-foreground group-hover:underline underline-offset-4">
                          {item.label}
                        </div>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                      <ArrowUpRight
                        className="h-4 w-4 text-muted-foreground group-hover:text-foreground shrink-0 mt-0.5 transition-colors"
                        aria-hidden="true"
                      />
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            {/* Native Details FAQ */}
            {post.faqs.length > 0 ? (
              <section
                aria-labelledby="blog-detail-faq-heading"
                className="space-y-4"
              >
                <h2
                  id="blog-detail-faq-heading"
                  className="text-lg font-medium tracking-tight text-foreground"
                >
                  Pertanyaan yang sering diajukan
                </h2>

                <div className="divide-y divide-border border-t border-b border-border">
                  {post.faqs.map((item) => (
                    <details
                      key={item.question}
                      className="group mahasiswa-faq-item"
                    >
                      <summary className="faq-summary min-h-11 py-4 flex items-center justify-between gap-4 text-sm font-medium text-foreground cursor-pointer hover:text-foreground/85 transition-colors focus-visible:outline-2 focus-visible:outline-focus-ring rounded-md">
                        <span>{item.question}</span>
                        <Plus
                          className="faq-plus h-4 w-4 text-muted-foreground shrink-0"
                          aria-hidden="true"
                        />
                      </summary>
                      <p className="pb-4 pr-6 text-sm text-muted-foreground leading-relaxed">
                        {item.answer}
                      </p>
                    </details>
                  ))}
                </div>
              </section>
            ) : null}

            {/* Related Articles */}
            {visibleRelatedPosts.length > 0 ? (
              <section
                aria-labelledby="blog-related-posts-heading"
                className="space-y-4"
              >
                <h2
                  id="blog-related-posts-heading"
                  className="text-lg font-medium tracking-tight text-foreground"
                >
                  Bacaan selanjutnya
                </h2>

                <div className="divide-y divide-border border-t border-b border-border">
                  {visibleRelatedPosts.map((related) => (
                    <Link
                      key={related.slug}
                      href={`/blog/${related.slug}`}
                      className="group flex items-start justify-between gap-4 min-h-11 py-4 hover:bg-surface-raised/50 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="text-sm font-medium text-foreground group-hover:underline underline-offset-4">
                          {related.title}
                        </div>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                          {related.summary}
                        </p>
                      </div>
                      <ArrowRight
                        className="h-4 w-4 text-muted-foreground group-hover:text-foreground shrink-0 mt-0.5 transition-colors"
                        aria-hidden="true"
                      />
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}
          </div>

          {/* Right Sticky Editorial Sidebar */}
          <aside
            aria-label="Navigasi artikel dan aksi cepat"
            className="hidden lg:block lg:sticky lg:top-24 space-y-8"
          >
            {tocItems.length >= 2 ? (
              <nav
                aria-label="Daftar isi"
                className="border-t border-border pt-4 space-y-3"
              >
                <p className="text-xs font-medium text-foreground">
                  Daftar isi
                </p>
                <ol className="space-y-2">
                  {tocItems.map((item, idx) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        className="flex items-start gap-2 text-xs text-muted-foreground hover:text-foreground leading-relaxed transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-md"
                      >
                        <span className="tabular-nums shrink-0">
                          {idx + 1}.
                        </span>
                        <span>{item.text}</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            ) : null}

            <div className="border-t border-border pt-5 space-y-3">
              <p className="text-sm font-medium text-foreground">
                Mulai bersama tim FDE GiLabs
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Langganan bulanan mulai Rp4,5jt/bln sudah termasuk FDE, estimasi
                1-7 hari kerja per tugas*, dan 100% kode milik Anda.
              </p>
              <div className="flex flex-col gap-2 pt-1">
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center gap-2 min-h-11 w-full px-4 py-2.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary-hover text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
                >
                  <span>Daftar Sekarang</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </Link>
                <Link
                  href="/kalkulator-biaya-software"
                  className="inline-flex items-center justify-center min-h-11 w-full px-4 py-2.5 rounded-lg border border-border text-xs text-foreground hover:bg-surface-raised transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring"
                >
                  Hitung Estimasi Biaya
                </Link>
              </div>
            </div>
          </aside>
        </div>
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
              className="inline-flex items-center min-h-11 hover:text-foreground transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-focus-ring rounded-md"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </footer>
    </div>
  );
}
