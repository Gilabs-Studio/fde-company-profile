import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  INDUSTRY_SLUGS,
  getIndustryDetail,
  isValidIndustrySlug,
} from "@/features/landing";
import { IndustryPage } from "@/routes/IndustryPage";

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
    };
  }
  const detail = getIndustryDetail(slug);
  return {
    title: detail.metaTitle,
    description: detail.metaDescription,
    alternates: { canonical: `/industry/${detail.id}` },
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
  return <IndustryPage initialSlug={detail.id} />;
}
