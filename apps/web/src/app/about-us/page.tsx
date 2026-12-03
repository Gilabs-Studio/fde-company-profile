import type { Metadata } from "next";
import { LandingPlaceholderPage } from "@/routes/LandingPlaceholderPage";

export const metadata: Metadata = {
  title: "About Us",
  description: "Tentang GiLabs - PT Griya Innovations Labs.",
  alternates: { canonical: "/about-us" },
};

export default function AboutUsPage() {
  return <LandingPlaceholderPage activePath="/about-us" title="About Us" />;
}
