import type { Metadata } from "next";
import {
  INDUSTRY_SHOWCASE_ITEMS,
  getIndustryDetail,
  isValidIndustrySlug,
} from "@/features/landing";
import { IndustryPage } from "@/routes/IndustryPage";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

export const metadata: Metadata = {
  title: "Pendekatan Per Industri",
  description:
    "Pendekatan sistem bisnis dan software GiLabs untuk F&B, Retail, Distribusi & Logistik, Jasa Profesional, Manufaktur, Pendidikan & Kesehatan, serta Properti & Konstruksi.",
  alternates: { canonical: "/industry" },
  openGraph: {
    title: "Pendekatan Per Industri | GiLabs - PT Griya Innovations Labs",
    description:
      "Pendekatan sistem bisnis dan software GiLabs untuk F&B, Retail, Distribusi & Logistik, Jasa Profesional, Manufaktur, Pendidikan & Kesehatan, serta Properti & Konstruksi.",
    url: "/industry",
  },
  twitter: {
    title: "Pendekatan Per Industri | GiLabs - PT Griya Innovations Labs",
    description:
      "Solusi software bisnis milik penuh untuk berbagai industri di Indonesia.",
  },
};

const INDUSTRY_INDEX_STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Industri", item: `${SITE_URL}/industry` },
      ],
    },
    {
      "@type": "CollectionPage",
      "@id": `${SITE_URL}/industry#collection`,
      url: `${SITE_URL}/industry`,
      name: "Pendekatan Software Per Industri GiLabs",
      inLanguage: "id-ID",
      mainEntity: {
        "@type": "ItemList",
        itemListElement: INDUSTRY_SHOWCASE_ITEMS.map((item, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: item.name,
          url: `${SITE_URL}/industry/${item.id}`,
        })),
      },
    },
  ],
};

interface IndustryIndexPageProps {
  searchParams?: Promise<{ sektor?: string }>;
}

export default async function IndustryIndexPage({
  searchParams,
}: IndustryIndexPageProps) {
  const resolved = searchParams ? await searchParams : undefined;
  const sektor = resolved?.sektor;
  const slug = sektor && isValidIndustrySlug(sektor) ? sektor : "fnb";
  const detail = getIndustryDetail(slug);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(INDUSTRY_INDEX_STRUCTURED_DATA),
        }}
      />
      <IndustryPage initialSlug={detail.id} />
    </>
  );
}
