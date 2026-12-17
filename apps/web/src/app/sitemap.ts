import type { MetadataRoute } from "next";
import { BLOG_POSTS } from "@/features/blog";
import {
  ABOUT_US_CONTENT,
  CASE_STUDIES,
  INDUSTRY_SLUGS,
  getIndustryDetail,
} from "@/features/landing";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-12-17");

  return [
    {
      url: SITE_URL,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
      images: [
        `${SITE_URL}/images/hero-video-frame.webp`,
        `${SITE_URL}/logo-gilabs.png`,
      ],
    },
    {
      url: `${SITE_URL}/daas-indonesia`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.95,
      images: [`${SITE_URL}/images/og-image.webp`],
    },
    {
      url: `${SITE_URL}/fde-indonesia`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.95,
      images: [`${SITE_URL}/images/og-image.webp`],
    },
    {
      url: `${SITE_URL}/kalkulator-biaya-software`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.95,
      images: [`${SITE_URL}/images/og-image.webp`],
    },
    {
      url: `${SITE_URL}/blog`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
      images: [`${SITE_URL}/images/og-image.webp`],
    },
    ...BLOG_POSTS.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: new Date(post.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.85,
      images: [
        post.coverImage.startsWith("http")
          ? post.coverImage
          : `${SITE_URL}${post.coverImage}`,
      ],
    })),
    {
      url: `${SITE_URL}/cara-kerja`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
      images: [`${SITE_URL}/images/og-image.webp`],
    },
    {
      url: `${SITE_URL}/about-us`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.85,
      images: [`${SITE_URL}${ABOUT_US_CONTENT.hero.imageSrc}`],
    },
    {
      url: `${SITE_URL}/industry`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
      images: [`${SITE_URL}/images/og-image.webp`],
    },
    ...INDUSTRY_SLUGS.map((slug) => {
      const detail = getIndustryDetail(slug);
      return {
        url: `${SITE_URL}/industry/${slug}`,
        lastModified,
        changeFrequency: "weekly" as const,
        priority: 0.85,
        images: [
          `${SITE_URL}${detail.heroImageSrc}`,
          `${SITE_URL}${detail.showcaseImageSrc}`,
        ],
      };
    }),
    {
      url: `${SITE_URL}/studi-kasus`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
      images: [`${SITE_URL}/images/case-studies/salesview-erp/banner.webp`],
    },
    ...CASE_STUDIES.map((study) => ({
      url: `${SITE_URL}/studi-kasus/${study.slug}`,
      lastModified: new Date(study.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.85,
      images: study.screenshots.map((shot) => `${SITE_URL}${shot.src}`),
    })),
    {
      url: `${SITE_URL}/pricing`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
      images: [`${SITE_URL}/images/og-image.webp`],
    },
    {
      url: `${SITE_URL}/mahasiswa`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.85,
      images: [`${SITE_URL}/images/mahasiswa-og.webp`],
    },
    {
      url: `${SITE_URL}/linktree`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.85,
      images: [`${SITE_URL}/images/og-image.webp`],
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];
}
