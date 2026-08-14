import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { DataLicensingForm } from "@/components/data-licensing-form";

export const metadata: Metadata = { title: "Indigenous Language Data Licensing", description: "Request ethically governed Lugbara, Alur, Acholi, Kakwa, Madi and English speech or text datasets directly from Radio Pacis." };

export default async function DataLicensingPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code = "" } = await searchParams;
  return <><PageHero eyebrow="Monetization & Data Portal" title="African language data, licensed with community rights built in." description="Request broadcast-grade speech, transcripts and parallel text corpora for responsible ASR, TTS and localized AI research."/><section className="data-catalog"><div className="container"><div><span>6 target languages</span><strong>Lugbara · Alur · Acholi · Kakwa · Madi · English</strong></div><div><span>Research-ready formats</span><strong>Audio · transcripts · newsroom text · parallel corpora</strong></div><div><span>Direct station licensing</span><strong>Consent review · custom scope · secure delivery</strong></div></div></section><section className="content-section"><div className="container"><DataLicensingForm initialCode={code}/></div></section></>;
}
