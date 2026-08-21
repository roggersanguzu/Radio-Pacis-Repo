import { Schema, model, models } from "mongoose";

const MediaAssetSchema = new Schema(
  {
    sourceUrl: { type: String, required: true, unique: true },
    cloudinaryUrl: { type: String, required: true },
    publicId: { type: String, required: true },
    resourceType: { type: String, default: "image" },
    format: String,
    width: Number,
    height: Number,
    bytes: Number,
    contexts: [String],
    migratedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const MediaAsset =
  models.MediaAsset || model("MediaAsset", MediaAssetSchema);
