import { notFound } from "next/navigation";
import { BackButton } from "@/components/ui/BackButton";
import { PageHero } from "@/components/page-hero";
import { getPublishedContentBySlug } from "@/lib/content";
export default async function ShowDetail({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; const show = await getPublishedContentBySlug(slug); if (!show || show.type !== "programme") notFound(); return <><BackButton label="Back to shows" /><PageHero eyebrow={show.category || "Programme"} title={show.title} description={show.excerpt || "A Radio Pacis programme."} /><article className="content-section"><div className="container story-body"><p>{show.body || show.excerpt}</p></div></article></>; }
