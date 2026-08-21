import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { Content } from "@/models/Content";
import { isTrustedPodcastAudioUrl } from "@/lib/media-url";
import { cleanEditorialHtml, normalizeNewsCategory } from "@/lib/editorial-content";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession(); if (auth.response) return auth.response;
  try {
    await connectDatabase();
    const body = await request.json();
    if (body.body !== undefined) body.body = cleanEditorialHtml(body.body);
    delete body._id;
    const id = (await params).id;
    const existing = await Content.findById(id).select({ status: 1, publishedAt: 1, metadata: 1, type: 1 }).lean();
    if (!existing) return NextResponse.json({ error: "Content not found." }, { status: 404 });
    const audioUrl = body.audioUrl === undefined ? undefined : String(body.audioUrl).trim();
    const series = body.series === undefined ? undefined : String(body.series).trim();
    delete body.audioUrl;
    delete body.series;
    const isPodcast = body.type === "podcast" || (!body.type && existing.type === "podcast");
    if (body.type === "news" || (!body.type && existing.type === "news")) body.category = normalizeNewsCategory(body.category);
    const effectiveAudioUrl = audioUrl ?? String((existing.metadata as { audioUrl?: string } | undefined)?.audioUrl || "");
    if (isPodcast && (audioUrl !== undefined || body.status === "published") && !isTrustedPodcastAudioUrl(effectiveAudioUrl)) return NextResponse.json({ error: "Upload podcast audio through Media Studio before publishing." }, { status: 400 });
    if (isPodcast || audioUrl !== undefined || series !== undefined) body.metadata = { ...(existing.metadata || {}), ...(body.metadata || {}), ...(audioUrl !== undefined ? { audioUrl } : {}), ...(series !== undefined ? { series: series || "Radio Pacis Podcasts" } : {}), downloadable: true };
    if (body.status === "published" && (existing.status !== "published" || !existing.publishedAt)) body.publishedAt = new Date();
    const item = await Content.findByIdAndUpdate(id, body, { returnDocument: "after", runValidators: true });
    return NextResponse.json(item);
  }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Update failed." }, { status: 400 }); }
}
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession(); if (auth.response) return auth.response;
  try { await connectDatabase(); await Content.findByIdAndDelete((await params).id); return NextResponse.json({ ok: true }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Delete failed." }, { status: 400 }); }
}
