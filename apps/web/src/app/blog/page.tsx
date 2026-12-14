import type { Metadata } from "next";
import { BLOG_POSTS } from "@/features/blog";
import { BlogIndexPage } from "@/routes/BlogIndexPage";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

const BLOG_INDEX_DESCRIPTION =
  "Panduan praktis Forward Deployed Engineer, perbandingan software house, dan strategi membangun sistem operasional bisnis di Indonesia bersama GiLabs.";

export const metadata: Metadata = {
  title: "Blog Engineering & Sistem Bisnis Indonesia",
  description: BLOG_INDEX_DESCRIPTION,
  alternates: { canonical: "/blog" },
  openGraph: {
    type: "website",
    title: "Blog Engineering & Sistem Bisnis Indonesia | GiLabs",
    description: BLOG_INDEX_DESCRIPTION,
    url: "/blog",
    images: [
      {
        url: "/images/og-image.webp",
        width: 1200,
        height: 628,
        alt: "Blog Engineering & Sistem Bisnis Indonesia GiLabs",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Blog Engineering & Sistem Bisnis Indonesia | GiLabs",
    description: BLOG_INDEX_DESCRIPTION,
    images: ["/images/og-image.webp"],
  },
};

const BLOG_INDEX_STRUCTURED_DATA = {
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
      ],
    },
    {
      "@type": "CollectionPage",
      "@id": `${SITE_URL}/blog#collection`,
      url: `${SITE_URL}/blog`,
      name: "Blog Engineering & Sistem Bisnis Indonesia GiLabs",
      description: BLOG_INDEX_DESCRIPTION,
      inLanguage: "id-ID",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#organization` },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: BLOG_POSTS.map((post, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: post.title,
          url: `${SITE_URL}/blog/${post.slug}`,
        })),
      },
    },
  ],
};

export default function BlogIndexRoute() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(BLOG_INDEX_STRUCTURED_DATA),
        }}
      />
      <BlogIndexPage />
    </>
  );
}
