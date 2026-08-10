"use client";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/i18n-provider";
import { locales, type Locale } from "@/i18n/config";
const options: Record<Locale, { flag: string; name: string }> = { en: { flag: "🇬🇧", name: "English" }, sw: { flag: "🇹🇿", name: "Kiswahili" }, ar: { flag: "🇸🇦", name: "العربية" }, fr: { flag: "🇫🇷", name: "Français" } };
export function LanguageSwitcher() {
  const { locale, dictionary } = useI18n(); const pathname = usePathname();
  function change(next: Locale) {
    if (next === locale) return;
    const segments = pathname.split("/");
    segments[1] = next;
    const destination = segments.join("/") || `/${next}`;
    document.cookie = `NEXT_LOCALE=${next}; path=/; max-age=31536000; samesite=lax`;
    try { localStorage.setItem("NEXT_LOCALE", next); } catch {}
    // A document navigation guarantees that server-rendered content, metadata,
    // direction and all client providers start in the newly selected locale.
    window.location.assign(destination);
  }
  return <label className="language-switcher"><span className="sr-only">{dictionary.nav.language}</span><select value={locale} onChange={event => change(event.target.value as Locale)} aria-label={dictionary.nav.language}>{locales.map(code => <option key={code} value={code}>{options[code].flag} {options[code].name}</option>)}</select></label>;
}
