import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";
import { createHash } from "node:crypto";

process.loadEnvFile(".env");
try {
  process.loadEnvFile(".env.local");
} catch {}

const SOURCE = "https://www.radiopacis.org";
const typeMap = {
  posts: "news",
  pages: "page",
  shows: "programme",
  schedule: "schedule",
  radiochannel: "station",
  members: "staff",
};
const args = new Set(process.argv.slice(2));
const skipMedia = args.has("--skip-media");
const limitArgument = [...args].find((value) =>
  value.startsWith("--media-limit="),
);
const mediaLimit = limitArgument
  ? Number(limitArgument.split("=")[1])
  : Infinity;
const {
  MONGODB_URI,
  MONGODB_DB_NAME = "radio_pacis",
  CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET,
} = process.env;
if (!MONGODB_URI) throw new Error("MONGODB_URI is missing.");
if (
  !skipMedia &&
  (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET)
)
  throw new Error("Cloudinary credentials are required for media migration.");

cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
  secure: true,
});
await mongoose.connect(MONGODB_URI, {
  dbName: MONGODB_DB_NAME,
  serverSelectionTimeoutMS: 15000,
});

const contentSchema = new mongoose.Schema(
  {
    type: String,
    title: String,
    slug: { type: String, unique: true },
    excerpt: String,
    body: String,
    image: String,
    category: String,
    location: String,
    closingDate: Date,
    status: String,
    featured: Boolean,
    publishedAt: Date,
    metadata: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true },
);
const mediaSchema = new mongoose.Schema(
  {
    sourceUrl: { type: String, unique: true },
    cloudinaryUrl: String,
    publicId: String,
    resourceType: String,
    format: String,
    width: Number,
    height: Number,
    bytes: Number,
    contexts: [String],
    migratedAt: Date,
  },
  { timestamps: true },
);
const Content =
  mongoose.models.Content || mongoose.model("Content", contentSchema);
const MediaAsset =
  mongoose.models.MediaAsset || mongoose.model("MediaAsset", mediaSchema);

const decode = (value) =>
  String(value || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&hellip;/g, "…")
    .replace(/\s+/g, " ")
    .trim();
const hostedMedia = (html) =>
  [
    ...String(html || "").matchAll(
      /(?:src|href)=["'](https?:\/\/[^"']+\/wp-content\/uploads\/[^"'?#]+(?:\?[^"']*)?)["']/gi,
    ),
  ].map((match) => match[1].replace(/\\$/g, ""));
const featuredUrl = (item) =>
  item?._embedded?.["wp:featuredmedia"]?.[0]?.source_url || "";
const categoryName = (item) =>
  item?._embedded?.["wp:term"]?.flat()?.find((term) => term?.name)?.name ||
  "General";

async function fetchJson(url, attempt = 1) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 RadioPacisMigration/1.0",
      Accept: "application/json",
    },
  });
  if (!response.ok) {
    if (attempt < 4) {
      await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
      return fetchJson(url, attempt + 1);
    }
    throw new Error(`${response.status} ${url}`);
  }
  return {
    data: await response.json(),
    totalPages: Number(response.headers.get("x-wp-totalpages") || 1),
    total: Number(response.headers.get("x-wp-total") || 0),
  };
}

async function fetchAll(base) {
  const first = await fetchJson(
    `${SOURCE}/wp-json/wp/v2/${base}?per_page=100&page=1&_embed=1`,
  );
  const items = [...first.data];
  for (let page = 2; page <= first.totalPages; page++) {
    const next = await fetchJson(
      `${SOURCE}/wp-json/wp/v2/${base}?per_page=100&page=${page}&_embed=1`,
    );
    items.push(...next.data);
    if (page % 5 === 0 || page === first.totalPages)
      console.log(`[fetch] ${base}: ${items.length}/${first.total}`);
  }
  return items;
}

const imported = [];
const mediaQueue = new Map();

for (const [base, targetType] of Object.entries(typeMap)) {
  const items = await fetchAll(base);
  const operations = [];
  for (const item of items) {
    const rawHtml = item.content?.rendered || "";
    const sourceImageUrl = featuredUrl(item);
    const sources = new Set(
      [...hostedMedia(rawHtml), sourceImageUrl].filter(Boolean),
    );
    for (const sourceUrl of sources) {
      const entry = mediaQueue.get(sourceUrl) || {
        sourceUrl,
        contexts: new Set(),
        featuredFor: [],
      };
      entry.contexts.add(`${targetType}:${item.id}`);
      if (sourceUrl === sourceImageUrl)
        entry.featuredFor.push({ wordpressId: item.id, wordpressType: base });
      mediaQueue.set(sourceUrl, entry);
    }
    const slug =
      targetType === "news" ? item.slug : `${targetType}-${item.slug}`;
    const document = {
      type: targetType,
      title: decode(item.title?.rendered),
      slug,
      excerpt: decode(item.excerpt?.rendered),
      body: decode(rawHtml),
      image: "",
      category: categoryName(item),
      status: "published",
      featured: Boolean(item.sticky),
      publishedAt: new Date(item.date_gmt || item.date),
      metadata: {
        wordpressId: item.id,
        wordpressType: base,
        sourceUrl: item.link,
        sourceImageUrl,
        rawHtml,
        wordpressModifiedAt: item.modified_gmt || item.modified,
        taxonomies: {
          membertype: item.membertype || [],
          schedulefilter: item.schedulefilter || [],
          showgenre: item["qt-kentharadio-showgenre"] || [],
        },
      },
    };
    imported.push(document);
    operations.push({
      updateOne: {
        filter: {
          "metadata.wordpressId": item.id,
          "metadata.wordpressType": base,
        },
        update: { $set: document },
        upsert: true,
      },
    });
  }
  if (operations.length)
    await Content.bulkWrite(operations, { ordered: false });
  console.log(`[content] ${base} -> ${targetType}: ${items.length} upserted`);
}

