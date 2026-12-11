import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  CASE_STUDY_SLUGS,
  getCaseStudyBySlug,
  isValidCaseStudySlug,
} from "@/features/landing";
import { CaseStudyDetailPage } from "@/routes/CaseStudyDetailPage";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

interface CaseStudyDetailRouteProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return CASE_STUDY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: CaseStudyDetailRouteProps): Promise<Metadata> {
  const { slug } = await params;
  if (!isValidCaseStudySlug(slug)) {
    return {
      title: "Studi Kasus Tidak Ditemukan",
      robots: { index: false, follow: false },
    };
  }
  const study = getCaseStudyBySlug(slug);
  const heroShot = study.screenshots[0];

  return {
    title: study.metaTitle,
    description: study.metaDescription,
    keywords: [...study.keywords],
    alternates: { canonical: `/studi-kasus/${study.slug}` },
    openGraph: {
      type: "article",
      title: `${study.metaTitle} | GiLabs`,
      description: study.metaDescription,
      url: `/studi-kasus/${study.slug}`,
      publishedTime: study.publishedAt,
      modifiedTime: study.updatedAt,
      authors: ["Tim Engineering GiLabs"],
      images: [
        {
          url: heroShot.src,
          alt: heroShot.alt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${study.metaTitle} | GiLabs`,
      description: study.metaDescription,
      images: [heroShot.src],
    },
  };
}

export default async function CaseStudyDetailRoute({
  params,
}: CaseStudyDetailRouteProps) {
  const { slug } = await params;
  if (!isValidCaseStudySlug(slug)) {
    notFound();
  }
  const study = getCaseStudyBySlug(slug);
  const canonicalUrl = `${SITE_URL}/studi-kasus/${study.slug}`;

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
            name: "Studi Kasus",
            item: `${SITE_URL}/studi-kasus`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: study.shortTitle,
            item: canonicalUrl,
          },
        ],
      },
      {
        "@type": "Article",
        "@id": `${canonicalUrl}#article`,
        headline: study.title,
        description: study.metaDescription,
        image: study.screenshots.map((shot) => `${SITE_URL}${shot.src}`),
        datePublished: study.publishedAt,
        dateModified: study.updatedAt,
        inLanguage: "id-ID",
        keywords: study.keywords.join(", "),
        author: {
          "@type": "Organization",
          name: "Tim Engineering GiLabs",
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
      ...(study.faqs.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: study.faqs.map((faq) => ({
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
      <CaseStudyDetailPage slug={study.slug} />
    </>
  );
}
