import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/catalog", "/courses/", "/home"],
        // Keep authenticated/app areas out of the index.
        disallow: ["/login", "/signup", "/settings", "/my-courses", "/learn/", "/lesson/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
