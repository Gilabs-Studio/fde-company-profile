import type { Metadata } from "next";
import { LandingPlaceholderPage } from "@/routes/LandingPlaceholderPage";

export const metadata: Metadata = {
  title: "Cara Kerja",
  description: "Bagaimana tim forward-deployed engineering GiLabs bekerja membangun sistem bisnis Anda.",
  alternates: { canonical: "/cara-kerja" },
};

export default function CaraKerjaPage() {
  return <LandingPlaceholderPage activePath="/cara-kerja" title="Cara Kerja" />;
}
