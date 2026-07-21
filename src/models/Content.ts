import { Schema, model, models } from "mongoose";

const ContentSchema = new Schema({
  type: { type: String, enum: ["news", "career", "programme", "podcast", "page", "announcement", "staff", "schedule", "station"], required: true, index: true },
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
  excerpt: { type: String, default: "" },
  body: { type: String, default: "" },
  image: { type: String, default: "" },
  category: { type: String, default: "General" },
  location: String,
  closingDate: Date,
  status: { type: String, enum: ["draft", "published", "archived"], default: "draft", index: true },
  featured: { type: Boolean, default: false },
  publishedAt: Date,
  author: { type: Schema.Types.ObjectId, ref: "User" },
  metadata: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true });

ContentSchema.index({ type: 1, status: 1, publishedAt: -1 });
export const Content = models.Content || model("Content", ContentSchema);
