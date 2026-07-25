import fs from "node:fs";
import mongoose from "mongoose";

process.loadEnvFile(".env");
try {
  process.loadEnvFile(".env.local");
} catch {}

const SOURCE = "https://www.radiopacis.org";

const decode = (value) =>
  String(value || "")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;|&#8217;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&hellip;/g, "…")
    .replace(/\s+/g, " ")
    .trim();

async function run() {
  const from = process.env.NEWS_FROM || "2026-07-21";
  const to = process.env.NEWS_TO || "2026-07-25";
  const params = new URLSearchParams({
    per_page: "100",
    _embed: "1",
    after: `${from}T00:00:00`,
    before: `${to}T23:59:59`,
  });
  console.log(`[sync] Fetching posts from ${SOURCE} dated ${from} through ${to} ...`);
  const res = await fetch(`${SOURCE}/wp-json/wp/v2/posts?${params}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const posts = await res.json();

  const items = posts.map((p) => {
    const title = decode(p.title.rendered);
    const rawHtml = p.content?.rendered || p.excerpt?.rendered || "";
    const excerpt = decode(p.excerpt?.rendered || rawHtml).slice(0, 190) + "…";
    const publishedAt = new Date(p.date);
    const dateStr = publishedAt.toLocaleDateString("en-UG", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    const slug = p.slug;
    const category =
      p._embedded?.["wp:term"]?.flat()?.find((t) => t?.name)?.name || "News";
    const image = p._embedded?.["wp:featuredmedia"]?.[0]?.source_url || "";
    return {
      id: p.id,
      title,
      excerpt,
      body: rawHtml,
      date: dateStr,
      publishedAt,
      slug,
      category,
      image,
    };
  });

  console.log(`[sync] Fetched ${items.length} news stories.`);
  fs.writeFileSync("latest-news.json", JSON.stringify(items, null, 2));

  const { MONGODB_URI, MONGODB_DB_NAME = "radio_pacis" } = process.env;
  if (MONGODB_URI) {
    console.log("[sync] Connecting to MongoDB to upsert stories...");
    await mongoose.connect(MONGODB_URI, {
      dbName: MONGODB_DB_NAME,
      serverSelectionTimeoutMS: 10000,
    });
    const Content =
      mongoose.models.Content ||
      mongoose.model("Content", new mongoose.Schema({}, { strict: false }));

    let upserted = 0;
    for (const item of items) {
      await Content.updateOne(
        { slug: item.slug },
        {
          $set: {
            type: "news",
            title: item.title,
            slug: item.slug,
            excerpt: item.excerpt,
            body: item.body,
            category: item.category,
            image: item.image,
            status: "published",
            publishedAt: item.publishedAt,
            "metadata.wordpressId": item.id,
          },
        },
        { upsert: true },
      );
      upserted++;
    }
    console.log(
      `[sync] Successfully upserted ${upserted} stories into MongoDB!`,
    );
    await mongoose.disconnect();
  } else {
    console.log(
      "[sync] Note: MONGODB_URI not set. Latest news saved to static data and latest-news.json.",
    );
  }
}

run().catch((err) => {
  console.error("[sync:error]", err);
  process.exit(1);
});
