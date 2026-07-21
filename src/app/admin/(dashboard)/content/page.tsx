import { ContentManager } from "@/components/admin/content-manager";

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ type?: string; audioUrl?: string }> }) {
  const query = await searchParams;
  const audioUrl = typeof query.audioUrl === "string" && /^\/(?:uploads|media)\/audio\/[a-zA-Z0-9._/-]+$/.test(query.audioUrl) ? query.audioUrl : "";
  const initialDraft = query.type === "podcast" && audioUrl ? { type: "podcast" as const, audioUrl, series: "Radio Pacis Podcasts" } : null;
  return (
    <main className="admin-main">
      <ContentManager initialDraft={initialDraft} />
    </main>
  );
}
