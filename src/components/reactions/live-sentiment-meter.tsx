"use client";

import { useCallback, useEffect, useState } from "react";

const kinds = [
  { key: "agree", emoji: "🤝", label: "Agrees", color: "#38bdf8" },
  { key: "clap", emoji: "👏", label: "Claps", color: "#f59e0b" },
  { key: "sad", emoji: "😢", label: "Sad", color: "#818cf8" },
  { key: "fire", emoji: "🔥", label: "Fires", color: "#ef4444" },
] as const;
type Stats = { totals: Record<string, number>; windowTotals?: Record<string, number>; series: Array<Record<string, number | string>>; generatedAt: string };

export function LiveSentimentMeter() {
  const [station, setStation] = useState("90.9 FM");
  const [stats, setStats] = useState<Stats>({ totals: { agree: 0, clap: 0, sad: 0, fire: 0 }, series: [], generatedAt: "" });
  const load = useCallback(async () => {
    const response = await fetch(`/api/reactions?station=${encodeURIComponent(station)}`, { cache: "no-store" });
    if (response.ok) setStats(await response.json());
  }, [station]);

  useEffect(() => {
    const initial = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(), 5000);
    return () => { window.clearTimeout(initial); window.clearInterval(timer); };
  }, [load]);

  const peak = Math.max(1, ...stats.series.flatMap(point => kinds.map(kind => Number(point[kind.key] || 0))));
  const recent = Object.values(stats.windowTotals || {}).reduce((sum, value) => sum + value, 0);
  return <main className="studio-meter"><header><div><span><i/> Live studio intelligence</span><h1>Listener reaction meter</h1><p>Permanent station totals with live reaction velocity for the latest 60 seconds.</p></div><label>Station<select value={station} onChange={event => setStation(event.target.value)}>{["90.9 FM", "94.5 FM", "101.4 FM", "104.8 FM"].map(value => <option key={value}>{value}</option>)}</select></label></header><section className="sentiment-totals">{kinds.map(kind => <article style={{ "--meter-color": kind.color } as React.CSSProperties} key={kind.key}><span>{kind.emoji}</span><div><strong>{stats.totals[kind.key] || 0}</strong><small>{kind.label} · never cleared</small></div></article>)}</section><section className="sentiment-chart"><header><h2>Reaction velocity</h2><span>Last 60 sec · {recent} new · refreshes every 5 sec</span></header><div>{stats.series.map((point, index) => <div className="sentiment-column" key={String(point.at || index)}>{kinds.map(kind => <i title={`${kind.label}: ${point[kind.key] || 0}`} key={kind.key} style={{ height: `${Math.max(3, Number(point[kind.key] || 0) / peak * 100)}%`, background: kind.color }}/>) }<small>{index % 2 === 0 ? `${(11 - index) * 5}s` : ""}</small></div>)}</div></section><footer><span>Last sync: {stats.generatedAt ? new Date(stats.generatedAt).toLocaleTimeString() : "Connecting…"}</span></footer></main>;
}
