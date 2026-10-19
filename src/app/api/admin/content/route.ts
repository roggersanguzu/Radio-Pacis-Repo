import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { Content } from "@/models/Content";
import { mysqlAdminContentPage, mysqlCreateContent, mysqlSlugExists } from "@/lib/mysql-content";
import { revalidatePath } from "next/cache";
import { buildLocalizations } from "@/lib/translation";
import { isTrustedPodcastAudioUrl } from "@/lib/media-url";
import { cleanEditorialHtml, normalizeNewsCategory } from "@/lib/editorial-content";

function slugify(value: string) { return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""); }

export async function GET(request: Request) {
  const auth = await requireApiSession(); if (auth.response) return auth.response;
  try {
    const params = new URL(request.url).searchParams;
    const page = Math.max(1, Number(params.get("page")) || 1);
    const limit = Math.min(100, Math.max(10, Number(params.get("limit")) || 40));
    const type = params.get("type");
    const status = params.get("status");
    const search = params.get("search")?.trim();
    if (process.env.CONTENT_STORAGE === "mysql") {
      const result = await mysqlAdminContentPage({ type, status, search, page, limit });
      return NextResponse.json({ items: result.items, pagination: { page, limit, total: result.total, pages: Math.max(1, Math.ceil(result.total / limit)) } });
    }
    await connectDatabase();
    const filter: Record<string, unknown> = {};
    if (type) filter.type = type;
    if (status) filter.status = status;
    if (search) filter.$or = [{ title: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } }, { excerpt: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } }];
    const [items, total] = await Promise.all([Content.find(filter).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), Content.countDocuments(filter)]);
    return NextResponse.json({ items, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
  }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load content." }, { status: 503 }); }
}

export async function POST(request: Request) {
  const auth = await requireApiSession(); if (auth.response) return auth.response;
  try {
    const body = await request.json();
    if (!body.title || !body.type) return NextResponse.json({ error: "Title and content type are required." }, { status: 400 });
    body.body = cleanEditorialHtml(body.body);
    if (body.type === "news") body.category = normalizeNewsCategory(body.category);
    const audioUrl = String(body.audioUrl || "").trim(); const series = String(body.series || "").trim(); delete body.audioUrl; delete body.series;
    if (body.type === "podcast") {
      if (!isTrustedPodcastAudioUrl(audioUrl)) return NextResponse.json({ error: "Upload podcast audio through Media Studio before publishing." }, { status: 400 });
      body.metadata = { ...(body.metadata || {}), audioUrl, series: series || "Radio Pacis Podcasts", downloadable: true };
    }
    const baseSlug = slugify(body.slug || body.title); let slug = baseSlug; let suffix = 1;
    if (process.env.CONTENT_STORAGE === "mysql") {
      while (await mysqlSlugExists(slug)) slug = `${baseSlug}-${++suffix}`;
      const localizations = await buildLocalizations(body);
      const content = await mysqlCreateContent({ ...body, localizations, slug, publishedAt: body.status === "published" ? new Date() : null }, auth.session!.id);
      for (const locale of ["en", "sw", "ar", "fr"]) { revalidatePath(`/${locale}`); revalidatePath(`/${locale}/news`); revalidatePath(`/${locale}/programmes`); revalidatePath(`/${locale}/programmes/podcasts`); }
      return NextResponse.json(content, { status: 201 });
    }
    await connectDatabase();
    while (await Content.exists({ slug })) slug = `${baseSlug}-${++suffix}`;
    const localizations = await buildLocalizations(body);
    const content = await Content.create({ ...body, localizations, slug, author: auth.session!.id, publishedAt: body.status === "published" ? new Date() : undefined });
    for (const locale of ["en", "sw", "ar", "fr"]) { revalidatePath(`/${locale}`); revalidatePath(`/${locale}/news`); revalidatePath(`/${locale}/programmes`); revalidatePath(`/${locale}/programmes/podcasts`); }
    return NextResponse.json(content, { status: 201 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to create content." }, { status: 400 }); }
}
