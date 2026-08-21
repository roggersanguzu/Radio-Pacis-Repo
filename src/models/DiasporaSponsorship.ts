import { Schema, model, models } from "mongoose";

export const sponsorTiers = [
  "peace_ambassador",
  "language_culture_guardian",
  "solar_signal_sponsor",
  "equipment_program",
] as const;
export const sponsorshipStatuses = [
  "pending_payment",
  "payment_confirmed",
  "active",
  "paused",
  "completed",
  "cancelled",
] as const;
export const sponsorshipTargets = [
  "community_reporting",
  "local_language_news",
  "moyo_solar_upgrade",
  "field_reporter_kit",
  "lugbara_news_bulletin",
  "general_station_support",
] as const;

const DiasporaSponsorshipSchema = new Schema(
  {
    referenceCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
      uppercase: true,
    },
    supporterName: { type: String, required: true, trim: true, maxlength: 140 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      index: true,
    },
    country: { type: String, required: true, trim: true, maxlength: 100 },
    tier: { type: String, enum: sponsorTiers, required: true },
    target: {
      type: String,
      enum: sponsorshipTargets,
      required: true,
      index: true,
    },
    amountUsd: { type: Number, required: true, min: 1 },
    frequency: { type: String, enum: ["monthly", "one_time"], required: true },
    anonymous: { type: Boolean, default: false },
    publicMessage: { type: String, default: "", maxlength: 300 },
    status: {
      type: String,
      enum: sponsorshipStatuses,
      default: "pending_payment",
      index: true,
    },
    verifiedForImpactWall: { type: Boolean, default: false, index: true },
    paymentReference: { type: String, default: "", maxlength: 200 },
    adminNotes: { type: String, default: "", maxlength: 2000 },
    reviewedBy: Schema.Types.Mixed,
  },
  { timestamps: true, collection: "diaspora_sponsorships" },
);
DiasporaSponsorshipSchema.index({ verifiedForImpactWall: 1, createdAt: -1 });
export const DiasporaSponsorship =
  models.DiasporaSponsorship ||
  model("DiasporaSponsorship", DiasporaSponsorshipSchema);
