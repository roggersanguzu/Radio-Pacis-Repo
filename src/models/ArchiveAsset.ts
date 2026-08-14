import { Schema, model, models } from "mongoose";
export const archiveLanguages = [
  "Lugbara",
  "Alur",
  "Acholi",
  "English",
] as const;
export const archiveTopics = [
  "Agriculture",
  "Peace Building",
  "History",
  "Health",
] as const;
const ArchiveAssetSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 220 },
    description: { type: String, default: "", maxlength: 1200 },
    language: {
      type: String,
      enum: archiveLanguages,
      required: true,
      index: true,
    },
    topic: { type: String, enum: archiveTopics, required: true, index: true },
    broadcastDate: { type: Date, required: true, index: true },
    durationSeconds: { type: Number, min: 30, required: true },
    previewUrl: { type: String, required: true },
    previewDurationSeconds: { type: Number, default: 30, max: 30 },
    masterStorageKey: { type: String, required: true, select: false },
    licensable: { type: Boolean, default: false, index: true },
    rightsNotes: { type: String, default: "", select: false },
    createdBy: Schema.Types.Mixed,
  },
  { timestamps: true, collection: "audio_archive_assets" },
);
ArchiveAssetSchema.index({ licensable: 1, broadcastDate: -1 });
ArchiveAssetSchema.index({ title: "text", description: "text" });
export const ArchiveAsset =
  models.ArchiveAsset || model("ArchiveAsset", ArchiveAssetSchema);
