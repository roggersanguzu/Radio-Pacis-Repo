import sanitizeHtml from "sanitize-html";
import * as cheerio from "cheerio";
import { connectDatabase } from "@/lib/mongodb";
import { configureCloudinary } from "@/lib/cloudinary";
import { buildLocalizations } from "@/lib/translation";
import { Content } from "@/models/Content";
import { NewsArticle } from "@/models/NewsArticle";
import { mysqlCreateContent, mysqlFindNewsContent, mysqlSlugExists, mysqlUpdateContent } from "@/lib/mysql-content";
import { mysqlUpsertNewsArticle } from "@/lib/mysql-workflows";
import { mysqlStoreMedia } from "@/lib/mysql-media";

const DEFAULT_SOURCE = "https://www.radiopacis.org";

type WordPressPost = {
  id: number;
  slug: string;
  link: string;
  guid?: { rendered?: string };
  date_gmt?: string;
  date: string;
  modified_gmt?: string;
  title: { rendered: string };
  excerpt?: { rendered?: string };
  content?: { rendered?: string };
  _embedded?: {
    "wp:featuredmedia"?: Array<{ source_url?: string; alt_text?: string }>;
    "wp:term"?: Array<Array<{ name?: string }>>;
  };
};

async function crawlArticle(
  url: string,
  source: string,
): Promise<WordPressPost> {
  const response = await fetch(url, {
    headers: {
      Accept: "text/html",
      "User-Agent":
        "RadioPacisOfficialArchiveBot/2.0 (+https://radiopacis.org)",
    },
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  });
  if (!response.ok)
    throw new Error(`Article crawl returned HTTP ${response.status}`);
  const html = await response.text();
  const $ = cheerio.load(html);
  const canonical = $("link[rel=canonical]").attr("href") || url;
  const title =
    $("meta[property='og:title']").attr("content") ||
    $("article h1, main h1, .entry-title").first().text();
  const bodyNode = $(
    "article .entry-content, article .post-content, main .entry-content, .single-post-content",
  ).first();
  bodyNode.find("script,style,form,nav,.sharedaddy,.post-navigation").remove();
  const date =
    $("meta[property='article:published_time']").attr("content") ||
    $("time[datetime]").first().attr("datetime") ||
    new Date().toISOString();
  const slug =
    new URL(canonical, source).pathname.split("/").filter(Boolean).pop() ||
    `story-${Date.now()}`;
  const image =
    $("meta[property='og:image']").attr("content") ||
    bodyNode.find("img").first().attr("src") ||
    "";
  return {
    id:
      Number(
        $("body")
          .attr("class")
          ?.match(/postid-(\d+)/)?.[1],
      ) ||
      Math.abs(
        [...canonical].reduce(
          (sum, char) => (sum << 5) - sum + char.charCodeAt(0),
          0,
        ),
      ),
    slug,
    link: canonical,
    date,
    title: { rendered: title },
    excerpt: { rendered: bodyNode.find("p").first().text() },
    content: { rendered: bodyNode.html() || "" },
    _embedded: {
      "wp:featuredmedia": image
        ? [{ source_url: new URL(image, source).toString() }]
        : [],
    },
  };
}

async function crawlHomepage(source: string, limit: number) {
  const response = await fetch(source, {
    headers: {
      Accept: "text/html",
      "User-Agent":
        "RadioPacisOfficialArchiveBot/2.0 (+https://radiopacis.org)",
    },
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  });
  if (!response.ok)
    throw new Error(`Official homepage returned HTTP ${response.status}`);
  const $ = cheerio.load(await response.text());
  const links = new Set<string>();
  $("article a[href], .latest-news a[href], h3 a[href]").each((_, node) => {
    const href = $(node).attr("href");
    if (!href) return;
    const url = new URL(href, source);
    if (
      url.origin === new URL(source).origin &&
      !/\/(about|staff|programmes|careers|contact|support)(\/|$)/i.test(
        url.pathname,
      )
    )
      links.add(url.toString());
  });
  const posts: WordPressPost[] = [];
  for (const link of [...links].slice(0, limit)) {
    try {
      posts.push(await crawlArticle(link, source));
    } catch (error) {
      console.warn("Skipping unreadable official article", link, error);
    }
  }
  return posts;
}

