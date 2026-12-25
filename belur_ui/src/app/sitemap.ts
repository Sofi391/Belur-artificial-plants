import type { MetadataRoute } from "next";
import { fetchPublishedSlugs, type PublishedSlug } from "@/lib/api";
import { SITE_URL } from "@/lib/data";

export const dynamic = "force-dynamic";

function staticPages(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/visit`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];
}

function parseLastModified(updatedAt?: string): Date | undefined {
  if (!updatedAt) return undefined;
  const date = new Date(updatedAt);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function productEntries(
  items: PublishedSlug[],
  prefix: "plants" | "pots",
  priority: number
): MetadataRoute.Sitemap {
  const seen = new Set<string>();
  const entries: MetadataRoute.Sitemap = [];

  for (const { slug, updatedAt } of items) {
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    const lastModified = parseLastModified(updatedAt);
    entries.push({
      url: `${SITE_URL}/${prefix}/${encodeURIComponent(slug)}`,
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: "weekly",
      priority,
    });
  }

  return entries;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [plants, pots] = await Promise.all([
    fetchPublishedSlugs("plant").catch(() => [] as PublishedSlug[]),
    fetchPublishedSlugs("pot").catch(() => [] as PublishedSlug[]),
  ]);

  const staticEntries = staticPages();
  const seenUrls = new Set(staticEntries.map((entry) => entry.url));
  const dynamicPages = [...productEntries(plants, "plants", 0.7), ...productEntries(pots, "pots", 0.6)]
    .filter((entry) => {
      if (seenUrls.has(entry.url)) return false;
      seenUrls.add(entry.url);
      return true;
    });

  return [...staticEntries, ...dynamicPages];
}
