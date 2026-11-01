"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/i18n-provider";
import { translatePhrase } from "@/i18n/phrases";

// Never translate authored input, code, identifiers or explicit language opt-outs.
const excluded = "script, style, noscript, code, pre, textarea, [contenteditable], [translate='no'], [data-no-auto-translate], .language-switcher, .admin-login-modal";
const attributes = ["placeholder", "aria-label", "title", "alt"] as const;
export function AutomaticTranslator() {
  const { locale } = useI18n();
  const pathname = usePathname();
  const translatedNodes = useRef(new WeakMap<Node, string>());
  const translatedAttributes = useRef(new WeakMap<Element, Record<string, string>>());
  useEffect(() => {
    if (locale === "en") return;
    const controller = new AbortController();
    const cacheKey = `radio-pacis-translations:${locale}:v5`;
    let cache: Record<string, string> = {};
    try { const saved = JSON.parse(localStorage.getItem(cacheKey) || "{}"); if (saved && typeof saved === "object" && !Array.isArray(saved)) cache = saved; } catch {}
    const completed = translatedNodes.current;
    const completedAttributes = translatedAttributes.current;
    const failures = new Map<string, number>();
    let running = false;
    let timer = 0;
    type Target = { source: string; apply: (value: string) => void };
    function collect() {
      const targets: Target[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let current: Node | null;
      while ((current = walker.nextNode())) {
        const node = current as Text;
        const source = node.data.trim();
        if (!source || !/[A-Za-z]/.test(source) || node.parentElement?.closest(excluded) || completed.get(node) === node.data) continue;
        targets.push({ source, apply(value) {
          if (!node.isConnected || node.data.trim() !== source) return;
          node.data = node.data.replace(source, value);
          completed.set(node, node.data);
        } });
      }
      document.querySelectorAll<Element>("[placeholder], [aria-label], [title], img[alt]").forEach(element => {
        if (element.closest(excluded)) return;
        attributes.forEach(attribute => {
          const source = element.getAttribute(attribute)?.trim();
          if (!source || !/[A-Za-z]/.test(source) || completedAttributes.get(element)?.[attribute] === source) return;
          targets.push({ source, apply(value) {
            if (!element.isConnected || element.getAttribute(attribute)?.trim() !== source) return;
            element.setAttribute(attribute, value);
            completedAttributes.set(element, { ...completedAttributes.get(element), [attribute]: value });
          } });
        });
      });
      return targets;
    }
    async function translate() {
      if (running || controller.signal.aborted) return;
      running = true;
      observer.disconnect();
      const targets = collect();
      for (const target of targets) {
        const phrase = translatePhrase(locale, target.source);
        if (phrase !== target.source) cache[target.source] = phrase;
        if (cache[target.source]) target.apply(cache[target.source]);
      }
      observe();
      const pending = [...new Set(targets.map(target => target.source))].filter(source => !cache[source] && (failures.get(source) || 0) < 2);
      // Drain every batch, including text inserted after navigation or opening a panel.
      for (let index = 0; index < pending.length && !controller.signal.aborted;) {
        const batch: string[] = [];
        let size = 0;
        while (index < pending.length && batch.length < 5) {
          const source = pending[index];
          if (source.length > 10000) { failures.set(source, 2); index++; continue; }
          if (size + source.length > 12000) break;
          batch.push(source); size += source.length; index++;
        }
        if (!batch.length) continue;
        try {
          const response = await fetch("/api/translate", { method: "POST", signal: controller.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ locale, strings: batch }) });
          if (!response.ok) throw new Error("Translation unavailable");
          const data = await response.json() as { translations?: string[] };
          observer.disconnect();
          batch.forEach((source, offset) => {
            const value = data.translations?.[offset];
            if (typeof value === "string" && value.trim() && value !== source) {
              cache[source] = value;
              targets.filter(target => target.source === source).forEach(target => target.apply(value));
            } else failures.set(source, (failures.get(source) || 0) + 1);
          });
          observe();
          try { localStorage.setItem(cacheKey, JSON.stringify(cache)); } catch {}
        } catch {
          batch.forEach(source => failures.set(source, (failures.get(source) || 0) + 1));
          break;
        }
      }
      running = false;
      if (!controller.signal.aborted) {
        const remaining = collect().some(target => !cache[target.source] && (failures.get(target.source) || 0) < 2);
        document.documentElement.dataset.translationReady = failures.size ? "partial" : remaining ? "false" : "true";
        if (remaining) schedule();
      }
    }
    function schedule() { window.clearTimeout(timer); timer = window.setTimeout(() => void translate(), 250); }
    const observer = new MutationObserver(schedule);
    function observe() { if (!controller.signal.aborted) observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: [...attributes] }); }
    observe(); schedule();
    return () => { controller.abort(); observer.disconnect(); window.clearTimeout(timer); };
  }, [locale, pathname]);
  return null;
}
