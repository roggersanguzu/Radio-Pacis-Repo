import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { ProgramGrid } from "@/components/schedule/ProgramGrid";
import { getLiveStations } from "@/lib/content";
import { getWeeklySchedule } from "@/lib/schedule";
import { pageMetadata } from "@/lib/seo";
import { isLocale } from "@/i18n/config";

export const metadata: Metadata = pageMetadata({ title: "Programme Schedule", description: "Plan your listening with the Radio Pacis weekly schedule for 90.9 Arua, 94.5 Nebbi, 101.4 Gulu and 104.8 Moyo.", path: "/programmes/schedule", keywords: ["Radio Pacis schedule", "90.9 FM schedule", "94.5 FM Nebbi"] });
export default async function SchedulePage({ params }: { params: Promise<{ locale: string }> }) {
  const requestedLocale = (await params).locale;
  const locale = isLocale(requestedLocale) ? requestedLocale : "en";
  const [items, stations] = await Promise.all([getWeeklySchedule(locale), getLiveStations()]);
  return <><PageHero eyebrow="Official weekly schedule" title="Your week, on air." description="Filter the verified lineup, add programmes to your calendar, and enable broadcast reminders." /><section className="content-section"><div className="container"><ProgramGrid items={items} stations={stations} /></div></section></>;
}
