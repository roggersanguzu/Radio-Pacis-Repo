"use client";
import { usePathname } from "next/navigation";
import { SiteHeader } from "./site-header";
import { Footer } from "./footer";
import { PlayerBar } from "./player-bar";
import type { defaultSettings } from "@/lib/content";
import { WhatsAppButton } from "./whatsapp-button";
import type { Station } from "@/data/site";
import { ScrollMotion } from "./scroll-motion";
import { RadioPacisAssistant } from "./radio-pacis-assistant";

type Settings = typeof defaultSettings;
export function SiteChrome({ settings, stations, position, whatsappNumber = "256777582951" }: { settings: Settings; stations: Station[]; position: "header" | "footer"; whatsappNumber?: string }) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return position === "header" ? <SiteHeader settings={settings} /> : <><ScrollMotion /><Footer settings={settings} stations={stations} /><RadioPacisAssistant /><WhatsAppButton number={whatsappNumber} /><PlayerBar initialStations={stations} /></>;
}
