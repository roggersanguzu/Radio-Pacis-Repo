"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { navigation } from "@/data/site";
import { ChevronDown, CloseIcon, HeadphonesIcon, MenuIcon } from "./icons";
import { ThemeToggle } from "./theme-toggle";
import { AccessibilityMenu } from "./accessibility-menu";
import type { defaultSettings } from "@/lib/content";

export function SiteHeader({ settings }: { settings: typeof defaultSettings }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const task = window.setTimeout(() => setMenuOpen(false), 0);
    return () => window.clearTimeout(task);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  return (
    <header className="site-header">
      <div className="topbar">
        <div className="container topbar-inner">
          <p>
            <span className="live-dot" /> {settings.announcement}
          </p>
          <div className="topbar-links">
            <a href={`tel:${settings.contactPhone.replace(/\s/g, "")}`}>{settings.contactPhone}</a>
            <span aria-hidden="true">•</span>
            <a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>
          </div>
        </div>
      </div>

      <div className="nav-shell">
        <div className="container nav-inner">
          <Link className="brand" href="/" aria-label="Radio Pacis home">
            <Image className="brand-badge" src="/brand/radio-pacis-favicon.png" alt="" width={58} height={58} priority />
            <span className="brand-wordmark"><strong><b>radio</b> Pacis</strong><small>Peace of Christ for all</small></span>
          </Link>

          <nav className="desktop-nav" aria-label="Primary navigation">
            {navigation.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <div
                  className={`nav-item ${active ? "is-active" : ""}`}
                  key={item.label}
                >
                  <Link href={item.href}>
                    {item.label}
                    {item.children && <ChevronDown className="nav-chevron" />}
                  </Link>
                  {item.children && (
                    <div className="dropdown">
                      <div className="dropdown-marker" />
                      {item.children.map((child) => (
                        <Link href={child.href} key={child.label}>
                          <strong>{child.label}</strong>
                          <span>{child.description}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="nav-actions">
            <ThemeToggle />
            <AccessibilityMenu />
            <a className="listen-button" href="#listen-live">
              <HeadphonesIcon />
              <span>Listen live</span>
            </a>
            <button
              className="mobile-toggle"
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            >
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>
      </div>

      <button className={`menu-backdrop ${menuOpen ? "is-open" : ""}`} type="button" tabIndex={menuOpen ? 0 : -1} aria-label="Close navigation menu" onClick={() => setMenuOpen(false)} />
      <nav
        id="mobile-menu"
        className={`mobile-menu ${menuOpen ? "is-open" : ""}`}
        aria-label="Mobile navigation"
      >
        <div className="container">
          {navigation.map((item) =>
            item.children ? (
              <details key={item.label} open={pathname.startsWith(item.href)}>
                <summary>
                  {item.label}
                  <ChevronDown />
                </summary>
                <Link className="mobile-parent-link" href={item.href} onClick={() => setMenuOpen(false)}>
                  Overview
                </Link>
                {item.children.map((child) => (
                  <Link href={child.href} key={child.label} onClick={() => setMenuOpen(false)}>
                    {child.label}
                  </Link>
                ))}
              </details>
            ) : (
              <Link className="mobile-home" href={item.href} key={item.label} onClick={() => setMenuOpen(false)}>
                {item.label}
              </Link>
            ),
          )}
        </div>
      </nav>
    </header>
  );
}
