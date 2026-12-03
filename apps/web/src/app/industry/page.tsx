import type { Metadata } from "next";
import { LandingPlaceholderPage } from "@/routes/LandingPlaceholderPage";

export const metadata: Metadata = {
  title: "Industry",
  description: "Solusi software dan sistem bisnis GiLabs untuk berbagai industri.",
  alternates: { canonical: "/industry" },
};

export default function IndustryPage() {
  return <LandingPlaceholderPage activePath="/industry" title="Industry" />;
}
