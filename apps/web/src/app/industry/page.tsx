import type { Metadata } from "next";
import { getIndustryDetail, isValidIndustrySlug } from "@/features/landing";
import { IndustryPage } from "@/routes/IndustryPage";

export const metadata: Metadata = {
  title: "Pendekatan Per Industri",
  description:
    "Pendekatan sistem bisnis dan software GiLabs untuk F&B, Retail, Distribusi & Logistik, Jasa Profesional, Manufaktur, Pendidikan & Kesehatan, serta Properti & Konstruksi.",
  alternates: { canonical: "/industry" },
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

  return <IndustryPage initialSlug={detail.id} />;
}
