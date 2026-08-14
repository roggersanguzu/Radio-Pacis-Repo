import { Schema, model, models } from "mongoose";

export const announcementCategories = [
  "funeral_condolence",
  "birthday_celebration",
  "farmer_product_sale",
  "greeting_comfort",
  "job_business_notice",
] as const;
export const announcementStations = [
  "90.9 FM Arua",
  "94.5 FM Nebbi",
  "101.4 FM Gulu",
  "104.8 FM Moyo",
] as const;
export const announcementSlots = [
  "morning_show",
  "midday_bulletin",
  "afternoon_show",
  "evening_bulletin",
] as const;
export const announcementStatuses = [
  "pending_review",
  "quote_confirmed",
  "payment_pending",
  "approved",
  "scheduled",
  "aired",
  "edits_requested",
  "rejected",
] as const;

const AnnouncementSchema = new Schema(
  {
    trackingCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
      uppercase: true,
      alias: "tracking_code",
    },
    submitterName: { type: String, required: true, trim: true, maxlength: 140 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    email: { type: String, trim: true, lowercase: true, maxlength: 254 },
    category: {
      type: String,
      enum: announcementCategories,
      required: true,
      index: true,
    },
    stations: { type: [String], enum: announcementStations, required: true },
    deliveryMode: {
      type: String,
      enum: ["presenter_script", "recorded_audio"],
      required: true,
    },
    scriptText: {
      type: String,
      default: "",
      maxlength: 5000,
      alias: "script_text",
    },
    audioUrl: { type: String, default: "", alias: "audio_url" },
    preferredDate: { type: Date, required: true },
    preferredSlot: { type: String, enum: announcementSlots, required: true },
    estimatedPriceUgx: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: announcementStatuses,
      default: "pending_review",
      index: true,
    },
    scheduledAt: Date,
    airedAt: Date,
    editorialNotes: { type: String, default: "", maxlength: 2500 },
    reviewedBy: Schema.Types.Mixed,
  },
  { timestamps: true, collection: "announcements" },
);
AnnouncementSchema.index({ status: 1, createdAt: -1 });
export const Announcement =
  models.Announcement || model("Announcement", AnnouncementSchema);
