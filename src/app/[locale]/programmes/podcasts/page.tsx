import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { PodcastLibrary, type PodcastEpisode } from "@/components/podcast-library";
import { getPublishedContent } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { independentArchiveEpisodes, loadExternalPodcastFeeds, podcastArtwork, podcastPlainText } from "@/lib/podcasts";
import { isLocale } from "@/i18n/config";

export const metadata: Metadata = pageMetadata({ title: "Radio Pacis Podcasts", description: "Listen on demand to Radio Pacis audio reports, interviews and community stories from Northern Uganda and West Nile.", path: "/programmes/podcasts", keywords: ["Radio Pacis podcasts", "Uganda audio news", "West Nile podcasts", "Arua podcasts"] });

export default async function PodcastsPage({ params }: { params: Promise<{ locale: string }> }) {
  const requestedLocale = (await params).locale;
  const locale = isLocale(requestedLocale) ? requestedLocale : "en";
  const feeds = (process.env.PODCAST_RSS_FEEDS || "").split(",").map(value => value.trim()).filter(Boolean);
  const [stored, external] = await Promise.all([getPublishedContent("podcast", 100, 0, locale), loadExternalPodcastFeeds(feeds)]);
  const localEpisodes: PodcastEpisode[] = stored.filter((item: { metadata?: { audioUrl?: string } }) => item.metadata?.audioUrl).map((item: { _id: string; title: string; slug: string; excerpt?: string; image?: string; category?: string; publishedAt?: string; createdAt: string; metadata: { audioUrl: string; series?: string } }) => ({ id: item._id, title: podcastPlainText(item.title, 120), slug: item.slug, excerpt: podcastPlainText(item.excerpt || "Listen to this Radio Pacis audio report.", 260), image: podcastArtwork(item.image), category: item.category || "Community", date: new Date(item.publishedAt || item.createdAt).toISOString(), audioUrl: item.metadata.audioUrl, series: item.metadata.series || "Radio Pacis Audio Archive" }));
  const episodes: PodcastEpisode[] = [...localEpisodes, ...external.map((item, index) => ({ id: item.id, title: podcastPlainText(item.title, 120), slug: `rss-${index}-${item.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60)}`, excerpt: podcastPlainText(item.description || "External Radio Pacis podcast episode.", 260), image: item.image || undefined, category: "External feed", date: item.publishedAt, audioUrl: item.audioUrl, series: item.series })), ...independentArchiveEpisodes.map(item => ({ id: item.id, title: item.title, slug: item.slug, excerpt: item.description, image: item.image, category: item.category, date: item.publishedAt, audioUrl: item.audioUrl, series: item.series }))];
  return <><PageHero eyebrow="Podcasts & audio" title="Voices worth hearing. Stories worth carrying." description="Catch up with Radio Pacis reports, conversations and music, clearly presented and ready whenever you are." /><section className="content-section podcast-section"><div className="container"><PodcastLibrary episodes={episodes} /></div></section></>;
}
