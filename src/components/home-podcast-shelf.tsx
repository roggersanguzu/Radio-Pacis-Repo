"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight, PauseIcon, PlayIcon } from "@/components/icons";
import type { PodcastEpisode } from "@/components/podcast-library";

export function HomePodcastShelf({ episodes, locale }: { episodes: PodcastEpisode[]; locale: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [activeId, setActiveId] = useState("");
  const [playing, setPlaying] = useState(false);
  const featured = episodes.slice(0, 4);
  function toggle(episode: PodcastEpisode) {
    if (activeId === episode.id && audio.current) {
      if (audio.current.paused) void audio.current.play();
      else audio.current.pause();
      return;
    }
    setActiveId(episode.id);
    setPlaying(true);
    window.setTimeout(() => void audio.current?.play().catch(() => setPlaying(false)), 0);
  }
  const active = episodes.find(episode => episode.id === activeId);
  return <section className="section home-podcasts" aria-labelledby="home-podcasts-title">
    <audio ref={audio} src={active?.audioUrl} preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
    <div className="container">
      <div className="section-heading split-heading">
        <div><span className="eyebrow">Podcasts & music</span><h2 id="home-podcasts-title">Listen again.<br /><em>Take Radio Pacis with you.</em></h2></div>
        <Link className="text-link" href={`/${locale}/programmes/podcasts`}>Browse all audio <ArrowRight /></Link>
      </div>
      <div className="home-podcast-grid">
        {featured.map(episode => {
          const isPlaying = activeId === episode.id && playing;
          return <article className="home-podcast-card" key={episode.id}>
            <div className={`home-podcast-art ${episode.image ? "has-thumbnail" : "audio-visual"}`}>
              {episode.image ? <Image src={episode.image} alt={`${episode.title} episode thumbnail`} fill sizes="(max-width: 700px) 92vw, 25vw" /> : <div className="podcast-wave-art" aria-hidden="true"><span>Radio Pacis</span><div>{Array.from({ length: 18 }, (_, index) => <i key={index} />)}</div><b>{episode.category}</b></div>}
              <button type="button" onClick={() => toggle(episode)} aria-label={`${isPlaying ? "Pause" : "Play"} ${episode.title}`}>{isPlaying ? <PauseIcon /> : <PlayIcon />}</button>
            </div>
            <div><span>{episode.category} · {episode.series}</span><h3>{episode.title}</h3><p>{episode.excerpt}</p><button type="button" onClick={() => toggle(episode)}>{isPlaying ? "Pause episode" : "Play episode"}</button></div>
          </article>;
        })}
      </div>
    </div>
  </section>;
}
