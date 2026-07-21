import { connectDatabase, isDatabaseConfigured } from "./mongodb";
import { Content } from "@/models/Content";
import { SiteSettings } from "@/models/SiteSettings";

export const defaultSettings = {
  heroEyebrow: "Live from the heart of Northern Uganda",
  heroLineOne: "A voice for peace.",
  heroLineTwo: "A home for everyone.",
  heroDescription: "News that matters. Conversations that connect. Music that moves us. Broadcasting from Arua to millions across West Nile and beyond.",
  announcement: "Broadcasting peace, 24 hours a day",
  primaryColor: "#b5182b",
  accentColor: "#f2a33a",
  contactPhone: "+256 393 273 491",
  contactEmail: "info@radiopacis.org",
};

export async function getSiteSettings() {
  if (!isDatabaseConfigured()) return defaultSettings;
  try { await connectDatabase(); return JSON.parse(JSON.stringify((await SiteSettings.findOne({ key: "primary" }).lean()) || defaultSettings)); }
  catch { return defaultSettings; }
}

export async function getPublishedContent(type: string) {
  if (!isDatabaseConfigured()) return [];
  try { await connectDatabase(); return JSON.parse(JSON.stringify(await Content.find({ type, status: "published" }).sort({ featured: -1, publishedAt: -1, createdAt: -1 }).lean())); }
  catch { return []; }
}

export async function getPublishedContentBySlug(slug: string) {
  if (!isDatabaseConfigured()) return null;
  try { await connectDatabase(); return JSON.parse(JSON.stringify(await Content.findOne({ slug, status: "published" }).lean())); }
  catch { return null; }
}