function plainText(value = "") {
  return sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} })
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;|&apos;|&#8217;/g, "'")
    .replace(/&quot;|&#8220;|&#8221;/g, '"')
    .replace(/&hellip;/g, "…")
    .replace(/\s+/g, " ")
    .trim();
}

async function ingestImage(sourceUrl: string, wordpressId: number) {
  if (!sourceUrl) return "";
  if (process.env.CONTENT_STORAGE === "mysql") {
    try {
      const response = await fetch(sourceUrl, { signal: AbortSignal.timeout(15000), cache: "no-store", headers: { Accept: "image/avif,image/webp,image/png,image/jpeg,image/gif" } });
      if (!response.ok) throw new Error(`Image fetch returned HTTP ${response.status}`);
      const mimeType = (response.headers.get("content-type") || "").split(";", 1)[0].toLowerCase();
      if (!new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]).has(mimeType)) throw new Error("The source did not return a supported image type.");
      const buffer = Buffer.from(await response.arrayBuffer());
      if (!buffer.length || buffer.length > 8 * 1024 * 1024) throw new Error("The source image exceeds the 8 MB MySQL media limit.");
      return (await mysqlStoreMedia({ buffer, filename: `wordpress-${wordpressId}.${mimeType.split("/")[1]}`, mimeType, resourceType: "image", contexts: ["news-ingestion"] })).url;
    } catch (error) {
      console.warn("MySQL news image upload failed; skipping this article", sourceUrl, error instanceof Error ? error.message : error);
      throw error;
    }
  }
  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  )
    return sourceUrl;
  try {
    const result = await configureCloudinary().uploader.upload(sourceUrl, {
      resource_type: "image",
      folder: "radio-pacis/news-thumbnails",
      public_id: `wordpress-${wordpressId}`,
      overwrite: false,
      unique_filename: false,
      use_filename: false,
      tags: ["news", "wordpress-ingestion"],
    });
    return result.secure_url;
  } catch (error) {
    console.warn(
      "News image ingestion fallback",
      sourceUrl,
      error instanceof Error ? error.message : error,
    );
    return sourceUrl;
  }
}

export type NewsIngestionResult = {
  fetched: number;
  created: number;
  updated: number;
  skipped: number;
  failed: number;
  source: string;
  page: number;
  totalPages: number;
};

