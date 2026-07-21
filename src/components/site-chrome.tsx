"use client";
import { usePathname } from "next/navigation";
import { SiteHeader } from "./site-header";
import { Footer } from "./footer";
import { PlayerBar } from "./player-bar";
import type { defaultSettings } from "@/lib/content";
import { WhatsAppButton } from "./whatsapp-button";

type Settings = typeof defaultSettings;
export function SiteChrome({ settings, position, whatsappNumber = "256393273491" }: { settings: Settings; position: "header" | "footer"; whatsappNumber?: string }) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return position === "header" ? <SiteHeader settings={settings} /> : <><Footer settings={settings} /><WhatsAppButton number={whatsappNumber} /><PlayerBar /></>;
}
