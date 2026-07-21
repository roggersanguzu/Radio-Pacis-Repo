import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/page-hero";
import { getPublishedContentBySlug } from "@/lib/content";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const item = await getPublishedContentBySlug((await params).slug); return item ? { title: item.title, description: item.excerpt } : { title: "Story not found" }; }
export default async function StoryPage({ params }: Props) { const item = await getPublishedContentBySlug((await params).slug); if (!item || item.type !== "news") notFound(); const date = new Date(item.publishedAt || item.createdAt).toLocaleDateString("en-UG", { day: "numeric", month: "long", year: "numeric" }); return <><PageHero eyebrow={item.category || "News"} title={item.title} description={`${date} · Radio Pacis Newsroom`} /><article className="content-section story-page"><div className="container">{item.image && <div className="story-image"><Image src={item.image} alt="" fill priority sizes="(max-width: 900px) 100vw, 900px" /></div>}<div className="story-body"><p className="story-lead">{item.excerpt}</p>{String(item.body || "").split(/\n{2,}/).map((paragraph: string, index: number) => <p key={index}>{paragraph}</p>)}</div></div></article></>; }
