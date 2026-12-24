import type { MetadataRoute } from "next";

import { siteUrl } from "@shared/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/ru", "/en", "/ru/demo", "/en/demo"],
      disallow: [
        "/ru/books",
        "/en/books",
        "/ru/library",
        "/en/library",
        "/ru/login",
        "/en/login",
        "/design-kit",
        "/api/",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
