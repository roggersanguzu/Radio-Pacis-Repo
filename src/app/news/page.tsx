import type { Metadata } from "next";
import { ArrowRight } from "@/components/icons";
import { PageHero } from "@/components/page-hero";
import { newsItems } from "@/data/site";
import { getPublishedContent } from "@/lib/content";
import Link from "next/link";

export const metadata: Metadata = { title: "Newsroom" };
type NewsCardItem = { title: string; category: string; excerpt: string; date: string; slug?: string; _id?: string };
export default async function NewsPage() { const dynamic=await getPublishedContent("news"); const fallback: NewsCardItem[]=[...newsItems,...newsItems.map((item,index)=>({...item,title:["Markets and families prepare for a new season","Local leaders put clean water on the agenda","Music from West Nile finds a wider audience"][index],date:"16 July 2026"}))]; const items: NewsCardItem[]=dynamic.length?dynamic.map((item:{_id:string;slug:string;title:string;category:string;excerpt:string;publishedAt?:string;createdAt:string})=>({...item,date:new Date(item.publishedAt||item.createdAt).toLocaleDateString("en-UG",{day:"numeric",month:"long",year:"numeric"})})):fallback; return <><PageHero eyebrow="Newsroom" title="Local stories. Trusted voices." description="Independent reporting from Arua, West Nile, Northern Uganda and the wider world." /><section className="content-section alt"><div className="container article-grid">{items.map((item,index)=><article className="article-card" key={`${item.title}-${index}`}><div className={`article-visual tone-${index%3}`}><span>{item.category}</span><b>RP</b></div><div><span>{item.date} · 4 min read</span><h2>{item.title}</h2><p>{item.excerpt}</p><Link className="text-link" href={item.slug?`/news/${item.slug}`:"/news"}>Read story<ArrowRight /></Link></div></article>)}</div></section></>; }
