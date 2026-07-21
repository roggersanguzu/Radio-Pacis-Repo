import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHero } from "@/components/page-hero";
import { PlayIcon } from "@/components/icons";
import { programmes } from "@/data/site";

export const metadata: Metadata = { title: "Programmes" };
export default function ProgrammesPage() { return <><PageHero eyebrow="Programmes" title="There’s always something worth hearing." description="Faith, news, music, culture and conversations made for the communities we serve." /><section className="content-section alt"><div className="container"><div className="programme-toolbar"><div><span className="eyebrow">On Radio Pacis</span><h2>Explore our shows</h2></div><Link className="button button-primary" href="/programmes/schedule">Full weekly schedule</Link></div><div className="programme-grid">{programmes.map(show => <article className="programme-card" key={show.title}><div><Image src={show.image} alt="" fill sizes="(max-width: 650px) 100vw, 33vw" /><span>{show.station}</span><a href="#listen-live" aria-label={`Listen to ${show.title}`}><PlayIcon /></a></div><section><span>{show.category}</span><h2>{show.title}</h2><p>{show.time}</p></section></article>)}</div></div></section></>; }