export async function ingestLatestNews(
  options: { source?: string; limit?: number; page?: number } = {},
): Promise<NewsIngestionResult> {
  const source = (
    options.source ||
    process.env.RADIO_PACIS_NEWS_SOURCE ||
    DEFAULT_SOURCE
  ).replace(/\/$/, "");
  const limit = Math.min(
    100,
    Math.max(1, options.limit || Number(process.env.NEWS_INGEST_LIMIT) || 20),
  );
  const page = Math.max(1, options.page || 1);
  const url = new URL(`${source}/wp-json/wp/v2/posts`);
  url.searchParams.set("per_page", String(limit));
  url.searchParams.set("page", String(page));
  url.searchParams.set("_embed", "1");
  url.searchParams.set("orderby", "date");
  url.searchParams.set("order", "desc");
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "RadioPacisNewsIngestion/2.0",
    },
    signal: AbortSignal.timeout(25_000),
    cache: "no-store",
  }).catch(() => null);
  const usingRest = Boolean(response?.ok);
  const posts = usingRest
    ? ((await response!.json()) as WordPressPost[])
    : await crawlHomepage(source, limit);
  const totalPages = usingRest
    ? Math.max(1, Number(response!.headers.get("x-wp-totalpages")) || 1)
    : 1;
  if (process.env.CONTENT_STORAGE !== "mysql") await connectDatabase();
  let created = 0;
  let updated = 0;
  let skipped = 0;
  let failed = 0;

  for (let start = 0; start < posts.length; start += 4) {
    await Promise.all(
      posts.slice(start, start + 4).map(async (post) => {
        try {
          const sourceUrl = post.link || `${source}/${post.slug}/`;
          const sourceGuid = post.guid?.rendered || `wordpress:${post.id}`;
          const title =
            plainText(post.title.rendered) ||
            `Radio Pacis News Update ${post.id}`;
          const existing = (process.env.CONTENT_STORAGE === "mysql" ? await mysqlFindNewsContent(sourceUrl,sourceGuid,post.id,post.slug,title) : await Content.findOne({
            type: "news",
            $or: [
              { "metadata.sourceUrl": sourceUrl },
              { "metadata.sourceGuid": sourceGuid },
              { "metadata.wordpressId": post.id },
              { slug: post.slug },
              {
                title: {
                  $regex: `^${title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
                  $options: "i",
                },
              },
            ],
          }).lean()) as Record<string, unknown> | null;
          const sourceModifiedAt = new Date(
            post.modified_gmt || post.date_gmt || post.date,
          );
          const priorModified =
            existing &&
            (existing.metadata as Record<string, unknown> | undefined)
              ?.sourceModifiedAt;
          if (
            existing &&
            priorModified &&
            new Date(String(priorModified)).getTime() >=
              sourceModifiedAt.getTime()
          ) {
            skipped++;
            return;
          }
          const slugCollision = !existing && (process.env.CONTENT_STORAGE === "mysql" ? await mysqlSlugExists(post.slug) : await Content.exists({ slug: post.slug }));
          const contentSlug = existing
            ? String(existing.slug || post.slug)
            : slugCollision
              ? `${post.slug}-news-${post.id}`
              : post.slug;

          const rawBody = post.content?.rendered || "";
          const excerpt = plainText(post.excerpt?.rendered || rawBody).slice(
            0,
            260,
          );
          const category =
            post._embedded?.["wp:term"]?.flat().find((term) => term?.name)
              ?.name || "News";
          const sourceImage =
            post._embedded?.["wp:featuredmedia"]?.[0]?.source_url || "";
          const image = sourceImage
            ? await ingestImage(sourceImage, post.id)
            : "";
          const base = { title, excerpt, body: rawBody, category };
          const localizations = await buildLocalizations(
            base,
            (existing?.localizations || {}) as Parameters<
              typeof buildLocalizations
            >[1],
          );
          const update = {
            type: "news",
            title,
            slug: contentSlug,
            excerpt,
            body: rawBody,
            image,
            category,
            localizations,
            status: "published",
            publishedAt: new Date(post.date_gmt || post.date),
            metadata: {
              ...((existing?.metadata || {}) as object),
              wordpressId: post.id,
              sourceUrl,
              sourceGuid,
              sourceImage,
              sourceModifiedAt,
              ingestionSource: usingRest ? "wordpress-rest" : "html-crawl",
            },
          };
          if (process.env.CONTENT_STORAGE === "mysql") {
            await mysqlUpsertNewsArticle({ sourceUrl, sourceGuid, sourceId: String(post.id), sourceModifiedAt, title, slug: post.slug, excerpt, body: rawBody, category, publishedAt: new Date(post.date_gmt || post.date), sourceImage, cloudinaryImage: image, localizations, ingestionMethod: usingRest ? "wordpress-rest" : "html-crawl" });
            if (existing) await mysqlUpdateContent(String((existing as { _id?: string })._id), update);
            else await mysqlCreateContent(update, "news-ingestion");
          } else {
          await NewsArticle.findOneAndUpdate(
            { $or: [{ sourceUrl }, { title }] },
            {
              $set: {
                sourceUrl,
                sourceGuid,
                sourceId: String(post.id),
                sourceModifiedAt,
                title,
                slug: post.slug,
                excerpt,
                body: rawBody,
                category,
                publishedAt: new Date(post.date_gmt || post.date),
                sourceImage,
                cloudinaryImage: image,
                localizations,
                ingestionMethod: usingRest ? "wordpress-rest" : "html-crawl",
              },
            },
            { upsert: true, returnDocument: "after", runValidators: true },
          );
          if (existing) {
            await Content.updateOne({ _id: existing._id }, { $set: update });
            updated++;
          } else {
            await Content.create(update);
            created++;
          }
          }
        } catch (error) {
          failed++;
          console.error(
            "Skipping failed official news item",
            post.link || post.slug,
            error instanceof Error ? error.message : error,
          );
        }
      }),
    );
  }
  return {
    fetched: posts.length,
    created,
    updated,
    skipped,
    failed,
    source,
    page,
    totalPages,
  };
}
