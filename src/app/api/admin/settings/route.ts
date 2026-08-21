import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { SiteSettings } from "@/models/SiteSettings";
import { HeroAdvert } from "@/models/HeroAdvert";
import { defaultHeroSlides, defaultSettings, type HeroSlide } from "@/lib/content";

const cleanSlide = (slide: Record<string, unknown>, index: number): HeroSlide => {
  const image = String(slide.image || "").trim();
  const link = String(slide.link || "").trim();
  if (!/^(?:\/(?:media|uploads)\/.+\.(?:jpe?g|png|webp|gif|avif)|https:\/\/res\.cloudinary\.com\/.+)$/i.test(image)) throw new Error(`Advert ${index + 1} must use an uploaded Media Studio image.`);
  if (link && !/^(?:\/|#|https:\/\/)/i.test(link)) throw new Error(`Advert ${index + 1} has an invalid link.`);
  return { id: String(slide.id || `advert-${Date.now()}-${index}`).replace(/[^a-z0-9_-]/gi, "-").slice(0, 80), kind: String(slide.kind) === "text_ad" ? "text_ad" : "image_ad", image, label: String(slide.label || "").trim().slice(0, 80), headline: String(slide.headline || "").trim().slice(0, 140), link: link.slice(0, 300), enabled: slide.enabled !== false };
};

export async function GET() {
  const auth = await requireApiSession(); if (auth.response) return auth.response;
  try {
    await connectDatabase();
    const stored = await SiteSettings.findOne({ key: "primary" }).lean();
    const slides = (stored as { heroSlides?: HeroSlide[] } | null)?.heroSlides;
    return NextResponse.json({ ...defaultSettings, ...(stored || {}), heroSlides: Array.isArray(slides) && slides.length ? slides.slice(0, 8) : defaultHeroSlides });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load settings." }, { status: 503 }); }
}

export async function PUT(request: Request) {
  const auth = await requireApiSession(); if (auth.response) return auth.response;
  try {
    await connectDatabase();
    const body = await request.json();
    delete body._id; delete body.key;
    const current = await SiteSettings.findOne({ key: "primary" }).lean() as { heroSlides?: HeroSlide[] } | null;
    const lockedEditorial = (current?.heroSlides?.filter(slide => !slide.kind || slide.kind === "editorial") || defaultHeroSlides).map(slide => ({ ...slide, kind: "editorial" as const }));
    const incoming: Record<string, unknown>[] = Array.isArray(body.heroSlides) ? body.heroSlides : [];
    const adverts: HeroSlide[] = incoming.filter(slide => slide.kind === "image_ad" || slide.kind === "text_ad").slice(0, Math.max(0, 8 - lockedEditorial.length)).map(cleanSlide);
    body.heroSlides = [...lockedEditorial, ...adverts];
    const settings = await SiteSettings.findOneAndUpdate({ key: "primary" }, { ...body, key: "primary" }, { returnDocument: "after", upsert: true, runValidators: true });
    const activeIds = adverts.filter(slide => slide.enabled).map(slide => slide.id);
    await Promise.all(adverts.map(slide => HeroAdvert.findOneAndUpdate({ slideId: slide.id }, { $set: { ...slide, status: slide.enabled ? "active" : "inactive", uploadedBy: auth.session!.id, lastPublishedAt: new Date() }, $setOnInsert: { firstPublishedAt: new Date() } }, { upsert: true, returnDocument: "after" })));
    await HeroAdvert.updateMany(activeIds.length ? { slideId: { $nin: activeIds }, status: "active" } : { status: "active" }, { $set: { status: "inactive" } });
    for (const locale of ["en", "sw", "ar", "fr"]) revalidatePath(`/${locale}`);
    return NextResponse.json({ ...defaultSettings, ...settings.toObject() });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to save settings." }, { status: 400 }); }
}
