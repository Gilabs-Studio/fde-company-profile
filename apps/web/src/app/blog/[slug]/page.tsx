import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  BLOG_SLUGS,
  type BlogSlug,
  type BlogStory,
  getBlogPostBySlug,
} from "@/features/blog";
import {
  countWords,
  parseFrontmatter,
  parseMarkdownBlocks,
} from "@/shared/lib/simpleMarkdown";
import { BlogDetailPage } from "@/routes/BlogDetailPage";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

interface BlogDetailRouteProps {
  params: Promise<{ slug: string }>;
}

function estimateReadingMinutes(wordCount: number): number {
  return Math.max(1, Math.round(wordCount / 200));
}

function loadBlogStory(slug: BlogSlug): BlogStory {
  const filePath = path.join(
    process.cwd(),
    "src",
    "content",
    "blog",
    `${slug}.md`
  );
  if (!fs.existsSync(filePath)) {
    throw new Error(
      `Berkas artikel blog Markdown tidak ditemukan untuk slug '${slug}' di '${filePath}'.`
    );
  }
  const raw = fs.readFileSync(filePath, "utf-8");
  const { body } = parseFrontmatter(raw);
  const blocks = parseMarkdownBlocks(body);
  const wordCount = countWords(body);
  const readingMinutes = estimateReadingMinutes(wordCount);
  return { blocks, wordCount, readingMinutes };
}

export function generateStaticParams() {
  return BLOG_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: BlogDetailRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) {
    return {
      title: "Artikel Tidak Ditemukan",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: post.metaTitle,
    description: post.metaDescription,
    keywords: [...post.keywords],
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: `${post.metaTitle} | GiLabs`,
      description: post.metaDescription,
      url: `/blog/${post.slug}`,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.author],
      images: [
        {
          url: post.coverImage,
          width: 1200,
          height: 628,
          alt: post.coverImageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${post.metaTitle} | GiLabs`,
      description: post.metaDescription,
      images: [post.coverImage],
    },
  };
}

export default async function BlogDetailRoute({
  params,
}: BlogDetailRouteProps) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) {
    notFound();
  }

  const story = loadBlogStory(post.slug);
  const canonicalUrl = `${SITE_URL}/blog/${post.slug}`;

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
          {
            "@type": "ListItem",
            position: 2,
            name: "Blog",
            item: `${SITE_URL}/blog`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: post.metaTitle,
            item: canonicalUrl,
          },
        ],
      },
      {
        "@type": "BlogPosting",
        "@id": `${canonicalUrl}#blogposting`,
        headline: post.title,
        description: post.metaDescription,
        image: post.coverImage.startsWith("http")
          ? post.coverImage
          : `${SITE_URL}${post.coverImage}`,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        wordCount: story.wordCount,
        inLanguage: "id-ID",
        keywords: post.keywords.join(", "),
        author: {
          "@type": "Organization",
          name: post.author,
          url: SITE_URL,
        },
        publisher: {
          "@id": `${SITE_URL}/#organization`,
        },
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": canonicalUrl,
        },
      },
      ...(post.faqs.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: post.faqs.map((faq) => ({
                "@type": "Question",
                name: faq.question,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: faq.answer,
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <BlogDetailPage post={post} story={story} />
    </>
  );
}
