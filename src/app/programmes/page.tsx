import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHero } from "@/components/page-hero";
import { HeadphonesIcon, PlayIcon } from "@/components/icons";
import { programmes } from "@/data/site";
import { getPublishedContent } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Radio Programmes", description: "Explore Radio Pacis programmes covering news, faith, music, culture, education and community conversations.", path: "/programmes", keywords: ["Radio Pacis programmes", "Uganda radio shows", "Northern Uganda programmes"] });
type ProgrammeCard = { title: string; image: string; category: string; station: string; time: string };
export default async function ProgrammesPage() {
  const dynamic = await getPublishedContent("programme", 60);
  const shows: ProgrammeCard[] = dynamic.length ? dynamic.map((item: { title: string; image?: string; category?: string; metadata?: { station?: string; time?: string } }) => ({ title: item.title, image: item.image || "/brand/radio-pacis-favicon.png", category: item.category || "Radio Pacis", station: item.metadata?.station || "Radio Pacis", time: item.metadata?.time || "See weekly schedule" })) : programmes;
  return <><PageHero eyebrow="Programmes" title="There’s always something worth hearing." description="Faith, news, music, culture and conversations made for the communities we serve." /><section className="content-section alt"><div className="container"><div className="podcast-promo"><div><span>New · Listen on demand</span><h2>Missed it live? Take Radio Pacis with you.</h2><p>Browse audio reports and community stories with search, downloads and an advanced player.</p></div><Link className="button button-light" href="/programmes/podcasts"><HeadphonesIcon /> Explore podcasts</Link></div><div className="programme-toolbar"><div><span className="eyebrow">On Radio Pacis</span><h2>Explore our shows</h2></div><Link className="button button-primary" href="/programmes/schedule">Full weekly schedule</Link></div><div className="programme-grid">{shows.map(show => <article className="programme-card" key={show.title}><div><Image src={show.image} alt="" fill sizes="(max-width: 650px) 100vw, 33vw" /><span>{show.station}</span><a href="#listen-live" aria-label={`Listen to ${show.title}`}><PlayIcon /></a></div><section><span>{show.category}</span><h2>{show.title}</h2><p>{show.time}</p></section></article>)}</div></div></section></>;
}
