"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { HeroSlide } from "@/lib/content";

const EDITORIAL_DURATION = 6500;
const ADVERT_DURATION = 10500;

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [pending, setPending] = useState<number | null>(null);
  const loaded = useRef(new Set<number>());
  const activeIndex = slides.length ? active % slides.length : 0;
  const current = slides[activeIndex] || slides[0];
  const advert = current?.kind === "image_ad" || current?.kind === "text_ad";
  const duration = advert ? ADVERT_DURATION : EDITORIAL_DURATION;

  useEffect(() => {
    if (
      paused ||
      slides.length < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    let readinessTimer: number | undefined;
    const timer = window.setTimeout(() => {
      if (document.documentElement.dataset.a11yMotion === "true") return;
      const next = (activeIndex + 1) % slides.length;
      if (loaded.current.has(next)) setActive(next);
      else
        readinessTimer = window.setInterval(() => {
          if (!loaded.current.has(next)) return;
          window.clearInterval(readinessTimer);
          setActive(next);
        }, 100);
    }, duration);
    return () => {
      window.clearTimeout(timer);
      if (readinessTimer) window.clearInterval(readinessTimer);
    };
  }, [activeIndex, duration, paused, slides.length]);

  useEffect(() => {
    const slide = slides[activeIndex];
    if (slide?.kind !== "image_ad" && slide?.kind !== "text_ad") return;
    const key = `rp-hero-ad-view-${slide.id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    void fetch("/api/hero-adverts/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slideId: slide.id, event: "impression" }),
      keepalive: true,
    });
  }, [activeIndex, slides]);

  if (!current) return null;

  function show(index: number) {
    const target = (index + slides.length) % slides.length;
    if (loaded.current.has(target)) setActive(target);
    else setPending(target);
  }

  function markLoaded(index: number) {
    loaded.current.add(index);
    if (pending === index) {
      setPending(null);
      setActive(index);
    }
  }

  return (
    <div
      className={`hero-carousel hero-slide-${current.kind || "editorial"}`}
      style={
        { "--hero-slide-duration": `${duration}ms` } as React.CSSProperties
      }
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="hero-carousel-scenes" aria-hidden="true">
        {slides.map((slide, index) => (
          <div
            className={`${index === activeIndex ? "active" : index === (activeIndex - 1 + slides.length) % slides.length ? "previous" : ""} kind-${slide.kind || "editorial"}`}
            key={slide.id}
          >
            <Image
              src={slide.image}
              alt=""
              fill
              priority={index < 2}
              loading="eager"
              sizes="100vw"
              quality={88}
              onLoad={() => markLoaded(index)}
            />
          </div>
        ))}
      </div>
      {(slides.length > 1 || advert) && (
        <aside
          className={`hero-carousel-ui ${current.kind === "text_ad" ? "animated-text-ad" : ""}`}
          aria-label="Featured announcements"
        >
          <div className="hero-carousel-meta" key={current.id}>
            <span>
              {advert ? "Sponsored · " : ""}
              {current.label || "Radio Pacis"}
            </span>
            <strong>{current.headline || "Peace of Christ for all"}</strong>
            {current.link && (
              <a
                href={current.link}
                onClick={() => {
                  if (advert)
                    void fetch("/api/hero-adverts/event", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        slideId: current.id,
                        event: "click",
                      }),
                      keepalive: true,
                    });
                }}
              >
                Explore announcement →
              </a>
            )}
          </div>
          {slides.length > 1 && (
            <div className="hero-carousel-controls">
              <button
                type="button"
                onClick={() => show(activeIndex - 1)}
                aria-label="Previous announcement"
              >
                ←
              </button>
              <div>
                {slides.map((slide, index) => (
                  <button
                    type="button"
                    className={index === activeIndex ? "active" : ""}
                    aria-label={`Show announcement ${index + 1}: ${slide.headline || slide.label}`}
                    onClick={() => show(index)}
                    key={slide.id}
                  >
                    <span />
                    <i key={`${activeIndex}-${index}`} />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => show(activeIndex + 1)}
                aria-label="Next announcement"
              >
                →
              </button>
              <small>
                {String(activeIndex + 1).padStart(2, "0")} /{" "}
                {String(slides.length).padStart(2, "0")}
              </small>
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
