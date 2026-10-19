"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";

export function NewsImagePreview({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", onKeyDown); };
  }, [open]);
  return <>
    <button className={`news-image-preview ${className}`} type="button" aria-label={`View larger image: ${alt}`} onClick={() => setOpen(true)}>
      <img src={src} alt={alt} />
      <span aria-hidden="true">⌕</span>
    </button>
    {open && <div className="news-image-lightbox" role="dialog" aria-modal="true" aria-label={`Large image: ${alt}`} onMouseDown={event => { if (event.target === event.currentTarget) setOpen(false); }}>
      <button className="news-image-lightbox-close" type="button" aria-label="Close enlarged image" onClick={() => setOpen(false)}>×</button>
      <figure><img src={src} alt={alt} /><figcaption>{alt}</figcaption></figure>
    </div>}
  </>;
}
