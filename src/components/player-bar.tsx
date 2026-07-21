"use client";

import { useEffect, useRef, useState } from "react";
import { stations } from "@/data/site";
import { HeadphonesIcon, PauseIcon, PlayIcon, VolumeIcon } from "./icons";

export function PlayerBar() {
  const [stationIndex, setStationIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const audioRef = useRef<HTMLAudioElement>(null);
  const station = stations[stationIndex];

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    if (!playing || !audioRef.current) return;
    audioRef.current.play().catch(() => setPlaying(false));
  }, [stationIndex, playing]);

  async function togglePlayback() {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      try {
        await audio.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    }
  }

  return (
    <aside className="player-bar" aria-label="Live radio player">
      <audio
        ref={audioRef}
        src={station.stream}
        preload="none"
        onPause={() => setPlaying(false)}
      />
      <div className="container player-inner">
        <div className="player-now">
          <span className="player-art">
            <HeadphonesIcon />
          </span>
          <span>
            <small>
              <i /> Live now · {station.location}
            </small>
            <strong>{station.show}</strong>
          </span>
        </div>
        <button
          className="player-play"
          type="button"
          onClick={togglePlayback}
          aria-label={playing ? "Pause live radio" : "Play live radio"}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <div
          className="station-switcher"
          role="group"
          aria-label="Choose a frequency"
        >
          {stations.map((item, index) => (
            <button
              className={index === stationIndex ? "active" : ""}
              type="button"
              key={item.frequency}
              onClick={() => setStationIndex(index)}
            >
              {item.frequency}
            </button>
          ))}
        </div>
        <label className="volume-control">
          <VolumeIcon />
          <span className="sr-only">Volume</span>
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