if (!skipMedia) {
  const queue = [...mediaQueue.values()].slice(0, mediaLimit);
  let cursor = 0;
  let completed = 0;
  let failed = 0;
  async function upload(entry) {
    const existing = await MediaAsset.findOne({
      sourceUrl: entry.sourceUrl,
    }).lean();
    if (existing?.cloudinaryUrl) return existing;
    const extension =
      entry.sourceUrl.split("?")[0].split(".").pop()?.toLowerCase() || "";
    const resourceType = ["mp4", "webm", "mov", "mp3", "wav", "m4a"].includes(
      extension,
    )
      ? "video"
      : "image";
    const hash = createHash("sha1")
      .update(entry.sourceUrl)
      .digest("hex")
      .slice(0, 12);
    const filename = decodeURIComponent(
      entry.sourceUrl.split("?")[0].split("/").pop() || "asset",
    )
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .slice(0, 70);
    const options = {
      folder: `radio-pacis/migrated/${resourceType}`,
      public_id: `${filename}-${hash}`,
      overwrite: false,
      unique_filename: false,
      resource_type: resourceType,
      context: `source=${encodeURIComponent(entry.sourceUrl)}`,
    };
    let result;
    try {
      result = await cloudinary.uploader.upload(entry.sourceUrl, options);
    } catch {
      const response = await fetch(entry.sourceUrl, {
        headers: { "User-Agent": "Mozilla/5.0 RadioPacisMigration/1.0" },
      });
      if (!response.ok)
        throw new Error(`Media fetch failed: ${response.status}`);
      const dataUri = `data:${response.headers.get("content-type") || "application/octet-stream"};base64,${Buffer.from(await response.arrayBuffer()).toString("base64")}`;
      result = await cloudinary.uploader.upload(dataUri, options);
    }
    return MediaAsset.findOneAndUpdate(
      { sourceUrl: entry.sourceUrl },
      {
        sourceUrl: entry.sourceUrl,
        cloudinaryUrl: result.secure_url,
        publicId: result.public_id,
        resourceType: result.resource_type,
        format: result.format,
        width: result.width,
        height: result.height,
        bytes: result.bytes,
        contexts: [...entry.contexts],
        migratedAt: new Date(),
      },
      { upsert: true, returnDocument: "after" },
    );
  }
  async function worker() {
    while (cursor < queue.length) {
      const index = cursor++;
      const entry = queue[index];
      try {
        await upload(entry);
        completed++;
      } catch (error) {
        failed++;
        console.error(`[media:error] ${entry.sourceUrl} :: ${error.message}`);
      }
      if (
        (completed + failed) % 25 === 0 ||
        completed + failed === queue.length
      )
        console.log(
          `[media] ${completed + failed}/${queue.length} processed, ${failed} failed`,
        );
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));

  const assets = await MediaAsset.find({
    sourceUrl: { $in: [...mediaQueue.keys()] },
  }).lean();
  const urlMap = new Map(
    assets.map((asset) => [asset.sourceUrl, asset.cloudinaryUrl]),
  );
  const updates = imported.map((document) => {
    let rawHtml = document.metadata.rawHtml;
    for (const sourceUrl of hostedMedia(rawHtml)) {
      const replacement = urlMap.get(sourceUrl);
      if (replacement) rawHtml = rawHtml.split(sourceUrl).join(replacement);
    }
    return {
      updateOne: {
        filter: {
          "metadata.wordpressId": document.metadata.wordpressId,
          "metadata.wordpressType": document.metadata.wordpressType,
        },
        update: {
          $set: {
            image: urlMap.get(document.metadata.sourceImageUrl) || "",
            "metadata.rawHtml": rawHtml,
          },
        },
      },
    };
  });
  for (let index = 0; index < updates.length; index += 250)
    await Content.bulkWrite(updates.slice(index, index + 250), {
      ordered: false,
    });
  console.log(
    `[media] references updated with ${assets.length} Cloudinary assets`,
  );
}

const summary = await Content.aggregate([
  { $group: { _id: "$type", count: { $sum: 1 } } },
  { $sort: { _id: 1 } },
]);
console.log(
  JSON.stringify(
    {
      database: mongoose.connection.name,
      content: summary,
      mediaAssets: await MediaAsset.countDocuments(),
      queuedMedia: mediaQueue.size,
      mediaSkipped: skipMedia,
    },
    null,
    2,
  ),
);
await mongoose.disconnect();
