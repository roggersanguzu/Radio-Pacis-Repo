import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { Content } from "@/models/Content";

function slugify(value: string) { return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""); }

export async function GET(request: Request) {
  const auth = await requireApiSession(); if (auth.response) return auth.response;
  try { await connectDatabase(); const type = new URL(request.url).searchParams.get("type"); const filter = type ? { type } : {}; return NextResponse.json(await Content.find(filter).sort({ updatedAt: -1 }).lean()); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load content." }, { status: 503 }); }
}

export async function POST(request: Request) {
  const auth = await requireApiSession(); if (auth.response) return auth.response;
  try {
    await connectDatabase(); const body = await request.json();
    if (!body.title || !body.type) return NextResponse.json({ error: "Title and content type are required." }, { status: 400 });
    const baseSlug = slugify(body.slug || body.title); let slug = baseSlug; let suffix = 1;
    while (await Content.exists({ slug })) slug = `${baseSlug}-${++suffix}`;
    const content = await Content.create({ ...body, slug, author: auth.session!.id, publishedAt: body.status === "published" ? new Date() : undefined });
    return NextResponse.json(content, { status: 201 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to create content." }, { status: 400 }); }
}
