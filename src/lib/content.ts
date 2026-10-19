import { connectDatabase, isDatabaseConfigured } from "./mongodb";
import { Content } from "@/models/Content";
import { mysqlCountPublished, mysqlPublishedContent, mysqlPublishedSitemap, mysqlSearchPublishedNews, mysqlContentBySlug } from "@/lib/mysql-content";
import { SiteSettings } from "@/models/SiteSettings";
import { RadioStation } from "@/models/RadioStation";
import { mysqlGetSettings, mysqlListStations } from "@/lib/mysql-interactions";
import {
  stations as fallbackStations,
  type Station,
  withOfficialStationStream,
} from "@/data/site";
import latestNewsData from "../../latest-news.json";
import { defaultLocale, type Locale } from "@/i18n/config";
import { localizeDocument } from "@/lib/translation";
import { cloudinaryFolders, getCloudinaryFolderAssets } from "@/lib/cloudinary";

type StaticNewsItem = (typeof latestNewsData)[number];

export type PublishedContent = {
  _id: string;
  type: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  image: string;
  category: string;
  status: string;
  featured?: boolean;
  displayPlacement?: string;
  startsAt?: string;
  endsAt?: string;
  presenter?: string;
  streamUrl?: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
  location?: string;
  closingDate?: string;
  metadata: {
    audioUrl: string;
    series?: string;
    station?: string;
    time?: string;
    [key: string]: unknown;
  };
  localizations?: Record<string, unknown>;
};

