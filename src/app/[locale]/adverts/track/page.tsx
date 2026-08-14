import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { AdvertTrackingCard } from "@/components/advert-tracking-card";
export const metadata: Metadata = { title: "Track Advert or Announcement", description: "Check the editorial, studio queue and broadcast status of your Radio Pacis advert." };
export default async function Page({ searchParams }: { searchParams: Promise<{ code?: string }> }) { const { code = "" } = await searchParams; return <><PageHero eyebrow="Advert tracking" title="Know exactly where your announcement stands." description="Use your Radio Pacis reference code to follow review, studio approval and confirmed airtime."/><section className="content-section"><div className="container tracker-shell"><AdvertTrackingCard compact initialCode={code}/></div></section></>; }
