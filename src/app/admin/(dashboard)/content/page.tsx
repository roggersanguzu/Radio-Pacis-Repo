import { ContentManager } from "@/components/admin/content-manager";
import { isTrustedPodcastAudioUrl } from "@/lib/media-url";

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ type?: string; audioUrl?: string }> }) {
  const query = await searchParams;
  const audioUrl = isTrustedPodcastAudioUrl(query.audioUrl) ? query.audioUrl.trim() : "";
  const initialDraft = query.type === "podcast" && audioUrl ? { type: "podcast" as const, audioUrl, series: "Radio Pacis Podcasts" } : null;
  return (
    <main className="admin-main">
      <ContentManager initialDraft={initialDraft} />
    </main>
  );
}
