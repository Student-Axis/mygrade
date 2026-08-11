import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

const routes = [
  { path: "/", priority: 1 },
  { path: "/analysis", priority: 0.8 },
  { path: "/targets", priority: 0.7 },
  { path: "/tutorial", priority: 0.6 },
  { path: "/methodology", priority: 0.5 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return routes.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified,
    changeFrequency: "weekly",
    priority: route.priority,
  }));
}
