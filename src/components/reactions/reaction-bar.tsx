"use client";

import { useEffect, useState } from "react";
import { normalizeReactionStation } from "@/lib/reaction-station";

const reactions = [
  { key: "agree", emoji: "🤝", label: "Agree" },
  { key: "clap", emoji: "👏", label: "Clap" },
  { key: "sad", emoji: "😢", label: "Sad" },
  { key: "fire", emoji: "🔥", label: "Fire" },
] as const;
type Kind = (typeof reactions)[number]["key"];

export function ReactionBar({ station: initialStation }: { station: string }) {
  const [station, setStation] = useState(() => normalizeReactionStation(initialStation) || "90.9 FM");
  const [particle, setParticle] = useState<Kind | null>(null);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(0);

  useEffect(() => {
    function stationChanged(event: Event) {
      const frequency = normalizeReactionStation((event as CustomEvent<{ frequency?: string }>).detail?.frequency);
      if (frequency) setStation(frequency);
    }
    window.addEventListener("radio-pacis-station-changed", stationChanged);
    return () => window.removeEventListener("radio-pacis-station-changed", stationChanged);
  }, []);

  async function vote(kind: Kind) {
    setParticle(kind);
    setSubmitting(value => value + 1);
    window.setTimeout(() => setParticle(null), 900);
    try {
      const response = await fetch("/api/reactions/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ station, reaction: kind }),
      });
      const data = await response.json();
      setMessage(response.ok ? `Reaction sent to ${station}.` : data.error || "Reaction could not be recorded.");
    } catch {
      setMessage("Reaction could not be recorded.");
    } finally {
      setSubmitting(value => Math.max(0, value - 1));
    }
  }

  return <div>
    <div className="reaction-bar" aria-label={`Send a live audience reaction to ${station}`}>
      {reactions.map(item => <button type="button" key={item.key} onClick={() => void vote(item.key)} aria-label={`${item.label} on ${station}`}><span>{item.emoji}</span><b>{item.label}</b>{particle === item.key && <i className="reaction-particle">{item.emoji}</i>}</button>)}
    </div>
    <p className="reaction-vote-message" role="status" aria-live="polite">{message || `Reacting to ${station}`}{submitting > 0 ? " Sending…" : ""}</p>
  </div>;
}
