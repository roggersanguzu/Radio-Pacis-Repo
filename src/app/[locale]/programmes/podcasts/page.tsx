import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { PodcastLibrary, type PodcastEpisode } from "@/components/podcast-library";
import { getPublishedContent } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { loadExternalPodcastFeeds } from "@/lib/podcasts";
import { isLocale } from "@/i18n/config";

export const metadata: Metadata = pageMetadata({ title: "Radio Pacis Podcasts", description: "Listen on demand to Radio Pacis audio reports, interviews and community stories from Northern Uganda and West Nile.", path: "/programmes/podcasts", keywords: ["Radio Pacis podcasts", "Uganda audio news", "West Nile podcasts", "Arua podcasts"] });
function text(value: string) { return value.replace(/<[^>]+>/g, " ").replace(/&(?:#8217|rsquo);/g, "’").replace(/&(?:#39|apos);/g, "'").replace(/&amp;/g, "&").replace(/&hellip;/g, "…").replace(/\s+/g, " ").trim(); }

export default async function PodcastsPage({ params }: { params: Promise<{ locale: string }> }) {
  const requestedLocale = (await params).locale;
  const locale = isLocale(requestedLocale) ? requestedLocale : "en";
  const feeds = (process.env.PODCAST_RSS_FEEDS || "").split(",").map(value => value.trim()).filter(Boolean);
  const [stored, external] = await Promise.all([getPublishedContent("podcast", 100, 0, locale), loadExternalPodcastFeeds(feeds)]);
  const localEpisodes: PodcastEpisode[] = stored.filter((item: { metadata?: { audioUrl?: string } }) => item.metadata?.audioUrl).map((item: { _id: string; title: string; slug: string; excerpt?: string; category?: string; publishedAt?: string; createdAt: string; metadata: { audioUrl: string; series?: string } }) => ({ id: item._id, title: text(item.title), slug: item.slug, excerpt: text(item.excerpt || "Listen to this Radio Pacis audio report."), category: item.category || "Community", date: new Date(item.publishedAt || item.createdAt).toISOString(), audioUrl: item.metadata.audioUrl, series: item.metadata.series || "Radio Pacis Audio Archive" }));
  const episodes: PodcastEpisode[] = [...localEpisodes, ...external.map((item, index) => ({ id: item.id, title: item.title, slug: `rss-${index}-${item.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60)}`, excerpt: item.description || "External Radio Pacis podcast episode.", category: "External feed", date: item.publishedAt, audioUrl: item.audioUrl, series: item.series }))];
  return <><PageHero eyebrow="Podcasts & audio" title="Radio Pacis, whenever you’re ready." description="Take trusted reports, interviews and community voices with you. Listen, search, change playback speed or download an episode for later." /><section className="content-section podcast-section"><div className="container"><PodcastLibrary episodes={episodes} /></div></section></>;
}
