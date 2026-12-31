import type { MetadataRoute } from "next";
import { HUBS } from "@stayfinder/db";
import { env } from "@/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = env.NEXT_PUBLIC_APP_URL;

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/search`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${base}/pg-in/chennai`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/pg-in/bengaluru`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/pg-in/pune`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/rooms-in/chennai/velachery`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/rooms-in/bengaluru/koramangala`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/rooms-in/pune/hinjewadi`, changeFrequency: "daily", priority: 0.8 },
  ];

  const hubRoutes: MetadataRoute.Sitemap = HUBS.map((h) => ({
    url: `${base}/near/${h.slug}`,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  return [...staticRoutes, ...hubRoutes];
}
