import type { Metadata } from "next";
import { ArrowRight } from "@/components/icons";
import { PageHero } from "@/components/page-hero";
import { newsItems } from "@/data/site";

export const metadata: Metadata = { title: "Newsroom" };
export default function NewsPage() { const items=[...newsItems,...newsItems.map((item,index)=>({...item,title:["Markets and families prepare for a new season","Local leaders put clean water on the agenda","Music from West Nile finds a wider audience"][index],date:"16 July 2026"}))]; return <><PageHero eyebrow="Newsroom" title="Local stories. Trusted voices." description="Independent reporting from Arua, West Nile, Northern Uganda and the wider world." /><section className="content-section alt"><div className="container article-grid">{items.map((item,index)=><article className="article-card" key={`${item.title}-${index}`}><div className={`article-visual tone-${index%3}`}><span>{item.category}</span><b>RP</b></div><div><span>{item.date} · 4 min read</span><h2>{item.title}</h2><p>{item.excerpt}</p><a className="text-link" href="#">Read story<ArrowRight /></a></div></article>)}</div></section></>; }
