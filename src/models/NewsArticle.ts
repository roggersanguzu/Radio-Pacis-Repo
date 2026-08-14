import { Schema, model, models } from "mongoose";
const schema = new Schema(
  {
    sourceUrl: { type: String, required: true, unique: true, index: true },
    sourceGuid: { type: String, index: true, sparse: true },
    sourceId: { type: String, index: true, sparse: true },
    sourceModifiedAt: { type: Date, index: true },
    title: { type: String, required: true },
    slug: { type: String, required: true, index: true },
    excerpt: { type: String, default: "" },
    body: { type: String, default: "" },
    category: { type: String, default: "News" },
    publishedAt: { type: Date, required: true, index: true },
    sourceImage: { type: String, default: "" },
    cloudinaryImage: { type: String, default: "" },
    localizations: { type: Schema.Types.Mixed, default: {} },
    ingestionMethod: {
      type: String,
      enum: ["wordpress-rest", "html-crawl"],
      required: true,
    },
  },
  { timestamps: true, collection: "news_articles" },
);
schema.index(
  { title: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } },
);
schema.index({ publishedAt: -1 });
export const NewsArticle = models.NewsArticle || model("NewsArticle", schema);
