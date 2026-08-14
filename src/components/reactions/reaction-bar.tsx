"use client";

/* Browser timestamps and localStorage restore the listener's server-enforced cooldown. */
/* eslint-disable react-hooks/set-state-in-effect, react-hooks/purity */

import { useEffect, useMemo, useState } from "react";

const reactions = [
  { key: "agree", emoji: "🤝", label: "Agree" },
  { key: "clap", emoji: "👏", label: "Clap" },
  { key: "sad", emoji: "😢", label: "Sad" },
  { key: "fire", emoji: "🔥", label: "Fire" },
] as const;
type Kind = typeof reactions[number]["key"];
const emptyCounts: Record<Kind, number> = { agree: 0, clap: 0, sad: 0, fire: 0 };

export function ReactionBar({ station }: { station: string }) {
  const showId = `${station}-${new Date().toISOString().slice(0, 13)}`;
  const cooldownKey = useMemo(() => `rp_reaction_cooldown_${station}`, [station]);
  const selectionKey = useMemo(() => `rp_reaction_selection_${station}`, [station]);
  const [selected, setSelected] = useState<Kind | null>(null);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [now, setNow] = useState(0);
  const [counts, setCounts] = useState<Record<Kind, number>>(emptyCounts);
  const [particle, setParticle] = useState<Kind | null>(null);
  const [message, setMessage] = useState("");
  const coolingDown = cooldownUntil > now;
  const secondsRemaining = coolingDown ? Math.max(1, Math.ceil((cooldownUntil - now) / 1000)) : 0;

  useEffect(() => {
    const savedUntil = Number(localStorage.getItem(cooldownKey) || 0);
    const savedSelection = localStorage.getItem(selectionKey) as Kind | null;
    const current = Date.now();
    setNow(current);
    if (savedUntil > current) {
      setCooldownUntil(savedUntil);
      if (savedSelection && reactions.some(item => item.key === savedSelection)) setSelected(savedSelection);
    } else {
      localStorage.removeItem(cooldownKey);
      localStorage.removeItem(selectionKey);
    }
    fetch(`/api/reactions?station=${encodeURIComponent(station)}`)
      .then(response => response.json())
      .then(data => data.totals && setCounts(data.totals))
      .catch(() => undefined);
  }, [cooldownKey, selectionKey, station]);

  useEffect(() => {
    if (!coolingDown) {
      if (cooldownUntil) {
        setCooldownUntil(0);
        setSelected(null);
        setMessage("You can react again now.");
        localStorage.removeItem(cooldownKey);
        localStorage.removeItem(selectionKey);
      }
      return;
    }
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [cooldownKey, cooldownUntil, coolingDown, selectionKey]);

  async function vote(kind: Kind) {
    if (coolingDown) return;
    let deviceToken = localStorage.getItem("rp_reaction_device_token");
    if (!deviceToken) {
      deviceToken = crypto.randomUUID();
      localStorage.setItem("rp_reaction_device_token", deviceToken);
    }
    setParticle(kind);
    window.setTimeout(() => setParticle(null), 900);
    const response = await fetch("/api/reactions/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ station, showId, reaction: kind, deviceToken }),
    });
    const data = await response.json();
    if (response.ok) {
      const until = Date.now() + 60_000;
      localStorage.setItem(cooldownKey, String(until));
      localStorage.setItem(selectionKey, kind);
      setNow(Date.now());
      setCooldownUntil(until);
      setSelected(kind);
      setCounts(value => ({ ...value, [kind]: value[kind] + 1 }));
      setMessage("Reaction counted. All emojis unlock again in 60 seconds.");
      return;
    }
    if (response.status === 429 && data.retryAfterSeconds) {
      const until = Date.now() + Number(data.retryAfterSeconds) * 1000;
      localStorage.setItem(cooldownKey, String(until));
      setNow(Date.now());
      setCooldownUntil(until);
    }
    setMessage(data.error || "Vote could not be recorded.");
  }

  return <div>
    <div className={`reaction-bar ${coolingDown ? "has-voted" : ""}`} aria-label={`Live audience pulse for ${station}`}>
      {reactions.map(item => <button className={selected === item.key ? "selected" : ""} disabled={coolingDown} type="button" key={item.key} onClick={() => void vote(item.key)} aria-pressed={selected === item.key}><span>{item.emoji}</span><b>{item.label}</b><small>{counts[item.key]}</small>{particle === item.key && <i className="reaction-particle">{item.emoji}</i>}</button>)}
    </div>
    {message && <p className="reaction-vote-message" role="status">{message}{coolingDown ? ` ${secondsRemaining}s remaining.` : ""}</p>}
  </div>;
}
