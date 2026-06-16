import type { MetadataRoute } from "next";
import { SITE_URL, API_URL } from "@/lib/env";

type CatalogList = {
  items: Array<{ slug: string; updatedAt?: string }>;
  total?: number;
};

/**
 * Dynamic sitemap: static public routes + every published course. Best-effort —
 * if the API is unreachable at build/runtime we still emit the static routes.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/catalog`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/home`, changeFrequency: "weekly", priority: 0.6 },
  ];

  let courseRoutes: MetadataRoute.Sitemap = [];
  try {
    const res = await fetch(`${API_URL}/api/student/catalog/courses?pageSize=50`, {
      // Revalidate hourly so new courses appear without a redeploy.
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const data = (await res.json()) as CatalogList;
      courseRoutes = (data.items ?? []).map((c) => ({
        url: `${SITE_URL}/courses/${c.slug}`,
        lastModified: c.updatedAt ? new Date(c.updatedAt) : undefined,
        changeFrequency: "weekly",
        priority: 0.8,
      }));
    }
  } catch {
    /* API unreachable — emit static routes only */
  }

  return [...staticRoutes, ...courseRoutes];
}
