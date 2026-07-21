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
].join(",");

export function ScrollMotion() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const registered = new WeakSet<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.12, rootMargin: "0px 0px -45px" });

    const register = () => {
      document.querySelectorAll(revealSelector).forEach((element, index) => {
        if (registered.has(element)) return;
        registered.add(element);
        element.classList.add("motion-reveal");
        (element as HTMLElement).style.setProperty("--reveal-delay", `${Math.min(index % 4, 3) * 75}ms`);
        observer.observe(element);
      });
    };

    const frame = window.requestAnimationFrame(register);
    const mutations = new MutationObserver(register);
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      window.cancelAnimationFrame(frame);
      mutations.disconnect();
      observer.disconnect();
    };
  }, [pathname]);

  return null;
}
