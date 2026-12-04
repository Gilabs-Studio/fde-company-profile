import type { Metadata } from "next";
import { ABOUT_US_CONTENT } from "@/features/landing";
import { AboutUsPage } from "@/routes/AboutUsPage";

export const metadata: Metadata = {
  title: ABOUT_US_CONTENT.meta.title,
  description: ABOUT_US_CONTENT.meta.description,
  alternates: { canonical: "/about-us" },
};

export default function Page() {
  return <AboutUsPage />;
}
