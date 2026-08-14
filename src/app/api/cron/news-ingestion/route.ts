import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { ingestLatestNews } from "@/lib/news-ingestion";
import { locales } from "@/i18n/config";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const requestUrl = new URL(request.url);
    const page = Math.max(1, Number(requestUrl.searchParams.get("page")) || 1);
    const requestedLimit = Number(requestUrl.searchParams.get("limit"));
    const limit = requestedLimit ? Math.min(100, Math.max(1, requestedLimit)) : undefined;
    const result = await ingestLatestNews({ page, limit });
    locales.forEach(locale => { revalidatePath(`/${locale}`); revalidatePath(`/${locale}/news`); });
    return NextResponse.json({ ok: true, ...result, completedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Scheduled news ingestion failed", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "News ingestion failed" }, { status: 503 });
  }
}
