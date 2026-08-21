import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/page-hero";
import { JsonLd } from "@/components/json-ld";
import { getPublishedContentBySlug } from "@/lib/content";
import { absoluteUrl, siteName } from "@/lib/seo";
import sanitizeHtml from "sanitize-html";
import { BackButton } from "@/components/ui/BackButton";
import { isLocale } from "@/i18n/config";
import { canonicalNewsroomCategory, NewsSubnav } from "@/components/news-subnav";

type Props = { params: Promise<{ locale: string; slug: string }> };
function plainText(value: unknown) {
  return sanitizeHtml(String(value || ""), { allowedTags: [], allowedAttributes: {} })
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;|&apos;|&#8217;/g, "'")
    .replace(/&quot;|&#8220;|&#8221;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const item = await getPublishedContentBySlug(slug, isLocale(locale) ? locale : "en");
  if (!item || item.type !== "news") return { title: "Story not found", robots: { index: false, follow: false } };
  const description = plainText(item.excerpt || `Read ${item.title} from the Radio Pacis Newsroom.`).slice(0, 180);
  const image = item.image || "";
  const url = absoluteUrl(`/${locale}/news/${slug}`);
  const publishedTime = new Date(item.publishedAt || item.createdAt).toISOString();
  const modifiedTime = new Date(item.updatedAt || item.publishedAt || item.createdAt).toISOString();
  return {
    title: item.title,
    description,
    keywords: [item.category || "News", "Radio Pacis", "Uganda news", "West Nile news"],
    alternates: { canonical: url, languages: Object.fromEntries(["en", "sw", "ar", "fr"].map(code => [code, absoluteUrl(`/${code}/news/${slug}`)])) },
    authors: [{ name: "Radio Pacis Newsroom", url: absoluteUrl("/news") }],
    openGraph: { type: "article", title: item.title, description, url, siteName, locale: "en_UG", publishedTime, modifiedTime, section: item.category || "News", ...(image ? { images: [{ url: image, alt: item.title }] } : {}) },
    twitter: { card: image ? "summary_large_image" : "summary", title: item.title, description, ...(image ? { images: [image] } : {}), creator: "@radiopacisnews" },
  };
}

export default async function StoryPage({ params }: Props) {
  const { locale, slug } = await params;
  const item = await getPublishedContentBySlug(slug, isLocale(locale) ? locale : "en");
  if (!item || item.type !== "news") notFound();
  const published = new Date(item.publishedAt || item.createdAt);
  const modified = new Date(item.updatedAt || item.publishedAt || item.createdAt);
  const date = published.toLocaleDateString("en-UG", { day: "numeric", month: "long", year: "numeric" });
  const image = item.image || "";
  const articleUrl = absoluteUrl(`/${locale}/news/${slug}`);
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsArticle",
        "@id": `${articleUrl}#article`,
        headline: item.title,
        description: item.excerpt,
        ...(image ? { image: [image.startsWith("http") ? image : absoluteUrl(image)] } : {}),
        datePublished: published.toISOString(),
        dateModified: modified.toISOString(),
        articleSection: item.category || "News",
        mainEntityOfPage: { "@type": "WebPage", "@id": articleUrl },
        author: { "@type": "Organization", name: "Radio Pacis Newsroom", url: absoluteUrl("/news") },
        publisher: { "@type": "Organization", "@id": `${absoluteUrl("/")}#organization`, name: "Radio Pacis", logo: { "@type": "ImageObject", url: absoluteUrl("/brand/radio-pacis-favicon.png") } },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "News", item: absoluteUrl("/news") },
          { "@type": "ListItem", position: 3, name: item.title, item: articleUrl },
        ],
      },
    ],
  };
  const richContent = sanitizeHtml(String(item.metadata?.rawHtml || item.body || ""), { allowedTags: ["p","div","span","br","h2","h3","h4","h5","ul","ol","li","strong","em","b","i","blockquote","a","figure","figcaption","img","video","audio","source","iframe"], allowedAttributes: { a: ["href","target","rel"], img: ["src","alt","width","height","loading"], video: ["src","controls","poster"], audio: ["src","controls"], source: ["src","type"], iframe: ["src","title","allow","allowfullscreen","width","height"] }, allowedSchemes: ["http","https","mailto"], allowedIframeHostnames: ["www.youtube.com","youtube.com","www.radiopacis.org"], transformTags: { a: (_tagName, attribs) => ({ tagName: "a", attribs: { ...attribs, rel: "noopener noreferrer" } }) } });
  const excerpt = plainText(item.excerpt);
  return <><JsonLd data={structuredData} /><PageHero eyebrow={plainText(item.category) || "News"} title={plainText(item.title)} description={`${date} · Radio Pacis Newsroom`} /><NewsSubnav locale={locale} activeCategory={canonicalNewsroomCategory(String(item.category || ""))} /><article className="content-section story-page"><div className="container"><BackButton label="Back to news" />{item.image && <div className="story-image"><Image src={item.image} alt={plainText(item.title)} fill priority sizes="(max-width: 900px) 100vw, 900px" /></div>}<div className="story-body">{excerpt && <p className="story-lead">{excerpt}</p>}{richContent ? <div className="story-rich" dangerouslySetInnerHTML={{ __html: richContent }} /> : <p>Article details are being prepared by the Radio Pacis Newsroom.</p>}</div></div></article></>;
}
