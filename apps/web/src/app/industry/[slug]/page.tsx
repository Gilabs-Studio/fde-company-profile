import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  INDUSTRY_SLUGS,
  getIndustryDetail,
  isValidIndustrySlug,
} from "@/features/landing";
import { IndustryPage } from "@/routes/IndustryPage";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

interface IndustryDetailRouteProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return INDUSTRY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: IndustryDetailRouteProps): Promise<Metadata> {
  const { slug } = await params;
  if (!isValidIndustrySlug(slug)) {
    return {
      title: "Industri Tidak Ditemukan",
      robots: { index: false, follow: false },
    };
  }
  const detail = getIndustryDetail(slug);
  return {
    title: detail.metaTitle,
    description: detail.metaDescription,
    alternates: { canonical: `/industry/${detail.id}` },
    openGraph: {
      title: `${detail.metaTitle} | GiLabs - PT Griya Innovations Labs`,
      description: detail.metaDescription,
      url: `/industry/${detail.id}`,
      images: [
        {
          url: detail.heroImageSrc,
          alt: detail.heroImageAlt,
        },
      ],
    },
    twitter: {
      title: `${detail.metaTitle} | GiLabs - PT Griya Innovations Labs`,
      description: detail.metaDescription,
      images: [detail.heroImageSrc],
    },
  };
}

export default async function IndustryDetailRoute({
  params,
}: IndustryDetailRouteProps) {
  const { slug } = await params;
  if (!isValidIndustrySlug(slug)) {
    notFound();
  }
  const detail = getIndustryDetail(slug);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Industri", item: `${SITE_URL}/industry` },
          {
            "@type": "ListItem",
            position: 3,
            name: detail.name,
            item: `${SITE_URL}/industry/${detail.id}`,
          },
        ],
      },
      {
        "@type": "Service",
        name: detail.metaTitle,
        serviceType: `Pengembangan Software Industri ${detail.name}`,
        description: detail.metaDescription,
        provider: {
          "@id": `${SITE_URL}/#organization`,
        },
        areaServed: {
          "@type": "Country",
          name: "Indonesia",
        },
        url: `${SITE_URL}/industry/${detail.id}`,
      },
      ...(detail.faqs.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: detail.faqs.map((faq) => ({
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
      <IndustryPage initialSlug={detail.id} />
    </>
  );
}
