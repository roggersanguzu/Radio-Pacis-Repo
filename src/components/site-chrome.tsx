"use client";
import { usePathname } from "next/navigation";
import { SiteHeader } from "./site-header";
import { Footer } from "./footer";
import { PlayerBar } from "./player-bar";
import type { defaultSettings } from "@/lib/content";

type Settings = typeof defaultSettings;
export function SiteChrome({ settings, position }: { settings: Settings; position: "header" | "footer" }) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return position === "header" ? <SiteHeader settings={settings} /> : <><Footer settings={settings} /><PlayerBar /></>;
}
