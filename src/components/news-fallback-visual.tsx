export function NewsFallbackVisual({ category, index }: { category: string; index: number }) {
  return <div className="news-text-visual" aria-hidden="true"><span>{category}</span><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 10h40v44H12Z"/><path d="M20 20h24M20 28h24M20 36h15M20 44h19"/><path className="news-icon-pulse" d="m45 40 4 4 8-10"/></svg><b>{String(index + 1).padStart(2, "0")}</b></div>;
}
