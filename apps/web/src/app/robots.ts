import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/pricing", "/login", "/signup", "/privacy", "/terms"],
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
          "/checkout",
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
