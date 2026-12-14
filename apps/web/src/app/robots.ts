import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/daas-indonesia",
          "/fde-indonesia",
          "/kalkulator-biaya-software",
          "/blog",
          "/cara-kerja",
          "/about-us",
          "/industry",
          "/studi-kasus",
          "/pricing",
          "/mahasiswa",
          "/linktree",
          "/llms.txt",
          "/llms-full.txt",
          "/privacy",
          "/terms",
          "/login",
          "/signup",
        ],
        disallow: [
          "/api/",
          "/dashboard",
          "/requests",
          "/billing",
          "/assets",
          "/workspace",
          "/team",
          "/clients",
          "/account",
          "/schedule",
          "/admin",
          "/apps",
          "/consultations",
          "/feedback",
          "/notifications",
          "/forgot-password",
          "/auth/",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
