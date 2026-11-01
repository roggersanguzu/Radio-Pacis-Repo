import type { Locale } from "@/i18n/config";
import type { ScheduleItem } from "@/lib/schedule";
import { orderProgrammes, programmeKey, uniqueProgrammes } from "@/lib/programme-order";

export type FeaturedProgrammeSource = {
  title: string;
  slug?: string;
  image?: string;
  category?: string;
  excerpt?: string;
  station?: string;
  time?: string;
  metadata?: { station?: string; time?: string; [key: string]: unknown };
};

function meaningfulCategory(value?: string) {
  return value && !/^(general|programme|radio pacis)$/i.test(value.trim()) ? value.trim() : "";
}

function formatSlot(slot: ScheduleItem, locale: Locale) {
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 1 + days.indexOf(slot.day))));
  const time = (minutes: number) => new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 1, 0, minutes)));
  return `${weekday} · ${time(slot.startMinutes)} – ${time(slot.endMinutes)}`;
}

// Read-time enrichment only: the published content and schedule remain authoritative.
export function featuredProgrammes(items: FeaturedProgrammeSource[], schedule: ScheduleItem[], locale: Locale) {
  return orderProgrammes(uniqueProgrammes(items)).slice(0, 4).map(item => {
    const slots = schedule.filter(slot => programmeKey(slot.title) === programmeKey(item.title));
    const slot = slots[0];
    const category = meaningfulCategory(item.category) || meaningfulCategory(slot?.category) || "Community radio";
    return {
      title: item.title,
      image: item.image || "",
      href: item.slug ? `/${locale}/programmes/${encodeURIComponent(item.slug)}` : `/${locale}/programmes`,
      category,
      station: item.metadata?.station || item.station || [...new Set(slots.map(entry => entry.frequency))].join(" / ") || "Radio Pacis",
      time: item.metadata?.time || item.time || (slot ? formatSlot(slot, locale) : ""),
    };
  });
}
