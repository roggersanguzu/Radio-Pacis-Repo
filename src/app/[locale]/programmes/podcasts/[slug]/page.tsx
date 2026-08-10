import { notFound } from "next/navigation";
import { BackButton } from "@/components/ui/BackButton";
import { PodcastPlayer } from "@/components/podcasts/PodcastPlayer";
import { PageHero } from "@/components/page-hero";
import { getPublishedContentBySlug } from "@/lib/content";
export default async function EpisodeDetail({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; const episode = await getPublishedContentBySlug(slug); const audioUrl = String(episode?.metadata?.audioUrl || ""); if (!episode || episode.type !== "podcast" || !audioUrl) notFound(); const timestamps = Array.isArray(episode.metadata?.timestamps) ? episode.metadata.timestamps as Array<{ time: number; label: string }> : []; return <><BackButton label="Back to podcasts" /><PageHero eyebrow={episode.category || "Podcast"} title={episode.title} description={episode.excerpt || "Radio Pacis on demand."} /><section className="content-section"><div className="container"><PodcastPlayer title={episode.title} audioUrl={audioUrl} timestamps={timestamps} /></div></section></>; }
