import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { PageHero } from "@/components/page-hero";
import { newsItems } from "@/data/site";
import { searchPublishedNews } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { isLocale } from "@/i18n/config";
import { CloudinaryImage } from "@/components/cloudinary-image";
import { NewsFallbackVisual } from "@/components/news-fallback-visual";
import { NewsSubnav } from "@/components/news-subnav";

type Params = {
  page?: string;
  q?: string;
  category?: string;
  from?: string;
  to?: string;
  sort?: "newest" | "oldest";
};

type NewsCardItem = {
  title: string;
  category: string;
  excerpt: string;
  date: string;
  slug?: string;
  _id?: string;
  image?: string;
};

export async function generateMetadata({ searchParams }: { searchParams: Promise<Params> }): Promise<Metadata> {
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  return pageMetadata({
    title: params.q ? `Search: ${params.q}` : page > 1 ? `Northern Uganda and West Nile News, Page ${page}` : "Northern Uganda and West Nile News",
    description: "Search and read the latest trusted reporting from Arua, West Nile, Northern Uganda and the Radio Pacis newsroom.",
    path: page > 1 ? `/news?page=${page}` : "/news",
    keywords: ["Arua news", "West Nile news", "Northern Uganda news", "Radio Pacis news"],
  });
}

function pageHref(params: Params, page: number, locale: string) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value && key !== "page") query.set(key, value);
  });
  query.set("page", String(page));
  return `/${locale}/news?${query}`;
}

export default async function NewsPage({ searchParams, params: routeParams }: { searchParams: Promise<Params>; params: Promise<{ locale: string }> }) {
  const params = await searchParams;
  const requestedLocale = (await routeParams).locale;
  const locale = isLocale(requestedLocale) ? requestedLocale : "en";
  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = 18;
  const result = await searchPublishedNews({
    locale,
    query: params.q,
    category: params.category,
    from: params.from,
    to: params.to,
    sort: params.sort,
    page,
    limit: pageSize,
  });
  const searching = Boolean(params.q || params.category || params.from || params.to);
  const fallback: NewsCardItem[] = newsItems;
  const items: NewsCardItem[] = result.items.length
    ? result.items.map((item: { _id: string; slug: string; title: string; category: string; excerpt: string; image?: string; publishedAt?: string; createdAt: string }) => ({
        ...item,
        date: new Date(item.publishedAt || item.createdAt).toLocaleDateString("en-UG", { day: "numeric", month: "long", year: "numeric" }),
      }))
    : searching
      ? []
      : fallback;
  const pages = Math.max(1, Math.ceil((result.total || (searching ? 0 : fallback.length)) / pageSize));

  return <>
    <PageHero
      eyebrow="Radio Pacis newsroom"
      title="Find the story that matters."
      description="The latest reporting appears first. Search by words, topic or publication date to explore our newsroom archive."
    />
    <NewsSubnav locale={locale} activeCategory={params.category || ""} />
    <section className="content-section alt">
      <div className="container">
        <form className="news-search" action={`/${locale}/news`} method="get">
          <div className="news-search-main">
            <label htmlFor="news-q">Search the newsroom</label>
            <div>
              <input id="news-q" name="q" type="search" defaultValue={params.q} placeholder="Try Arua, education, health or a person’s name…" />
              <button>Search news</button>
            </div>
          </div>
          <details open={Boolean(params.category || params.from || params.to || params.sort === "oldest")}>
            <summary>Advanced filters</summary>
            <div className="news-filter-grid">
              <label>Topic<select name="category" defaultValue={params.category || ""}><option value="">All topics</option>{result.categories.map((category) => <option key={category}>{category}</option>)}</select></label>
              <label>Published from<input name="from" type="date" defaultValue={params.from} /></label>
              <label>Published to<input name="to" type="date" defaultValue={params.to} /></label>
              <label>Order<select name="sort" defaultValue={params.sort || "newest"}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
            </div>
          </details>
          {searching && <div className="news-search-summary"><span>{result.total.toLocaleString()} {result.total === 1 ? "story" : "stories"} found</span><Link href={`/${locale}/news`}>Clear search</Link></div>}
        </form>

        {items.length
          ? <div className="article-grid">{items.map((item, index) => {
              const href = item.slug ? `/${locale}/news/${item.slug}` : `/${locale}/news`;
              return <Link className={`article-card archive-news-card ${item.image ? "has-image" : "text-only"}`} href={href} key={item._id || `${item.title}-${index}`} aria-label={`Read ${item.title}`}>
                {item.image && <div className="article-visual archive-visual news-photo">
                  <CloudinaryImage src={item.image} alt={item.title} fill sizes="(max-width: 760px) 100vw, 33vw" loading="lazy" transformationWidth={1200} />
                  <div className="editorial-orbit" aria-hidden="true"><i /><i /><b>{String((page - 1) * pageSize + index + 1).padStart(2, "0")}</b></div>
                  <span>{item.category}</span>
                </div>}
                {!item.image && <NewsFallbackVisual category={item.category} index={(page - 1) * pageSize + index} />}
                <div>
                  <span>{item.date} · 4 min read</span>
                  <h2>{item.title}</h2>
                  <p>{item.excerpt}</p>
                  <span className="text-link">Read story <ArrowRight /></span>
                </div>
              </Link>;
            })}</div>
          : <div className="news-empty"><span>0 results</span><h2>No stories match those filters.</h2><p>Try fewer words, a wider date range or browse the complete newsroom.</p><Link className="button button-primary" href={`/${locale}/news`}>View latest news</Link></div>}

        {pages > 1 && <nav className="public-pagination" aria-label="News pages">
          <Link className={page <= 1 ? "disabled" : ""} href={pageHref(params, Math.max(1, page - 1), locale)}>← Newer</Link>
          <span>Page {page} of {pages}</span>
          <Link className={page >= pages ? "disabled" : ""} href={pageHref(params, Math.min(pages, page + 1), locale)}>Older →</Link>
        </nav>}
      </div>
    </section>
  </>;
}
