import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://gilabs.id";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/privacy", "/terms"],
        disallow: [
          "/api/",
          "/dashboard",
          "/requests",
          "/releases",
          "/billing",
          "/assets",
          "/workspace",
          "/team",
          "/clients",
          "/account",
          "/schedule",
          "/checkout",
          "/login",
          "/signup",
          "/forgot-password",
          "/auth/",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
