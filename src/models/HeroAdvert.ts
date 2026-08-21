import { Schema, model, models } from "mongoose";

const HeroAdvertSchema = new Schema({
  slideId: { type: String, required: true, unique: true, index: true },
  kind: { type: String, enum: ["image_ad", "text_ad"], required: true },
  label: { type: String, default: "" },
  headline: { type: String, default: "" },
  image: { type: String, default: "" },
  link: { type: String, default: "" },
  status: { type: String, enum: ["active", "inactive"], default: "active", index: true },
  impressions: { type: Number, default: 0, min: 0 },
  clicks: { type: Number, default: 0, min: 0 },
  uploadedBy: { type: Schema.Types.ObjectId, ref: "User" },
  firstPublishedAt: { type: Date, default: Date.now },
  lastPublishedAt: { type: Date, default: Date.now },
}, { timestamps: true });

export const HeroAdvert = models.HeroAdvert || model("HeroAdvert", HeroAdvertSchema);
