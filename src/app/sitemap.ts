import type { MetadataRoute } from "next";
import { getPublishedSitemapEntries } from "@/lib/content";
import { absoluteUrl } from "@/lib/seo";
import { locales } from "@/i18n/config";

export const revalidate = 3600;

const publicRoutes = [
  ["/", 1, "daily"],
  ["/news", 0.9, "hourly"],
  ["/programmes", 0.8, "weekly"],
  ["/programmes/schedule", 0.8, "weekly"],
  ["/programmes/podcasts", 0.8, "weekly"],
  ["/about", 0.7, "monthly"],
  ["/about/history", 0.6, "yearly"],
  ["/about/awards", 0.6, "monthly"],
  ["/staff", 0.7, "weekly"],
  ["/careers", 0.7, "daily"],
  ["/support", 0.6, "monthly"],
  ["/contact", 0.6, "monthly"],
  ["/adverts", 0.7, "weekly"],
  ["/adverts/reconnect", 0.6, "monthly"],
  ["/adverts/track", 0.5, "monthly"],
  ["/privacy", 0.3, "yearly"],
  ["/terms", 0.3, "yearly"],
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const routes: MetadataRoute.Sitemap = locales.flatMap(locale => publicRoutes.map(([path, priority, changeFrequency]) => ({
    url: absoluteUrl(`/${locale}${path === "/" ? "" : path}`),
    lastModified: now,
    changeFrequency,
    priority,
    alternates: { languages: Object.fromEntries(locales.map(code => [code, absoluteUrl(`/${code}${path === "/" ? "" : path}`)])) },
  })));
  const stories = await getPublishedSitemapEntries("news");
  return routes.concat(locales.flatMap(locale => stories.map(story => ({
    url: absoluteUrl(`/${locale}/news/${encodeURIComponent(story.slug)}`),
    lastModified: new Date(story.updatedAt || story.publishedAt || now),
    changeFrequency: "monthly" as const,
    priority: story.featured ? 0.85 : 0.65,
    images: story.image ? [story.image.startsWith("http") ? story.image : absoluteUrl(story.image)] : undefined,
    alternates: { languages: Object.fromEntries(locales.map(code => [code, absoluteUrl(`/${code}/news/${encodeURIComponent(story.slug)}`)])) },
  }))));
}
