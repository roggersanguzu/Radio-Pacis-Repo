"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { stations as fallbackStations, type Station } from "@/data/site";
import {
  HeadphonesIcon,
  PauseIcon,
  PlayIcon,
  VolumeIcon,
} from "@/components/icons";
import { useI18n } from "@/components/i18n-provider";

const STORAGE_KEY = "radio-pacis-player-v2";
const MAX_RETRIES = 6;

type SavedPlayer = {
  frequency?: string;
  volume?: number;
  wasPlaying?: boolean;
};

export function GlobalAudioPlayer({
  initialStations = fallbackStations,
}: {
  initialStations?: Station[];
}) {
  const { dictionary: t } = useI18n();
  const availableStations = useMemo(
    () => (initialStations.length ? initialStations : fallbackStations),
    [initialStations],
  );
  const [frequency, setFrequency] = useState(
    availableStations[0]?.frequency ?? "90.9 FM",
  );
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [status, setStatus] = useState<
    "idle" | "connecting" | "live" | "reconnecting"
  >("idle");
  const [resumePending, setResumePending] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryCount = useRef(0);
  const stationChangeShouldPlay = useRef(false);
  const handledFrequency = useRef(availableStations[0]?.frequency ?? "90.9 FM");
  const station =
    availableStations.find((item) => item.frequency === frequency) ??
    availableStations[0] ??
    fallbackStations[0];

  const persist = useCallback(
    (wasPlaying: boolean) => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            frequency: station.frequency,
            volume,
            wasPlaying,
          } satisfies SavedPlayer),
        );
      } catch {}
    },
    [station.frequency, volume],
  );

  const stop = useCallback(() => {
    if (retryTimer.current) clearTimeout(retryTimer.current);
    retryCount.current = 0;
    audioRef.current?.pause();
    setPlaying(false);
    setResumePending(false);
    setStatus("idle");
    persist(false);
  }, [persist]);

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setStatus("connecting");
    try {
      await audio.play();
      retryCount.current = 0;
      setPlaying(true);
      setResumePending(false);
      setStatus("live");
      persist(true);
    } catch {
      setPlaying(false);
      setResumePending(true);
      setStatus("idle");
    }
  }, [persist]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("radio-pacis-station-changed", { detail: { frequency: station.frequency } }));
    if (handledFrequency.current === station.frequency) return;
    handledFrequency.current = station.frequency;
    audioRef.current?.load();
    if (stationChangeShouldPlay.current) {
      stationChangeShouldPlay.current = false;
      void play();
    }
  }, [play, station.frequency]);

  function reconnect() {
    if (!playing || retryCount.current >= MAX_RETRIES) {
      if (retryCount.current >= MAX_RETRIES) setResumePending(true);
      return;
    }
    setStatus("reconnecting");
    const delay =
      Math.min(8000, 750 * 2 ** retryCount.current) + Math.random() * 300;
    retryCount.current += 1;
    if (retryTimer.current) clearTimeout(retryTimer.current);
    retryTimer.current = setTimeout(() => {
      const audio = audioRef.current;
      if (!audio) return;
      audio.load();
      void audio
        .play()
        .then(() => {
          retryCount.current = 0;
          setStatus("live");
        })
        .catch(reconnect);
    }, delay);
  }

  useEffect(() => {
    const task = window.setTimeout(() => {
      try {
        const saved = JSON.parse(
          localStorage.getItem(STORAGE_KEY) || "null",
        ) as SavedPlayer | null;
        if (
          saved?.frequency &&
          availableStations.some((item) => item.frequency === saved.frequency)
        )
          setFrequency(saved.frequency);
        if (typeof saved?.volume === "number")
          setVolume(Math.max(0, Math.min(1, saved.volume)));
        if (saved?.wasPlaying) setResumePending(true); // Browsers require a fresh gesture after navigation/reload.
      } catch {}
    }, 0);
    return () => window.clearTimeout(task);
  }, [availableStations]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);
  useEffect(
    () => () => {
      if (retryTimer.current) clearTimeout(retryTimer.current);
    },
    [],
  );

  useEffect(() => {
    function select(event: Event) {
      const next = (event as CustomEvent<{ frequency?: string }>).detail
        ?.frequency;
      if (!next || !availableStations.some((item) => item.frequency === next))
        return;
      stationChangeShouldPlay.current = true;
      setFrequency(next);
      setResumePending(false);
    }
    window.addEventListener("radio-pacis-select-station", select);
    return () =>
      window.removeEventListener("radio-pacis-select-station", select);
  }, [availableStations, play]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: station.show || `Live on ${station.frequency}`,
      artist: station.presenter || `Radio Pacis ${station.location}`,
      album: `${station.frequency} · Live Radio`,
      artwork: [
        {
          src: station.artwork || "/brand/radio-pacis-favicon.png",
          sizes: "512x512",
          type: "image/png",
        },
      ],
    });
    navigator.mediaSession.playbackState = playing ? "playing" : "paused";
    navigator.mediaSession.setActionHandler("play", () => void play());
    navigator.mediaSession.setActionHandler("pause", stop);
    return () => {
      navigator.mediaSession.setActionHandler("play", null);
      navigator.mediaSession.setActionHandler("pause", null);
    };
  }, [play, playing, station, stop]);

  function choose(nextFrequency: string) {
    if (nextFrequency === station.frequency) return;
    stationChangeShouldPlay.current = playing;
    setFrequency(nextFrequency);
    retryCount.current = 0;
  }

  const sources = station.streams?.length
    ? station.streams
    : [{ src: station.stream, type: "audio/mpeg" as const }];
  return (
    <aside className="player-bar" aria-label={t.player.label}>
      <audio
        ref={audioRef}
        preload="none"
        onPlaying={() => setStatus("live")}
        onStalled={reconnect}
        onEnded={reconnect}
        onError={reconnect}
      >
        {sources.map((source) => (
          <source
            key={`${source.type}-${source.src}`}
            src={source.src}
            type={source.type}
          />
        ))}
      </audio>
      <div className="container player-inner">
        <div className="player-now" aria-live="polite">
          <span className="player-art">
            <HeadphonesIcon />
          </span>
          <span>
            <small className={playing ? "is-live" : ""}>
              <i />{" "}
              {status === "reconnecting"
                ? t.player.reconnecting
                : resumePending
                  ? t.player.resume
                  : playing
                    ? t.player.playing
                    : t.player.live}{" "}
              · {station.location}
            </small>
            <strong>{station.show}</strong>
          </span>
        </div>
        <button
          className={`player-play ${resumePending ? "resume" : ""}`}
          type="button"
          onClick={playing ? stop : () => void play()}
          aria-label={playing ? t.player.pause : t.player.play}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <div
          className="station-switcher"
          role="group"
          aria-label={t.player.choose}
        >
          {availableStations.map((item) => (
            <button
              className={item.frequency === station.frequency ? "active" : ""}
              type="button"
              key={`${item.frequency}-${item.location}`}
              onClick={() => choose(item.frequency)}
            >
              <span>{item.frequency}</span>
              <small>{item.location}</small>
            </button>
          ))}
        </div>
        <label className="station-mobile-select">
          <span>{t.player.choose}</span>
          <select
            value={station.frequency}
            onChange={(event) => choose(event.target.value)}
          >
            {availableStations.map((item) => (
              <option
                value={item.frequency}
                key={`${item.frequency}-${item.location}`}
              >
                {item.frequency} · {item.location}
              </option>
            ))}
          </select>
        </label>
        <label className="volume-control">
          <VolumeIcon />
          <span className="sr-only">{t.player.volume}</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={(event) => setVolume(Number(event.target.value))}
          />
        </label>
      </div>
    </aside>
  );
}
