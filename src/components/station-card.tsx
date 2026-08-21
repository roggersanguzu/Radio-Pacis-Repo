"use client";
import Image from "next/image";
import { PlayIcon } from "./icons";
import type { Station } from "@/data/site";

const identities = {
  "90.9 FM": {
    slug: "arua",
    image: "/media/stations/arua-90-9-regional-v2.png",
    title: "Radio Pacis Arua",
    colors: ["#dc2626", "#d97706"],
    icon: "tower",
  },
  "94.5 FM": {
    slug: "nebbi",
    image: "/media/stations/nebbi-94-5-regional-v2.png",
    title: "Radio Pacis Nebbi",
    colors: ["#059669", "#0d9488"],
    icon: "language",
  },
  "101.4 FM": {
    slug: "gulu",
    image: "/media/stations/gulu-101-4-regional-v2.png",
    title: "Radio Pacis Gulu",
    colors: ["#2563eb", "#4f46e5"],
    icon: "music",
  },
  "104.8 FM": {
    slug: "moyo",
    image: "/media/stations/moyo-104-8-regional-v2.png",
    title: "Radio Pacis Moyo",
    colors: ["#d97706", "#dc2626"],
    icon: "unity",
  },
} as const;

function StationIdentityIcon({ kind }: { kind: string }) {
  if (kind === "language")
    return (
      <svg viewBox="0 0 64 64">
        <path d="M8 13h31v23H23L13 45v-9H8Z" />
        <path d="M30 28h26v20H45l-8 7v-7h-7Z" />
        <path d="M15 22h17m-13 6h9m9 8h12m-9 6h6" />
      </svg>
    );
  if (kind === "music")
    return (
      <svg viewBox="0 0 64 64">
        <path d="M21 42V18l25-6v24" />
        <circle cx="15" cy="45" r="7" />
        <circle cx="40" cy="39" r="7" />
        <path d="M9 29a23 23 0 0 1 46 0M9 29v12m46-12v12" />
      </svg>
    );
  if (kind === "unity")
    return (
      <svg viewBox="0 0 64 64">
        <path d="m9 34 10-10 11 8 6-5 18 15-8 8-15-12-6 5Z" />
        <path d="M7 17a33 33 0 0 1 50 0M14 23a24 24 0 0 1 36 0" />
      </svg>
    );
  return (
    <svg viewBox="0 0 64 64">
      <path d="M32 55V25m-10 30h20M24 25l8-16 8 16Z" />
      <path d="M17 18a22 22 0 0 0 0 30m30-30a22 22 0 0 1 0 30" />
      <circle cx="49" cy="48" r="10" />
      <path d="M49 43v10m-4-5h8" />
    </svg>
  );
}

export function StationCard({
  station,
  index,
}: {
  station: Station;
  index: number;
}) {
  const identity =
    identities[station.frequency as keyof typeof identities] ||
    identities["90.9 FM"];
  function selectStation() {
    window.dispatchEvent(
      new CustomEvent("radio-pacis-select-station", {
        detail: { frequency: station.frequency },
      }),
    );
  }
  return (
    <a
      className={`station-card station-${identity.slug}`}
      style={
        {
          "--station-primary": identity.colors[0],
          "--station-secondary": identity.colors[1],
        } as React.CSSProperties
      }
      href="#listen-live"
      onClick={selectStation}
    >
      <Image
        className="station-card-background"
        src={identity.image}
        alt={`${station.location} regional landscape`}
        fill
        sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 25vw"
        quality={88}
      />
      <span className="station-card-overlay" />
      <span className="station-light-beam" />
      <div className="station-card-top">
        <span className="station-card-index">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="station-live-pill">
          <i />
          <b>Live Now</b>
          <svg
            className="station-equalizer"
            viewBox="0 0 24 16"
            aria-hidden="true"
          >
            <path d="M3 7v7M9 2v12M15 5v9M21 1v13" />
          </svg>
        </span>
        <strong className="station-frequency">{station.frequency}</strong>
      </div>
      <div className="station-card-middle">
        <span className="station-feature-icon">
          <StationIdentityIcon kind={identity.icon} />
        </span>
        <h3>{station.location} · Radio Pacis Live</h3>
      </div>
      <div className="station-card-bottom">
        <p>{station.tagline}</p>
        <span className="station-card-play">
          <PlayIcon />
          <b>Listen</b>
        </span>
      </div>
    </a>
  );
}
