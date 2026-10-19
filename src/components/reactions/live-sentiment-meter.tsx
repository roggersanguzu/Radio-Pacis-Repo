"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

const kinds = [
  { key: "agree", emoji: "🤝", label: "Agrees", color: "#009EE3" },
  { key: "clap", emoji: "👏", label: "Claps", color: "#FFD100" },
  { key: "sad", emoji: "😢", label: "Sad", color: "#94a3b8" },
  { key: "fire", emoji: "🔥", label: "Fires", color: "#E31B23" },
] as const;
type DailyStats = { date: string; agree: number; clap: number; sad: number; fire: number; total: number; firstAt: string; lastAt: string };
type Stats = { totals: Record<string, number>; windowTotals?: Record<string, number>; series: Array<Record<string, number | string>>; daily?: DailyStats[]; historyDays?: number; generatedAt: string };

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
  return <main className="studio-meter portal-meter">
    <header>
      <div><div className="studio-brand-row"><Image className="studio-brand-mark" src="/brand/radio-pacis-favicon.png" alt="Radio Pacis" width={155} height={155} priority /><Link className="studio-back-button" href="/admin/overview">← Back to dashboard</Link></div><span><i /> Live studio intelligence</span><h1>Listener reaction meter</h1><p>Live reaction velocity plus a clear day-by-day record for the seven-day retention window.</p></div>
      <label>Station<select value={station} onChange={event => setStation(event.target.value)}>{["90.9 FM", "94.5 FM", "101.4 FM", "104.8 FM"].map(value => <option key={value}>{value}</option>)}</select></label>
    </header>
    <section className="sentiment-totals">{kinds.map(kind => <article style={{ "--meter-color": kind.color } as React.CSSProperties} key={kind.key}><span>{kind.emoji}</span><div><strong>{stats.totals[kind.key] || 0}</strong><small>{kind.label} · retained for 7 days</small></div></article>)}</section>
    <section className="sentiment-chart"><header><h2>Reaction velocity</h2><span>Last 60 sec · {recent} new · refreshes every 5 sec</span></header><div>{stats.series.map((point, index) => <div className="sentiment-column" key={String(point.at || index)}>{kinds.map(kind => <i title={`${kind.label}: ${point[kind.key] || 0}`} key={kind.key} style={{ height: `${Math.max(3, Number(point[kind.key] || 0) / peak * 100)}%`, background: kind.color }} />)}<small>{index % 2 === 0 ? `${(11 - index) * 5}s` : ""}</small></div>)}</div></section>
    <section className="sentiment-history" aria-labelledby="reaction-history-title">
      <header><div><span>Reaction calendar</span><h2 id="reaction-history-title">When listeners reacted</h2></div><small>Dates and times use Uganda time (EAT)</small></header>
      {stats.daily?.length ? <div>{stats.daily.map(day => <article key={day.date}><time dateTime={day.date}>{new Date(`${day.date}T12:00:00+03:00`).toLocaleDateString("en-UG", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Kampala" })}</time><strong>{day.total.toLocaleString()} reactions</strong><div>{kinds.map(kind => <span key={kind.key}><i style={{ background: kind.color }} />{kind.label}: <b>{day[kind.key]}</b></span>)}</div><small>First {new Date(day.firstAt).toLocaleTimeString("en-UG", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Kampala" })} · Latest {new Date(day.lastAt).toLocaleTimeString("en-UG", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Kampala" })}</small></article>)}</div> : <p className="sentiment-history-empty">No reactions have been recorded for {station} during the last seven days.</p>}
    </section>
    <footer><span>Last sync: {stats.generatedAt ? new Date(stats.generatedAt).toLocaleString("en-UG", { dateStyle: "medium", timeStyle: "medium", timeZone: "Africa/Kampala" }) : "Connecting…"}</span><small>Reaction records automatically expire after seven days.</small></footer>
  </main>;
}
