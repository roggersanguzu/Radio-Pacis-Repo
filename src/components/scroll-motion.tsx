"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const revealSelector = [
  ".news-card",
  ".show-card",
  ".article-card",
  ".programme-card",
  ".staff-card",
  ".info-card",
  ".award-card",
  ".job-list article",
  ".support-grid article",
  ".section-heading",
  ".programme-toolbar",
  ".platform-card",
].join(",");

export function ScrollMotion() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let observer: IntersectionObserver | null = null;
    let timer: NodeJS.Timeout | null = null;

    const init = () => {
      document.documentElement.classList.add("js-ready");

      const registered = new WeakSet<Element>();
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add("is-revealed");
            observer?.unobserve(entry.target);
          }
        },
        { threshold: 0.1, rootMargin: "0px 0px -40px" }
      );

      const register = () => {
        document.querySelectorAll(revealSelector).forEach((element) => {
          if (registered.has(element)) return;
          registered.add(element);
          observer?.observe(element);
        });
      };

      register();
    };

    // Safely defer scroll observation until after React hydration completes
    timer = setTimeout(init, 300);

    return () => {
      if (timer) clearTimeout(timer);
      if (observer) observer.disconnect();
    };
  }, [pathname]);

  return null;
}
