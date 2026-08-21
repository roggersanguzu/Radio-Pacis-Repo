import { Schema, model, models } from "mongoose";
import {
  buildLocalizations,
  translatableContentFields,
} from "@/lib/translation";

const ContentSchema = new Schema(
  {
    type: {
      type: String,
      enum: [
        "news",
        "career",
        "programme",
        "podcast",
        "page",
        "announcement",
        "staff",
        "schedule",
        "station",
      ],
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    excerpt: { type: String, default: "" },
    body: { type: String, default: "" },
    image: { type: String, default: "" },
    category: { type: String, default: "General" },
    location: String,
    closingDate: Date,
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
      index: true,
    },
    featured: { type: Boolean, default: false },
    displayPlacement: {
      type: String,
      enum: ["none", "breaking_banner", "homepage_popup", "daily_greeting"],
      default: "none",
      index: true,
    },
    startsAt: Date,
    endsAt: Date,
    presenter: { type: String, default: "" },
    streamUrl: { type: String, default: "" },
    publishedAt: Date,
    author: { type: Schema.Types.ObjectId, ref: "User" },
    metadata: { type: Schema.Types.Mixed, default: {} },
    localizations: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

ContentSchema.index({ type: 1, status: 1, publishedAt: -1 });
ContentSchema.index(
  { "metadata.sourceUrl": 1 },
  { unique: true, sparse: true },
);
ContentSchema.index(
  { "metadata.sourceGuid": 1 },
  { unique: true, sparse: true },
);
ContentSchema.pre("findOneAndUpdate", async function () {
  const update = this.getUpdate();
  if (!update || Array.isArray(update)) return;
  const updateRecord = update as Record<string, unknown>;
  const changes =
    (updateRecord.$set as Record<string, unknown> | undefined) || updateRecord;
  if (!translatableContentFields.some((field) => changes[field] !== undefined))
    return;
  const current = (await this.model.findOne(this.getQuery()).lean()) as Record<
    string,
    unknown
  > | null;
  if (!current) return;
  changes.localizations = await buildLocalizations(
    { ...current, ...changes },
    (current.localizations || {}) as Parameters<typeof buildLocalizations>[1],
  );
});
export const Content = models.Content || model("Content", ContentSchema);
