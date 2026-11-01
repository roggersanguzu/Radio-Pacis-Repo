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
    const destination = `${segments.join("/") || `/${next}`}${window.location.search}${window.location.hash}`;
    document.cookie = `NEXT_LOCALE=${next}; path=/; max-age=31536000; samesite=lax`;
    try { localStorage.setItem("NEXT_LOCALE", next); } catch {}
    // A document navigation guarantees that server-rendered content, metadata,
    // direction and all client providers start in the newly selected locale.
    window.location.assign(new URL(destination, window.location.origin).href);
  }
  return <label className="language-switcher"><span className="language-current" aria-hidden="true"><b>{options[locale].flag}</b><span>{options[locale].name}</span></span><span className="sr-only">{dictionary.nav.language}</span><select value={locale} onChange={event => { const code = event.target.value; if (locales.includes(code as Locale)) change(code as Locale); }} aria-label={dictionary.nav.language}>{locales.map(code => <option key={code} value={code}>{options[code].name}</option>)}</select></label>;
}
