"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import styles from "./GlobalSearch.module.css";
import mobileStyles from "./GlobalSearchMobile.module.css";

type Result = {
  _id: string;
  title: string;
  slug: string;
  type: string;
  category?: string;
};

export function GlobalSearch() {
  const { locale, dictionary: t } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [shortcut, setShortcut] = useState("Ctrl K");
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const platformTask = window.setTimeout(
      () =>
        setShortcut(
          /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K",
        ),
      0,
    );
    function keyboard(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
      if (event.key === "Escape") {
        setOpen(false);
        input.current?.blur();
      }
    }
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    window.addEventListener("keydown", keyboard);
    document.addEventListener("pointerdown", outside);
    return () => {
      window.clearTimeout(platformTask);
      window.removeEventListener("keydown", keyboard);
      document.removeEventListener("pointerdown", outside);
    };
  }, []);

  useEffect(() => {
    if (open) input.current?.focus();
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      if (!open || query.trim().length < 2) {
        setResults([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const response = await fetch(
          `/api/search?q=${encodeURIComponent(query.trim())}`,
          { signal: controller.signal },
        );
        const data = await response.json();
        setResults(data.items || []);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError"))
          setResults([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  function clearSearch() {
    setQuery("");
    setResults([]);
    input.current?.focus();
  }
  const resultHref = (item: Result) =>
    item.type === "news"
      ? `/${locale}/news/${item.slug}`
      : item.type === "podcast"
        ? `/${locale}/programmes/podcasts/${item.slug}`
        : item.type === "programme"
          ? `/${locale}/programmes/${item.slug}`
          : `/${locale}`;

  return (
    <div
      ref={root}
      className={`inline-global-search ${styles.root} ${mobileStyles.mobileSearch} ${open ? `is-open ${styles.open} ${mobileStyles.mobileOpen}` : ""}`}
      role="search"
    >
      <button
        className={styles.trigger}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? `Close ${t.common.search}` : t.common.search}
        aria-expanded={open}
        aria-controls="global-search-input"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m16 16 5 5" />
        </svg>
      </button>
      <input
        id="global-search-input"
        ref={input}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={`${t.common.search} Radio Pacis…`}
        aria-label={t.common.search}
        autoComplete="off"
        spellCheck={false}
      />
      {open && !query && <kbd className={styles.shortcut}>{shortcut}</kbd>}
      {open && query && (
        <button
          className={styles.clear}
          type="button"
          onClick={clearSearch}
          aria-label={`Clear ${t.common.search}`}
          title="Clear text"
        >
          ×
        </button>
      )}
      {open && query.trim().length >= 2 && (
        <div
          className={`${styles.results} inline-search-results`}
          aria-live="polite"
        >
          {loading ? (
            <p className={styles.state}>Searching…</p>
          ) : (
            <>
              {results.map((item) => (
                <Link
                  href={resultHref(item)}
                  onClick={() => setOpen(false)}
                  key={item._id}
                >
                  <small>{item.category || item.type}</small>
                  <strong>{item.title}</strong>
                  <span>Open result →</span>
                </Link>
              ))}
              {!results.length && (
                <p className={styles.state}>{t.common.noResults}</p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
