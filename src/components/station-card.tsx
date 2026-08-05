"use client";

import { PlayIcon } from "./icons";
import type { Station } from "@/data/site";

export function StationCard({ station, index }: { station: Station; index: number }) {
  function selectStation() {
    window.dispatchEvent(new CustomEvent("radio-pacis-select-station", { detail: { frequency: station.frequency } }));
  }

  return <a className="station-card" href="#listen-live" onClick={selectStation}>
    <div className="station-orbit" aria-hidden="true"><i /><i /><i /><span>{String(index + 1).padStart(2, "0")}</span></div>
    <div className="station-card-copy"><span><i /> Live now · {station.location}</span><strong>{station.frequency}</strong><h3>{station.show}</h3><p>{station.tagline}</p></div>
    <span className="station-card-play"><PlayIcon /></span>
  </a>;
}
