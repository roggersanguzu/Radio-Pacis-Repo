import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { PageHero } from "@/components/page-hero";
import { newsItems, programmes } from "@/data/site";
import { countPublishedContent, getPublishedContent } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ page?: string }> }): Promise<Metadata> {
  const page = Math.max(1, Number((await searchParams).page) || 1);
  return pageMetadata({ title: page > 1 ? `Northern Uganda and West Nile News, Page ${page}` : "Northern Uganda and West Nile News", description: "Read trusted local news and community reporting from Arua, West Nile, Northern Uganda and the Radio Pacis newsroom.", path: page > 1 ? `/news?page=${page}` : "/news", keywords: ["Arua news", "West Nile news", "Northern Uganda news", "Radio Pacis news"] });
}
type NewsCardItem = { title: string; category: string; excerpt: string; date: string; slug?: string; image?: string; _id?: string };

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const pageSize = 18;
  const [dynamic, total] = await Promise.all([getPublishedContent("news", pageSize, (page - 1) * pageSize), countPublishedContent("news")]);
  const fallback: NewsCardItem[] = newsItems.map((item, index) => ({ ...item, image: programmes[index % programmes.length].image }));
  const items: NewsCardItem[] = dynamic.length ? dynamic.map((item: { _id: string; slug: string; image?: string; title: string; category: string; excerpt: string; publishedAt?: string; createdAt: string }, index: number) => ({ ...item, image: item.image || programmes[index % programmes.length].image, date: new Date(item.publishedAt || item.createdAt).toLocaleDateString("en-UG", { day: "numeric", month: "long", year: "numeric" }) })) : fallback;
  const pages = Math.max(1, Math.ceil((total || fallback.length) / pageSize));
  return <><PageHero eyebrow="Newsroom" title="Local stories. Trusted voices." description="Independent reporting from Arua, West Nile, Northern Uganda and the wider world." /><section className="content-section alt"><div className="container"><div className="article-grid">{items.map((item, index) => <article className="article-card" key={item._id || `${item.title}-${index}`}><Link href={item.slug ? `/news/${item.slug}` : "/news"} className={`article-visual tone-${index % 3}`} aria-label={`Read ${item.title}`}>{item.image ? <Image src={item.image} alt="" fill sizes="(max-width: 700px) 100vw, 33vw" /> : <b>RP</b>}<div className="card-image-shade" /><span>{item.category}</span></Link><div><span>{item.date} · 4 min read</span><h2><Link href={item.slug ? `/news/${item.slug}` : "/news"}>{item.title}</Link></h2><p>{item.excerpt}</p><Link className="text-link" href={item.slug ? `/news/${item.slug}` : "/news"}>Read story<ArrowRight /></Link></div></article>)}</div>{pages > 1 && <nav className="public-pagination" aria-label="News pages"><Link className={page <= 1 ? "disabled" : ""} href={`/news?page=${Math.max(1, page - 1)}`}>← Newer</Link><span>Page {page} of {pages}</span><Link className={page >= pages ? "disabled" : ""} href={`/news?page=${Math.min(pages, page + 1)}`}>Older →</Link></nav>}</div></section></>;
}
