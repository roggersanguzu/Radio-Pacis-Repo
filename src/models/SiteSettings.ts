import { Schema, model, models } from "mongoose";

const SiteSettingsSchema = new Schema({
  key: { type: String, default: "primary", unique: true },
  heroEyebrow: { type: String, default: "Live from the heart of Northern Uganda" },
  heroLineOne: { type: String, default: "A voice for peace." },
  heroLineTwo: { type: String, default: "A home for everyone." },
  heroDescription: String,
  announcement: { type: String, default: "Broadcasting peace, 24 hours a day" },
  primaryColor: { type: String, default: "#b5182b" },
  accentColor: { type: String, default: "#f2a33a" },
  adminPrimaryColor: { type: String, default: "#b5182b", match: /^#[0-9a-f]{6}$/i },
  adminAccentColor: { type: String, default: "#f0ad54", match: /^#[0-9a-f]{6}$/i },
  adminSidebarColor: { type: String, default: "#0d1728", match: /^#[0-9a-f]{6}$/i },
  adminBackgroundColor: { type: String, default: "#f1f3f7", match: /^#[0-9a-f]{6}$/i },
  adminCardColor: { type: String, default: "#ffffff", match: /^#[0-9a-f]{6}$/i },
  contactPhone: { type: String, default: "+256 393 273 491" },
  contactEmail: { type: String, default: "info@radiopacis.org" },
  whatsappNumber: { type: String, default: "256393273491" },
  socialLinks: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true });

export const SiteSettings = models.SiteSettings || model("SiteSettings", SiteSettingsSchema);
