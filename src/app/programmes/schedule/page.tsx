import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { WeeklySchedule } from "@/components/weekly-schedule";
import { getLiveStations } from "@/lib/content";
import { getWeeklySchedule } from "@/lib/schedule";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Programme Schedule", description: "Plan your listening with the Radio Pacis weekly schedule for 90.9 Arua, 94.5 Nebbi, 101.4 Gulu and 104.8 Moyo.", path: "/programmes/schedule", keywords: ["Radio Pacis schedule", "90.9 FM schedule", "94.5 FM Nebbi"] });
export default async function SchedulePage() {
  const [items, stations] = await Promise.all([getWeeklySchedule(), getLiveStations()]);
  return <><PageHero eyebrow="Official weekly schedule" title="Your week, on air." description="Choose a day and frequency to see the verified Radio Pacis lineup for Arua, Nebbi, Gulu and Moyo." /><section className="content-section"><div className="container"><WeeklySchedule items={items} stations={stations} /></div></section></>;
}
