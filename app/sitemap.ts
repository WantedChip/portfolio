import type { MetadataRoute } from "next";
import { getAllProjects, getAllTools } from "@/lib/content";
import { NAV_ROUTES, SITE_CONFIG } from "@/lib/site-config";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = SITE_CONFIG.liveUrl.replace(/\/$/, "");
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    ...NAV_ROUTES.map((route) => ({
      url: `${baseUrl}${route.href === "/" ? "" : route.href}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: route.href === "/" ? 1 : 0.8,
    })),
    {
      url: `${baseUrl}/cosmos`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    },
  ];

  const projectRoutes: MetadataRoute.Sitemap = getAllProjects().map((entry) => ({
    url: `${baseUrl}/projects/${entry.slug}`,
    lastModified: new Date(entry.frontmatter.startDate),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const toolRoutes: MetadataRoute.Sitemap = getAllTools().map((entry) => ({
    url: `${baseUrl}/tools/${entry.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...projectRoutes, ...toolRoutes];
}
