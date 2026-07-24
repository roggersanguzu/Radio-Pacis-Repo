import mongoose from "mongoose";

process.loadEnvFile(".env");
try {
  process.loadEnvFile(".env.local");
} catch {}
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is missing.");
await mongoose.connect(process.env.MONGODB_URI, {
  dbName: process.env.MONGODB_DB_NAME || "radio_pacis",
  serverSelectionTimeoutMS: 15000,
});
const content = mongoose.connection.db.collection("contents");
const sources = await content
  .find({ type: "news", status: "published", "metadata.audioUrl": /^\// })
  .sort({ publishedAt: -1 })
  .toArray();
const clean = (value) =>
  String(value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(?:#8217|rsquo);/g, "’")
    .replace(/&(?:#39|apos);/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&hellip;/g, "…")
    .replace(/\s+/g, " ")
    .trim();
function category(document) {
  const value = `${document.title} ${document.excerpt}`;
  if (/hospital|health|medical|cataract|pregnan|ct scan/i.test(value))
    return "Health";
  if (/school|education|teacher|pupil|student/i.test(value)) return "Education";
  if (/environment|river|forest|climate|land/i.test(value))
    return "Environment";
  if (/sport|fufa|games|arena/i.test(value)) return "Sport";
  if (/district|city|government|policy|military/i.test(value))
    return "Public Affairs";
  return "Community";
}
let inserted = 0;
let updated = 0;
for (const [index, source] of sources.entries()) {
  const slug = `podcast-${source.slug}`;
  const episode = {
    type: "podcast",
    title: clean(source.title),
    slug,
    excerpt: clean(source.excerpt).slice(0, 360),
    body: clean(source.body),
    image: "/brand/radio-pacis-app-icon-512.png",
    category: category(source),
    status: "published",
    featured: index < 3,
    publishedAt: source.publishedAt || source.createdAt,
    metadata: {
      audioUrl: source.metadata.audioUrl,
      series: "Radio Pacis Audio Archive",
      sourceArticleSlug: source.slug,
      sourceUrl: source.metadata.sourceUrl,
      sourceContentId: source._id,
      language: "English",
      downloadable: true,
    },
    updatedAt: new Date(),
  };
  const result = await content.updateOne(
    { slug },
    { $set: episode, $setOnInsert: { createdAt: new Date() } },
    { upsert: true },
  );
  if (result.upsertedCount) inserted++;
  else updated++;
}
console.log(
  JSON.stringify(
    {
      database: mongoose.connection.name,
      sourceAudioReports: sources.length,
      inserted,
      updated,
      podcastEpisodes: await content.countDocuments({
        type: "podcast",
        status: "published",
      }),
    },
    null,
    2,
  ),
);
await mongoose.disconnect();
