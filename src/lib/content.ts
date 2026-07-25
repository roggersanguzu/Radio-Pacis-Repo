import { connectDatabase, isDatabaseConfigured } from "./mongodb";
import { Content } from "@/models/Content";
import { SiteSettings } from "@/models/SiteSettings";
import { RadioStation } from "@/models/RadioStation";
import { stations as fallbackStations, type Station } from "@/data/site";
import latestNewsData from "../../latest-news.json";

type StaticNewsItem = (typeof latestNewsData)[number];

function staticNews() {
  return (latestNewsData as StaticNewsItem[]).map((item) => ({
    _id: `wordpress-${item.id}`,
    type: "news",
    title: item.title,
    slug: item.slug,
    excerpt: item.excerpt,
    body: item.body,
    image: "",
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
  image: string;
  label: string;
  headline: string;
  link: string;
  enabled: boolean;
};

export const defaultHeroSlides: HeroSlide[] = [
  {
    id: "studio-wide",
    image: "/media/home/pacis-studio-wide.jpg",
    label: "Live from Arua",
    headline: "Inside the home of Radio Pacis",
    link: "#listen-live",
    enabled: true,
  },
  {
    id: "studio-team",
    image: "/media/home/pacis-studio.jpg",
    label: "Community broadcasting",
    headline: "Local voices. Trusted conversations.",
    link: "/programmes",
    enabled: true,
  },
  {
    id: "station-cover",
    image: "/media/home/station-cover.jpg",
    label: "Peace of Christ for all",
    headline: "Broadcasting across Northern Uganda",
    link: "/about",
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
  if (!isDatabaseConfigured()) return defaultSettings;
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
            ? storedSlides.slice(0, 4)
            : defaultHeroSlides,
      }),
    );
  } catch {
    return defaultSettings;
  }
}

export async function getPublishedContent(type: string, limit = 0, skip = 0) {
  const fallback = type === "news" ? staticNews().slice(skip, limit ? skip + limit : undefined) : [];
  if (!isDatabaseConfigured()) return fallback;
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
    return JSON.parse(JSON.stringify(await query.lean()));
  } catch {
    return fallback;
  }
}

export type NewsSearch = {
  query?: string;
  category?: string;
  from?: string;
  to?: string;
  sort?: "newest" | "oldest";
  page?: number;
  limit?: number;
};
export async function searchPublishedNews(options: NewsSearch) {
  const page = Math.max(1, options.page || 1);
  const limit = Math.min(50, Math.max(6, options.limit || 18));
  const fallbackSearch = () => {
    let items = staticNews();
    const query = options.query?.trim().toLowerCase();
    if (query)
      items = items.filter((item) =>
        [item.title, item.excerpt, item.body, item.category].some((value) =>
          String(value || "").toLowerCase().includes(query),
        ),
      );
    if (options.category)
      items = items.filter((item) => item.category === options.category);
    if (options.from)
      items = items.filter((item) => new Date(item.publishedAt) >= new Date(`${options.from}T00:00:00+03:00`));
    if (options.to)
      items = items.filter((item) => new Date(item.publishedAt) <= new Date(`${options.to}T23:59:59+03:00`));
    items.sort((a, b) => (new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()) * (options.sort === "oldest" ? -1 : 1));
    const categories = [...new Set(staticNews().map((item) => item.category).filter(Boolean))].sort();
    return {
      items: items.slice((page - 1) * limit, page * limit),
      total: items.length,
      categories,
    };
  };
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
    if (options.category) filter.category = options.category;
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
      items: JSON.parse(JSON.stringify(items)),
      total,
      categories: categories.filter(Boolean).sort() as string[],
    };
  } catch {
    return fallbackSearch();
  }
}

export async function countPublishedContent(type: string) {
  if (!isDatabaseConfigured()) return type === "news" ? staticNews().length : 0;
  try {
    await connectDatabase();
    return Content.countDocuments({ type, status: "published" });
  } catch {
    return type === "news" ? staticNews().length : 0;
  }
}

export async function getPublishedContentBySlug(slug: string) {
  const fallback = staticNews().find((item) => item.slug === slug) || null;
  if (!isDatabaseConfigured()) return fallback;
  try {
    await connectDatabase();
    const stored = JSON.parse(
      JSON.stringify(
        await Content.findOne({ slug, status: "published" }).lean(),
      ),
    );
    return stored || fallback;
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
  const fallback = type === "news" ? staticNews().map(({ slug, publishedAt, updatedAt }) => ({ slug, publishedAt, updatedAt })) : [];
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
  if (!isDatabaseConfigured()) return fallbackStations;
  try {
    await connectDatabase();
    const items = await RadioStation.find({ active: true })
      .sort({ sortOrder: 1 })
      .lean();
    return items.length
      ? (JSON.parse(JSON.stringify(items)) as Station[])
      : fallbackStations;
  } catch {
    return fallbackStations;
  }
}
