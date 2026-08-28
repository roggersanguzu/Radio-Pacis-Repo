"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  HeadphonesIcon,
  PauseIcon,
  PlayIcon,
  VolumeIcon,
} from "@/components/icons";

export type PodcastEpisode = {
  id: string;
  title: string;
  excerpt: string;
  image?: string;
  category: string;
  date: string;
  audioUrl: string;
  slug: string;
  series: string;
};
function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  return `${mins}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

export function PodcastLibrary({ episodes }: { episodes: PodcastEpisode[] }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [activeId, setActiveId] = useState(episodes[0]?.id || "");
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);
  const [volume, setVolume] = useState(0.9);
  const [copied, setCopied] = useState(false);
  const categories = useMemo(
    () => ["All", ...new Set(episodes.map((episode) => episode.category))],
    [episodes],
  );
  const filtered = useMemo(
    () =>
      episodes
        .filter(
          (episode) =>
            (category === "All" || episode.category === category) &&
            `${episode.title} ${episode.excerpt} ${episode.series}`
              .toLocaleLowerCase()
              .includes(query.trim().toLocaleLowerCase()),
        )
        .sort((a, b) =>
          sort === "newest"
            ? b.date.localeCompare(a.date)
            : a.date.localeCompare(b.date),
        ),
    [episodes, category, query, sort],
  );
  const active =
    episodes.find((episode) => episode.id === activeId) || episodes[0];

  function playEpisode(episode: PodcastEpisode) {
    const audio = audioRef.current;
    if (activeId === episode.id && audio) {
      if (audio.paused) void audio.play().then(() => setPlaying(true));
      else {
        audio.pause();
        setPlaying(false);
      }
      return;
    }
    setActiveId(episode.id);
    setCurrentTime(0);
    setDuration(0);
    setPlaying(true);
    window.setTimeout(
      () => void audioRef.current?.play().catch(() => setPlaying(false)),
      0,
    );
  }
  function seek(value: number) {
    if (!audioRef.current) return;
    audioRef.current.currentTime = value;
    setCurrentTime(value);
  }
  function skip(seconds: number) {
    seek(
      Math.max(
        0,
        Math.min(duration, (audioRef.current?.currentTime || 0) + seconds),
      ),
    );
  }
  function changeRate(value: number) {
    setRate(value);
    if (audioRef.current) audioRef.current.playbackRate = value;
  }
  function changeVolume(value: number) {
    setVolume(value);
    if (audioRef.current) audioRef.current.volume = value;
  }
  async function share() {
    const url = `${window.location.origin}/programmes/podcasts#${active.slug}`;
    if (navigator.share)
      await navigator.share({ title: active.title, text: active.excerpt, url });
    else {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  }

  if (!episodes.length)
    return (
      <div className="podcast-empty">
        <HeadphonesIcon />
        <h2>The listening room is being prepared.</h2>
        <p>
          Radio Pacis podcast episodes will appear here after editorial review.
        </p>
      </div>
    );
  return (
    <div className="podcast-library">
      <audio
        ref={audioRef}
        src={active.audioUrl}
        preload="metadata"
        onTimeUpdate={(event) =>
          setCurrentTime(event.currentTarget.currentTime)
        }
        onLoadedMetadata={(event) => {
          setDuration(event.currentTarget.duration);
          event.currentTarget.playbackRate = rate;
          event.currentTarget.volume = volume;
        }}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
      <section className="podcast-feature">
        <div>
          <span>
            <i /> Radio Pacis on demand
          </span>
          <p>{active.series}</p>
          <h2>{active.title}</h2>
          <p>{active.excerpt}</p>
          <div>
            <button onClick={() => playEpisode(active)}>
              {playing ? <PauseIcon /> : <PlayIcon />}
              {playing ? "Pause episode" : "Play episode"}
            </button>
            <button className="podcast-share" onClick={() => void share()}>
              {copied ? "Link copied" : "Share"}
            </button>
          </div>
        </div>
        <div className={`podcast-cover ${active.image ? "has-artwork" : ""}`}>
          {active.image ? (
            <Image
              src={active.image}
              alt={`${active.title} cover`}
              fill
              sizes="(max-width: 700px) 80vw, 360px"
            />
          ) : (
            <>
              <span>RP</span>
              <HeadphonesIcon />
            </>
          )}
          <small>{active.category}</small>
        </div>
      </section>
      <section className="podcast-browser">
        <header>
          <div>
            <span>Browse the archive</span>
            <h2>Stories you can take with you.</h2>
          </div>
          <div className="podcast-search">
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search episodes and topics…"
              aria-label="Search podcast episodes"
            />
            <select
              value={sort}
              onChange={(event) =>
                setSort(event.target.value as "newest" | "oldest")
              }
              aria-label="Sort podcast episodes"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </header>
        <div className="podcast-categories">
          {categories.map((value) => (
            <button
              className={category === value ? "active" : ""}
              onClick={() => setCategory(value)}
              key={value}
            >
              {value}
            </button>
          ))}
        </div>
        <div className="podcast-list">
          {filtered.map((episode, index) => (
            <article
              className={active.id === episode.id ? "active" : ""}
              id={episode.slug}
              key={episode.id}
            >
              <button
                className="podcast-item-play"
                onClick={() => playEpisode(episode)}
                aria-label={`${active.id === episode.id && playing ? "Pause" : "Play"} ${episode.title}`}
              >
                {active.id === episode.id && playing ? (
                  <PauseIcon />
                ) : (
                  <PlayIcon />
                )}
              </button>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div>
                <small>
                  {episode.category} ·{" "}
                  {new Date(episode.date).toLocaleDateString("en-UG", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </small>
                <h3>{episode.title}</h3>
                <p>{episode.excerpt}</p>
              </div>
              <a href={episode.audioUrl} download>
                Download
              </a>
            </article>
          ))}
        </div>
        {!filtered.length && (
          <div className="podcast-empty">
            <h2>No episode matches that search.</h2>
            <button
              className="button button-primary"
              onClick={() => {
                setQuery("");
                setCategory("All");
              }}
            >
              Clear podcast filters
            </button>
          </div>
        )}
      </section>
      <section className="podcast-dock" aria-label="Podcast player">
        <div className="dock-episode">
          <span>Now playing</span>
          <strong>{active.title}</strong>
        </div>
        <div className="dock-main">
          <div>
            <button onClick={() => skip(-15)} aria-label="Back 15 seconds">
              −15
            </button>
            <button
              className="dock-play"
              onClick={() => playEpisode(active)}
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
            <button onClick={() => skip(15)} aria-label="Forward 15 seconds">
              +15
            </button>
          </div>
          <label>
            <span>{formatTime(currentTime)}</span>
            <input
              type="range"
              min="0"
              max={duration || 0}
              step="1"
              value={Math.min(currentTime, duration || 0)}
              onChange={(event) => seek(Number(event.target.value))}
              aria-label="Episode progress"
            />
            <span>{formatTime(duration)}</span>
          </label>
        </div>
        <div className="dock-options">
          <select
            value={rate}
            onChange={(event) => changeRate(Number(event.target.value))}
            aria-label="Playback speed"
          >
            <option value=".75">0.75×</option>
            <option value="1">1×</option>
            <option value="1.25">1.25×</option>
            <option value="1.5">1.5×</option>
            <option value="2">2×</option>
          </select>
          <label>
            <VolumeIcon />
            <input
              type="range"
              min="0"
              max="1"
              step=".05"
              value={volume}
              onChange={(event) => changeVolume(Number(event.target.value))}
              aria-label="Volume"
            />
          </label>
          <a
            href={active.audioUrl}
            download
            aria-label="Download current episode"
          >
            ↓
          </a>
        </div>
      </section>
    </div>
  );
}
