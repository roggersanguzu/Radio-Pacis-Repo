"use client";

import { useEffect, useRef, useState } from "react";
import { stations, type Station } from "@/data/site";
import { HeadphonesIcon, PauseIcon, PlayIcon, VolumeIcon } from "./icons";

const STORAGE_KEY = "radio-pacis-player";

export function PlayerBar({ initialStations = stations }: { initialStations?: Station[] }) {
  const [stationList, setStationList] = useState(initialStations);
  const [stationIndex, setStationIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [resumePending, setResumePending] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const hydratedRef = useRef(false);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const station = stationList[stationIndex] || stationList[0] || stations[0];

  useEffect(() => {
    let active = true;
    fetch("/api/stations").then(response => response.ok ? response.json() : []).then(data => { if (active && Array.isArray(data) && data.length) setStationList(data); }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const task = window.setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
        if (Number.isInteger(saved?.stationIndex) && initialStations[saved.stationIndex]) setStationIndex(saved.stationIndex);
        if (typeof saved?.volume === "number") setVolume(Math.max(0, Math.min(1, saved.volume)));
        if (saved?.playing) setResumePending(true);
      } catch { /* Ignore unavailable or malformed browser storage. */ }
      hydratedRef.current = true;
    }, 0);
    return () => window.clearTimeout(task);
  }, [initialStations]);

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = volume;
    if (hydratedRef.current) localStorage.setItem(STORAGE_KEY, JSON.stringify({ stationIndex, volume, playing }));
  }, [stationIndex, volume, playing]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!playing || !audio) return;
    audio.play().catch(() => { setPlaying(false); setResumePending(true); });
  }, [stationIndex, playing]);

  useEffect(() => {
    function handleStationSelection(event: Event) {
      const frequency = (event as CustomEvent<{ frequency?: string }>).detail?.frequency;
      const nextIndex = stationList.findIndex(item => item.frequency === frequency);
      if (nextIndex < 0) return;
      setStationIndex(nextIndex);
      setResumePending(false);
      setPlaying(true);
    }

    window.addEventListener("radio-pacis-select-station", handleStationSelection);
    return () => window.removeEventListener("radio-pacis-select-station", handleStationSelection);
  }, [stationList]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: station.show, artist: `Radio Pacis ${station.frequency} · ${station.location}`, album: "Live Radio", artwork: [{ src: "/brand/radio-pacis-favicon.png", sizes: "512x512", type: "image/png" }] });
    navigator.mediaSession.setActionHandler("play", () => void startPlayback());
    navigator.mediaSession.setActionHandler("pause", stopPlayback);
    return () => { navigator.mediaSession.setActionHandler("play", null); navigator.mediaSession.setActionHandler("pause", null); };
  });

  async function startPlayback() {
    const audio = audioRef.current;
    if (!audio) return;
    try { await audio.play(); setPlaying(true); setResumePending(false); }
    catch { setPlaying(false); setResumePending(true); }
  }

  function stopPlayback() {
    if (retryRef.current) clearTimeout(retryRef.current);
    audioRef.current?.pause();
    setPlaying(false);
    setResumePending(false);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ stationIndex, volume, playing: false }));
  }

  function handleStreamInterruption() {
    if (!playing) return;
    if (retryRef.current) clearTimeout(retryRef.current);
    retryRef.current = setTimeout(() => { const audio = audioRef.current; if (!audio) return; audio.load(); audio.play().catch(handleStreamInterruption); }, 4000);
  }

  function chooseStation(index: number) {
    if (index === stationIndex) return;
    setStationIndex(index);
    setResumePending(false);
  }

  return <aside className="player-bar" aria-label="Persistent live radio player">
    <audio ref={audioRef} src={station.stream} preload="none" onEnded={handleStreamInterruption} onError={handleStreamInterruption} />
    <div className="container player-inner">
      <div className="player-now" aria-live="polite"><span className="player-art"><HeadphonesIcon /></span><span><small><i /> {resumePending ? "Ready to resume" : playing ? "Playing live" : "Live now"} · {station.location}</small><strong>{station.show}</strong></span></div>
      <button className={`player-play ${resumePending ? "resume" : ""}`} type="button" onClick={playing ? stopPlayback : startPlayback} aria-label={playing ? "Stop live radio" : resumePending ? "Resume live radio" : "Play live radio"}>{playing ? <PauseIcon /> : <PlayIcon />}</button>
      <div className="station-switcher" role="group" aria-label="Choose a Radio Pacis frequency">{stationList.map((item, index) => <button className={index === stationIndex ? "active" : ""} type="button" key={`${item.frequency}-${item.location}`} onClick={() => chooseStation(index)}><span>{item.frequency}</span><small>{item.location}</small></button>)}</div>
      <label className="station-mobile-select"><span>Choose station</span><select value={stationIndex} onChange={event => chooseStation(Number(event.target.value))} aria-label="Choose a Radio Pacis frequency and location">{stationList.map((item, index) => <option value={index} key={`${item.frequency}-${item.location}`}>{item.frequency} · {item.location}</option>)}</select></label>
      <label className="volume-control"><VolumeIcon /><span className="sr-only">Volume</span><input type="range" min="0" max="1" step="0.05" value={volume} onChange={event => setVolume(Number(event.target.value))} /></label>
    </div>
  </aside>;
}
