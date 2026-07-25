"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { HeroSlide } from "@/lib/content";

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const activeIndex = slides.length ? active % slides.length : 0;
  const current = slides[activeIndex] || slides[0];

  useEffect(() => {
    if (paused || slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (document.documentElement.dataset.a11yMotion === "true") return;
      setActive(index => (index + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  if (!current) return null;

  function move(direction: -1 | 1) {
    setActive(index => (index + direction + slides.length) % slides.length);
  }

  return <div className="hero-carousel" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={() => setPaused(false)}>
    <div className="hero-carousel-scenes" aria-hidden="true">{slides.map((slide, index) => <div className={index === activeIndex ? "active" : index === (activeIndex - 1 + slides.length) % slides.length ? "previous" : ""} key={slide.id}><Image src={slide.image} alt="" fill priority={index === 0} loading="eager" sizes="100vw" quality={88} /></div>)}</div>
    {slides.length > 1 && <aside className="hero-carousel-ui" aria-label="Featured announcements"><div className="hero-carousel-meta"><span>{current.label || "Radio Pacis"}</span><strong>{current.headline || "Peace of Christ for all"}</strong>{current.link && <a href={current.link}>Explore announcement →</a>}</div><div className="hero-carousel-controls"><button type="button" onClick={() => move(-1)} aria-label="Previous announcement">←</button><div>{slides.map((slide, index) => <button type="button" className={index === activeIndex ? "active" : ""} aria-label={`Show announcement ${index + 1}: ${slide.headline || slide.label}`} onClick={() => setActive(index)} key={slide.id}><span /><i key={`${activeIndex}-${index}`} /></button>)}</div><button type="button" onClick={() => move(1)} aria-label="Next announcement">→</button><small>{String(activeIndex + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</small></div></aside>}
  </div>;
}
