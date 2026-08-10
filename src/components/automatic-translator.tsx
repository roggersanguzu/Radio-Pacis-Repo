"use client";
import { useEffect } from "react";
import { useI18n } from "@/components/i18n-provider";
const skipped = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "TEXTAREA", "OPTION"]);
function eligible(node: Text) { const parent = node.parentElement; const value = node.data.trim(); return Boolean(parent && value.length > 1 && /[A-Za-z]/.test(value) && !skipped.has(parent.tagName) && !parent.closest("[data-no-auto-translate], .pacis-assistant, .player-bar, .language-switcher, .site-header, .footer, .page-hero")); }
export function AutomaticTranslator() {
  const { locale } = useI18n();
  useEffect(() => {
    if (locale === "en") return;
    let cancelled = false; const cacheKey = `radio-pacis-translations:${locale}:v4`; let cache: Record<string, string> = {};
    const attempted = new Set<string>();
    try { cache = JSON.parse(localStorage.getItem(cacheKey) || "{}"); } catch {}

    function collectNodes() {
      const nodes: Text[] = []; const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let current: Node | null;
      while ((current = walker.nextNode())) { const node = current as Text; if (eligible(node)) nodes.push(node); }
      return nodes;
    }

    function applyTranslations() {
      collectNodes().forEach(node => {
        const source = node.data.trim(); const translated = cache[source];
        if (translated && translated !== source) node.data = node.data.replace(source, translated);
      });
      document.documentElement.dataset.translationReady = "true";
    }

    async function translate() {
      applyTranslations();
      const unique = [...new Set(collectNodes().map(node => node.data.trim()).filter(value => !cache[value] && !attempted.has(value)))].slice(0, 180);
      for (let index = 0; index < unique.length && !cancelled; index += 5) {
        const batch = unique.slice(index, index + 5);
        batch.forEach(value => attempted.add(value));
        try {
          const response = await fetch("/api/translate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locale, strings: batch }) });
          if (!response.ok) break;
          const data = await response.json() as { translations?: string[] };
          batch.forEach((source, offset) => { if (data.translations?.[offset]) cache[source] = data.translations[offset]; });
          try { localStorage.setItem(cacheKey, JSON.stringify(cache)); } catch {}
          applyTranslations();
        } catch { break; }
      }
    }
    const timers = [40, 800, 2_500].map(delay => window.setTimeout(() => void translate(), delay));
    return () => { cancelled = true; timers.forEach(timer => window.clearTimeout(timer)); };
  }, [locale]);
  return null;
}
