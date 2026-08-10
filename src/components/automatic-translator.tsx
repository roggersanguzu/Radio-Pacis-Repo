"use client";
import { useEffect } from "react";
import { useI18n } from "@/components/i18n-provider";
const skipped = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "CODE", "PRE", "TEXTAREA", "OPTION"]);
function eligible(node: Text) { const parent = node.parentElement; const value = node.data.trim(); return Boolean(parent && value.length > 1 && /[A-Za-z]/.test(value) && !skipped.has(parent.tagName) && !parent.closest("[data-no-auto-translate], .pacis-assistant, .player-bar, .language-switcher, .site-header, .footer, .page-hero")); }
export function AutomaticTranslator() {
  const { locale } = useI18n();
  useEffect(() => {
    if (locale === "en") return;
    let cancelled = false; const cacheKey = `radio-pacis-translations:${locale}:v1`; let cache: Record<string, string> = {};
    try { cache = JSON.parse(localStorage.getItem(cacheKey) || "{}"); } catch {}
    async function translate() {
      const nodes: Text[] = []; const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let current: Node | null;
      while ((current = walker.nextNode())) { const node = current as Text; if (eligible(node)) nodes.push(node); }
      const unique = [...new Set(nodes.map(node => node.data.trim()).filter(value => !cache[value]))].slice(0, 180);
      for (let index = 0; index < unique.length && !cancelled; index += 20) {
        const batch = unique.slice(index, index + 20);
        try { const response = await fetch("/api/translate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locale, strings: batch }) }); if (!response.ok) break; const data = await response.json() as { translations?: string[] }; batch.forEach((source, offset) => { if (data.translations?.[offset]) cache[source] = data.translations[offset]; }); try { localStorage.setItem(cacheKey, JSON.stringify(cache)); } catch {} } catch { break; }
      }
      if (cancelled) return;
      nodes.forEach(node => { const source = node.data.trim(); const translated = cache[source]; if (translated) node.data = node.data.replace(source, translated); });
      document.documentElement.dataset.translationReady = "true";
    }
    const timer = window.setTimeout(() => void translate(), 40);
    let mutationTimer: number | undefined;
    const observer = new MutationObserver(() => { window.clearTimeout(mutationTimer); mutationTimer = window.setTimeout(() => void translate(), 350); });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => { cancelled = true; observer.disconnect(); window.clearTimeout(timer); window.clearTimeout(mutationTimer); };
  }, [locale]);
  return null;
}
