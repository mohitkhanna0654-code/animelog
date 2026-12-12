import type { MetadataRoute } from "next";
import { browse, type Sort } from "@/lib/anilist";
import { SITE_URL } from "@/lib/site";

// Built when a search engine asks for it (anime lookups are cached for an hour), so a hiccup
// during a deploy can't leave an empty sitemap behind. Main pages plus popular, trending and top-rated anime.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1, lastModified: now },
    { url: `${SITE_URL}/browse`, changeFrequency: "daily", priority: 0.8, lastModified: now },
    { url: `${SITE_URL}/lists`, changeFrequency: "daily", priority: 0.6, lastModified: now },
    { url: `${SITE_URL}/signup`, changeFrequency: "monthly", priority: 0.5 },
    ...["about", "guidelines", "contact", "privacy", "terms"].map((p) => ({ url: `${SITE_URL}/${p}`, changeFrequency: "yearly" as const, priority: 0.3 })),
  ];
  const ids = new Set<number>();
  const sorts: Sort[] = ["POPULARITY_DESC", "TRENDING_DESC", "SCORE_DESC"];
  await Promise.all(
    sorts.flatMap((sort) =>
      [1, 2, 3, 4].map((page) =>
        browse({ sort, page, perPage: 50 }).then((r) => r.items.forEach((a) => ids.add(a.id))).catch(() => {}),
      ),
    ),
  );
  return [...pages, ...[...ids].map((id) => ({ url: `${SITE_URL}/anime/${id}`, changeFrequency: "weekly" as const, priority: 0.7 }))];
}