function enforceUniqueNewsImages(items: PublishedContent[]) {
  const used = new Set<string>();
  return items.map((item) => {
    const image = String(item.image || "").trim();
    if (!image) return { ...item, image: "" };
    const identity = image
      .replace(/\/upload\/(?:[^/]+\/)?/i, "/upload/")
      .replace(/[?#].*$/, "")
      .toLowerCase();
    if (used.has(identity)) return { ...item, image: "" };
    used.add(identity);
    return item;
  });
}

async function attachFolderImages(items: PublishedContent[], type: string) {
  const folder =
    type === "news"
      ? cloudinaryFolders.news
      : type === "staff"
        ? cloudinaryFolders.presenters
        : null;
  if (!folder || !items.some((item) => !item.image)) return items;
  try {
    const assets = await getCloudinaryFolderAssets(folder, 100);
    return items.map((item) => {
      if (item.image) return item;
      const keys = [item.slug, item.title]
        .map((value) =>
          String(value || "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-"),
        )
        .filter(Boolean);
      const asset = assets.find((candidate) =>
        keys.some((key) =>
          candidate.publicId.toLowerCase().split("/").pop()?.includes(key),
        ),
      );
      return asset ? { ...item, image: asset.url } : item;
    });
  } catch {
    return items;
  }
}

function staticNews() {
  return (latestNewsData as StaticNewsItem[]).map((item) => ({
    _id: `wordpress-${item.id}`,
    type: "news",
    title: item.title,
    slug: item.slug,
    excerpt: item.excerpt,
    body: item.body,
    image: item.image || "",
    category: item.category || "News",
    status: "published",
    publishedAt: item.publishedAt,
    createdAt: item.publishedAt,
    updatedAt: item.publishedAt,
    metadata: {
      wordpressId: item.id,
      rawHtml: item.body,
      sourceUrl: `https://www.radiopacis.org/${item.slug}/`,
    },
  }));
}

export type HeroSlide = {
  id: string;
  kind?: "editorial" | "image_ad" | "text_ad";
  image: string;
  label: string;
  headline: string;
  link: string;
  enabled: boolean;
};

export const defaultHeroSlides: HeroSlide[] = [
  {
    id: "studio-wide",
    kind: "editorial",
    image: "/media/home/pacis-studio-wide.jpg",
    label: "Live from Arua",
    headline: "Inside the home of Radio Pacis",
    link: "#listen-live",
    enabled: true,
  },
  {
    id: "studio-team",
    kind: "editorial",
    image: "/media/home/pacis-studio.jpg",
    label: "Community broadcasting",
    headline: "Local voices. Trusted conversations.",
    link: "/programmes",
    enabled: true,
  },
  {
    id: "station-cover",
    kind: "editorial",
    image: "/media/home/station-cover.jpg",
    label: "Peace of Christ for all",
    headline: "Broadcasting across Northern Uganda",
    link: "/about",
    enabled: true,
  },
  {
    id: "captivation-zone",
    kind: "editorial",
    image: "/media/programmes/captivation-zone.jpg",
    label: "Live from 101.4 FM Gulu",
    headline: "Presenters connecting the Acholi sub-region",
    link: "/programmes",
    enabled: true,
  },
  {
    id: "sunset-flavor",
    kind: "editorial",
    image: "/media/programmes/sunset-flavor.jpg",
    label: "On air across West Nile",
    headline: "Radio made by the voices our listeners know",
    link: "/programmes",
    enabled: true,
  },
  {
    id: "pacis-drive",
    kind: "editorial",
    image: "/media/programmes/pacis-drive.jpg",
    label: "Inside Radio Pacis",
    headline: "Music, conversation and community every day",
    link: "/programmes",
    enabled: true,
  },
];

export const defaultSettings = {
  heroEyebrow: "Live from the heart of Northern Uganda",
  heroLineOne: "A voice for peace.",
  heroLineTwo: "A home for everyone.",
  heroDescription:
    "News that matters. Conversations that connect. Music that moves us. Broadcasting from Arua to millions across West Nile and beyond.",
  announcement: "Broadcasting peace, 24 hours a day",
  primaryColor: "#b5182b",
  accentColor: "#f2a33a",
  adminPrimaryColor: "#b5182b",
  adminAccentColor: "#f0ad54",
  adminSidebarColor: "#0d1728",
  adminBackgroundColor: "#f1f3f7",
  adminCardColor: "#ffffff",
  contactPhone: "+256 393 273 491",
  contactEmail: "info@radiopacis.org",
  whatsappNumber: "256777582951",
  heroSlides: defaultHeroSlides,
};

export async function getSiteSettings() {
  const withCloudinaryBanners = async <T extends typeof defaultSettings>(
    settings: T,
  ): Promise<T> => {
    try {
      const banners = await getCloudinaryFolderAssets(
        cloudinaryFolders.studioBanners,
        10,
      );
      if (!banners.length) return settings;
      return {
        ...settings,
        heroSlides: banners.map((asset, index) => ({
          id: asset.publicId,
          image: asset.url,
          label: settings.heroSlides[index]?.label || "Radio Pacis",
          headline:
            settings.heroSlides[index]?.headline ||
            asset.alt ||
            "Live from Northern Uganda",
          link: settings.heroSlides[index]?.link || "#listen-live",
          enabled: true,
        })),
      } as T;
    } catch {
      return settings;
    }
  };
  if (process.env.CONTENT_STORAGE === "mysql") {
    try {
      const stored = await mysqlGetSettings();
      const slides = Array.isArray(stored?.heroSlides) ? stored.heroSlides as HeroSlide[] : [];
      return { ...defaultSettings, ...(stored || {}), heroSlides: slides.length ? slides.slice(0, 10) : defaultHeroSlides };
    } catch (error) { console.error("MySQL site settings read failed", error instanceof Error ? error.message : error); return defaultSettings; }
  }
  if (!isDatabaseConfigured()) return withCloudinaryBanners(defaultSettings);
  try {
    await connectDatabase();
    const stored = await SiteSettings.findOne({ key: "primary" }).lean();
    const storedSlides = (stored as { heroSlides?: HeroSlide[] } | null)
      ?.heroSlides;
    return JSON.parse(
        JSON.stringify({
          ...defaultSettings,
          ...(stored || {}),
          heroSlides:
            Array.isArray(storedSlides) && storedSlides.length
              ? storedSlides.slice(0, 10)
              : defaultHeroSlides,
        }),
      );
  } catch {
    return defaultSettings;
  }
}

export async function getPublishedContent(
  type: string,
  limit = 0,
  skip = 0,
  locale: Locale = defaultLocale,
): Promise<PublishedContent[]> {
  const fallback =
    type === "news"
      ? staticNews().slice(skip, limit ? skip + limit : undefined)
      : [];
  if (process.env.CONTENT_STORAGE === "mysql") {
    try {
      const items = (await mysqlPublishedContent(type, limit, skip)).map((item) => localizeDocument(item, locale));
      return type === "news" ? enforceUniqueNewsImages(items) : items;
    } catch (error) {
      console.error("MySQL content read failed", error instanceof Error ? error.message : error);
      return fallback as unknown as PublishedContent[];
    }
  }
  if (!isDatabaseConfigured()) {
    const items = fallback.map((item) =>
      localizeDocument(item, locale),
    ) as unknown as PublishedContent[];
    const withFolderImages = await attachFolderImages(items, type);
    return type === "news"
      ? enforceUniqueNewsImages(withFolderImages)
      : withFolderImages;
  }
  try {
    await connectDatabase();
    const query = Content.find({ type, status: "published" })
      .sort(
        type === "news"
          ? { publishedAt: -1, createdAt: -1 }
          : { featured: -1, publishedAt: -1, createdAt: -1 },
      )
      .skip(skip);
    if (limit) query.limit(limit);
    const items = (
      JSON.parse(JSON.stringify(await query.lean())) as PublishedContent[]
    ).map((item) => localizeDocument(item, locale));
    const withFolderImages = await attachFolderImages(items, type);
    return type === "news"
      ? enforceUniqueNewsImages(withFolderImages)
      : withFolderImages;
  } catch {
    return fallback as unknown as PublishedContent[];
  }
}

export type NewsSearch = {
  locale?: Locale;
  query?: string;
  category?: string;
  from?: string;
  to?: string;
  sort?: "newest" | "oldest";
  page?: number;
  limit?: number;
};
export type NewsSearchResult = {
  items: PublishedContent[];
  total: number;
  categories: string[];
};

const primaryNewsroomCategoryPattern = /^(?:political|politics|governance|national|international|world|religious|religion|faith|church|sports?|environment|climate|health|medical)$/i;

function newsroomCategoryPattern(category: string) {
  switch (category.trim().toLowerCase()) {
    case "political": return /^(?:political|politics|governance|national)$/i;
    case "international": return /^(?:international|world)$/i;
    case "religious": return /^(?:religious|religion|faith|church)$/i;
    case "sports": return /^sports?$/i;
    case "environment": return /^(?:environment|climate)$/i;
    case "health": return /^(?:health|medical)$/i;
    case "others": return null;
    default: return new RegExp(`^${category.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
  }
}

function matchesNewsroomCategory(actual: string, selected: string) {
  const pattern = newsroomCategoryPattern(selected);
  return pattern ? pattern.test(actual) : !primaryNewsroomCategoryPattern.test(actual);
}

export async function searchPublishedNews(
  options: NewsSearch,
): Promise<NewsSearchResult> {
  const page = Math.max(1, options.page || 1);
  const limit = Math.min(50, Math.max(6, options.limit || 18));
  const fallbackSearch = () => {
    let items = staticNews();
    const query = options.query?.trim().toLowerCase();
    if (query)
      items = items.filter((item) =>
        [item.title, item.excerpt, item.body, item.category].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(query),
        ),
      );
    if (options.category)
      items = items.filter((item) => matchesNewsroomCategory(String(item.category || ""), options.category!));
    if (options.from)
      items = items.filter(
        (item) =>
          new Date(item.publishedAt) >=
          new Date(`${options.from}T00:00:00+03:00`),
      );
    if (options.to)
      items = items.filter(
        (item) =>
          new Date(item.publishedAt) <=
          new Date(`${options.to}T23:59:59+03:00`),
      );
    items.sort(
      (a, b) =>
        (new Date(b.publishedAt).getTime() -
          new Date(a.publishedAt).getTime()) *
        (options.sort === "oldest" ? -1 : 1),
    );
    const categories = [
      ...new Set(
        staticNews()
          .map((item) => item.category)
          .filter(Boolean),
      ),
    ].sort();
    return {
      items: enforceUniqueNewsImages(
        items
          .slice((page - 1) * limit, page * limit)
          .map((item) =>
            localizeDocument(item, options.locale || defaultLocale),
          ) as unknown as PublishedContent[],
      ),
      total: items.length,
      categories,
    };
  };
  if (process.env.CONTENT_STORAGE === "mysql") {
    try {
      const result = await mysqlSearchPublishedNews({ ...options, page, limit });
      return { ...result, items: enforceUniqueNewsImages(result.items.map((item) => localizeDocument(item, options.locale || defaultLocale))) };
    } catch (error) {
      console.error("MySQL news search failed", error instanceof Error ? error.message : error);
      return fallbackSearch();
    }
  }
  if (!isDatabaseConfigured()) return fallbackSearch();
  try {
    await connectDatabase();
    const filter: Record<string, unknown> = {
      type: "news",
      status: "published",
    };
    const escaped = options.query
      ?.trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (escaped)
      filter.$or = ["title", "excerpt", "body", "category", "location"].map(
        (field) => ({ [field]: { $regex: escaped, $options: "i" } }),
      );
    if (options.category) {
      const categoryPattern = newsroomCategoryPattern(options.category);
      filter.category = categoryPattern || { $not: primaryNewsroomCategoryPattern };
    }
    if (options.from || options.to) {
      const publishedAt: Record<string, Date> = {};
      if (options.from)
        publishedAt.$gte = new Date(`${options.from}T00:00:00+03:00`);
      if (options.to)
        publishedAt.$lte = new Date(`${options.to}T23:59:59+03:00`);
      filter.publishedAt = publishedAt;
    }
    const direction = options.sort === "oldest" ? 1 : -1;
    const [items, total, categories] = await Promise.all([
      Content.find(filter)
        .sort({ publishedAt: direction, createdAt: direction })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Content.countDocuments(filter),
      Content.distinct("category", {
        type: "news",
        status: "published",
        category: { $ne: "" },
      }),
    ]);
    return {
      items: enforceUniqueNewsImages(
        (JSON.parse(JSON.stringify(items)) as PublishedContent[]).map((item) =>
          localizeDocument(item, options.locale || defaultLocale),
        ),
      ),
      total,
      categories: categories.filter(Boolean).sort() as string[],
    };
  } catch {
    return fallbackSearch();
  }
}

export async function countPublishedContent(type: string) {
  if (process.env.CONTENT_STORAGE === "mysql") {
    try { return await mysqlCountPublished(type); }
    catch (error) { console.error("MySQL content count failed", error instanceof Error ? error.message : error); return type === "news" ? staticNews().length : 0; }
  }
  if (!isDatabaseConfigured()) return type === "news" ? staticNews().length : 0;
  try {
    await connectDatabase();
    return Content.countDocuments({ type, status: "published" });
  } catch {
    return type === "news" ? staticNews().length : 0;
  }
}

export async function getPublishedContentBySlug(
  slug: string,
  locale: Locale = defaultLocale,
) {
  const fallback = staticNews().find((item) => item.slug === slug) || null;
  if (process.env.CONTENT_STORAGE === "mysql") {
    try {
      const stored = await mysqlContentBySlug(slug);
      return stored ? localizeDocument(stored, locale) : fallback ? localizeDocument(fallback, locale) : null;
    } catch (error) {
      console.error("MySQL content lookup failed", error instanceof Error ? error.message : error);
      return fallback;
    }
  }
  if (!isDatabaseConfigured())
    return fallback ? localizeDocument(fallback, locale) : null;
  try {
    await connectDatabase();
    const stored = JSON.parse(
      JSON.stringify(
        await Content.findOne({ slug, status: "published" }).lean(),
      ),
    );
    return stored
      ? localizeDocument(stored, locale)
      : fallback
        ? localizeDocument(fallback, locale)
        : null;
  } catch {
    return fallback;
  }
}

export type SitemapContentEntry = {
  slug: string;
  image?: string;
  featured?: boolean;
  publishedAt?: string;
  updatedAt?: string;
};

export async function getPublishedSitemapEntries(
  type: string,
): Promise<SitemapContentEntry[]> {
  const fallback =
    type === "news"
      ? staticNews().map(({ slug, publishedAt, updatedAt }) => ({
          slug,
          publishedAt,
          updatedAt,
        }))
      : [];
  if (process.env.CONTENT_STORAGE === "mysql") {
    try { return await mysqlPublishedSitemap(type); }
    catch (error) { console.error("MySQL sitemap query failed", error instanceof Error ? error.message : error); return fallback; }
  }
  if (!isDatabaseConfigured()) return fallback;
  try {
    await connectDatabase();
    const items = await Content.find({ type, status: "published" })
      .select({
        slug: 1,
        image: 1,
        featured: 1,
        publishedAt: 1,
        updatedAt: 1,
        _id: 0,
      })
      .sort({ publishedAt: -1 })
      .lean();
    return JSON.parse(JSON.stringify(items)) as SitemapContentEntry[];
  } catch {
    return fallback;
  }
}

export async function getLiveStations(): Promise<Station[]> {
  const withCloudinaryLogos = async (stations: Station[]) => {
    const correctlyMappedStations = stations.map(withOfficialStationStream);
    try {
      const assets = await getCloudinaryFolderAssets(
        cloudinaryFolders.stationLogos,
        20,
      );
      return correctlyMappedStations.map((station) => {
        const location = station.location
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-");
        const asset = assets.find((candidate) =>
          candidate.publicId.toLowerCase().split("/").pop()?.includes(location),
        );
        return asset ? { ...station, artwork: asset.url } : station;
      });
    } catch {
      return correctlyMappedStations;
    }
  };
  if (process.env.CONTENT_STORAGE === "mysql") {
    try {
      const items = await mysqlListStations(true);
      return items.length ? items.map(withOfficialStationStream) : fallbackStations.map(withOfficialStationStream);
    } catch (error) { console.error("MySQL station read failed", error instanceof Error ? error.message : error); return fallbackStations.map(withOfficialStationStream); }
  }
  if (!isDatabaseConfigured()) return withCloudinaryLogos(fallbackStations);
  try {
    await connectDatabase();
    const items = await RadioStation.find({ active: true })
      .sort({ sortOrder: 1 })
      .lean();
    return items.length
      ? withCloudinaryLogos(JSON.parse(JSON.stringify(items)) as Station[])
      : withCloudinaryLogos(fallbackStations);
  } catch {
    return withCloudinaryLogos(fallbackStations);
  }
}
