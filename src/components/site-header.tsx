"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { navigation } from "@/data/site";
import { ChevronDown, CloseIcon, HeadphonesIcon, MenuIcon } from "./icons";
import { ThemeToggle } from "./theme-toggle";
import { AccessibilityMenu } from "@/components/ui/AccessibilityMenu";
import type { defaultSettings } from "@/lib/content";
import { LanguageSwitcher } from "@/components/nav/LanguageSwitcher";
import { useI18n } from "@/components/i18n-provider";
import { OnAirBadge } from "@/components/nav/OnAirBadge";

export function SiteHeader({ settings }: { settings: typeof defaultSettings }) {
  const pathname = usePathname();
  const { locale, dictionary: t } = useI18n();
  const localize = (href: string) => `/${locale}${href === "/" ? "" : href}`;
  const currentPath = pathname.replace(new RegExp(`^/${locale}(?=/|$)`), "") || "/";
  const labels: Record<string, string> = { Home: t.nav.home, "About Us": t.nav.about, Staff: t.nav.staff, Programmes: t.nav.programmes, "Weekly Schedule": t.nav.schedule, Podcasts: t.nav.podcasts, Newsroom: t.nav.news, "Careers & Bids": t.nav.careers, "Support Us": t.nav.support, "Contact Us": t.nav.contact };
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
          <Link className="brand" href={`/${locale}`} aria-label={`Radio Pacis ${t.nav.home}`}>
            <Image className="brand-badge" src="/brand/radio-pacis-favicon.png" alt="" width={58} height={58} priority />
            <span className="brand-wordmark"><strong><b>radio</b> Pacis</strong><small>{t.tagline}</small></span>
          </Link>

          <nav className="desktop-nav" aria-label={t.nav.primary}>
            {navigation.map((item) => {
              const active =
                item.href === "/"
                  ? currentPath === "/"
                  : currentPath.startsWith(item.href);
              return (
                <div
                  className={`nav-item ${active ? "is-active" : ""}`}
                  key={item.label}
                >
                  <Link href={localize(item.href)}>
                    {labels[item.label] || item.label}
                    {item.children && <ChevronDown className="nav-chevron" />}
                  </Link>
                  {item.children && (
                    <div className="dropdown">
                      <div className="dropdown-marker" />
                      {item.children.map((child) => (
                        <Link href={localize(child.href)} key={child.label}>
                          <strong>{labels[child.label] || child.label}</strong>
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
            <OnAirBadge />
            <ThemeToggle />
            <AccessibilityMenu />
            <LanguageSwitcher />
            <a className="listen-button" href="#listen-live">
              <HeadphonesIcon />
              <span>{t.nav.listen}</span>
            </a>
            <button
              className="mobile-toggle"
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? t.nav.close : t.nav.open}
            >
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>
      </div>

      <button className={`menu-backdrop ${menuOpen ? "is-open" : ""}`} type="button" tabIndex={menuOpen ? 0 : -1} aria-label={t.nav.close} onClick={() => setMenuOpen(false)} />
      <nav
        id="mobile-menu"
        className={`mobile-menu ${menuOpen ? "is-open" : ""}`}
        aria-label={t.nav.mobile}
      >
        <div className="container">
          {navigation.map((item) =>
            item.children ? (
              <details key={item.label} open={currentPath.startsWith(item.href)}>
                <summary>
                  {labels[item.label] || item.label}
                  <ChevronDown />
                </summary>
                <Link className="mobile-parent-link" href={localize(item.href)} onClick={() => setMenuOpen(false)}>
                  {t.nav.overview}
                </Link>
                {item.children.map((child) => (
                  <Link href={localize(child.href)} key={child.label} onClick={() => setMenuOpen(false)}>
                    {labels[child.label] || child.label}
                  </Link>
                ))}
              </details>
            ) : (
              <Link className="mobile-home" href={localize(item.href)} key={item.label} onClick={() => setMenuOpen(false)}>
                {labels[item.label] || item.label}
              </Link>
            ),
          )}
        </div>
      </nav>
    </header>
  );
}
