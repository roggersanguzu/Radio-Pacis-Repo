import { connectDatabase, isDatabaseConfigured } from "./mongodb";
import { Content } from "@/models/Content";
import { SiteSettings } from "@/models/SiteSettings";
import { RadioStation } from "@/models/RadioStation";
import { stations as fallbackStations, type Station } from "@/data/site";

export const defaultSettings = {
  heroEyebrow: "Live from the heart of Northern Uganda",
  heroLineOne: "A voice for peace.",
  heroLineTwo: "A home for everyone.",
  heroDescription: "News that matters. Conversations that connect. Music that moves us. Broadcasting from Arua to millions across West Nile and beyond.",
  announcement: "Broadcasting peace, 24 hours a day",
  primaryColor: "#b5182b",
  accentColor: "#f2a33a",
  adminPrimaryColor: "#b5182b",
  adminAccentColor: "#f0ad54",
  adminSidebarColor: "#0d1728",
  adminBackgroundColor: "#f1f3f7",
  adminCardColor: "#ffffff",
  contactPhone: "+256 393 273 491",
  contactEmail: "info@radiopacis.org",
  whatsappNumber: "256393273491",
};

export async function getSiteSettings() {
  if (!isDatabaseConfigured()) return defaultSettings;
  try { await connectDatabase(); const stored = await SiteSettings.findOne({ key: "primary" }).lean(); return JSON.parse(JSON.stringify({ ...defaultSettings, ...(stored || {}) })); }
  catch { return defaultSettings; }
}

export async function getPublishedContent(type: string, limit = 0, skip = 0) {
  if (!isDatabaseConfigured()) return [];
  try { await connectDatabase(); const query = Content.find({ type, status: "published" }).sort({ featured: -1, publishedAt: -1, createdAt: -1 }).skip(skip); if (limit) query.limit(limit); return JSON.parse(JSON.stringify(await query.lean())); }
  catch { return []; }
}

export async function countPublishedContent(type: string) {
  if (!isDatabaseConfigured()) return 0;
  try { await connectDatabase(); return Content.countDocuments({ type, status: "published" }); }
  catch { return 0; }
}

export async function getPublishedContentBySlug(slug: string) {
  if (!isDatabaseConfigured()) return null;
  try { await connectDatabase(); return JSON.parse(JSON.stringify(await Content.findOne({ slug, status: "published" }).lean())); }
  catch { return null; }
}

export type SitemapContentEntry = {
  slug: string;
  image?: string;
  featured?: boolean;
  publishedAt?: string;
  updatedAt?: string;
};

export async function getPublishedSitemapEntries(type: string): Promise<SitemapContentEntry[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    await connectDatabase();
    const items = await Content.find({ type, status: "published" })
      .select({ slug: 1, image: 1, featured: 1, publishedAt: 1, updatedAt: 1, _id: 0 })
      .sort({ publishedAt: -1 })
      .lean();
    return JSON.parse(JSON.stringify(items)) as SitemapContentEntry[];
  } catch {
    return [];
  }
}

export async function getLiveStations(): Promise<Station[]> {
  if (!isDatabaseConfigured()) return fallbackStations;
  try { await connectDatabase(); const items = await RadioStation.find({ active: true }).sort({ sortOrder: 1 }).lean(); return items.length ? JSON.parse(JSON.stringify(items)) as Station[] : fallbackStations; }
  catch { return fallbackStations; }
}
