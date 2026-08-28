"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, CloseIcon, MenuIcon } from "./icons";
import { ThemeToggle } from "./theme-toggle";
import { AccessibilityMenu } from "@/components/ui/AccessibilityMenu";
import type { defaultSettings } from "@/lib/content";
import { LanguageSwitcher } from "@/components/nav/LanguageSwitcher";
import { useI18n } from "@/components/i18n-provider";
import { GlobalSearch } from "@/components/nav/GlobalSearch";
import { newsroomCategories } from "@/components/news-subnav";

export function SiteHeader({ settings }: { settings: typeof defaultSettings }) {
  const pathname = usePathname();
  const { locale, dictionary: t } = useI18n();
  const localize = (href: string) => `/${locale}${href === "/" ? "" : href}`;
  const currentPath =
    pathname.replace(new RegExp(`^/${locale}(?=/|$)`), "") || "/";
  const labels = {
    newsroom: { en: "News", sw: "Habari", ar: "الأخبار", fr: "Actualités" },
    adverts: {
      en: "Adverts",
      sw: "Matangazo",
      ar: "الإعلانات",
      fr: "Annonces",
    },
    more: { en: "More", sw: "Zaidi", ar: "المزيد", fr: "Plus" },
    submit: {
      en: "Submit Announcement / Classified",
      sw: "Wasilisha Tangazo",
      ar: "إرسال إعلان مبوب",
      fr: "Déposer une annonce",
    },
    reconnect: {
      en: "Reconnections & Love Segments",
      sw: "Vipindi vya Upatanisho na Mapenzi",
      ar: "فقرات المصالحة والعلاقات",
      fr: "Réconciliation et relations",
    },
    track: {
      en: "Track Advert Status",
      sw: "Fuatilia Hali ya Tangazo",
      ar: "تتبع حالة الإعلان",
      fr: "Suivre une annonce",
    },
    community: {
      en: "Community",
      sw: "Jamii",
      ar: "المجتمع",
      fr: "Communauté",
    },
    enquiries: {
      en: "Listener Enquiries",
      sw: "Maswali ya Wasikilizaji",
      ar: "استفسارات المستمعين",
      fr: "Demandes des auditeurs",
    },
  } as const;
  const navItems = [
    { label: t.nav.home, href: "/" },
    { label: t.nav.about, href: "/about" },
    {
      label: "Programs",
      href: "/programmes",
      children: [
        { label: "Shows", href: "/programmes" },
        { label: t.nav.schedule, href: "/programmes/schedule" },
        { label: t.nav.podcasts, href: "/programmes/podcasts" },
      ],
    },
    {
      id: "newsroom",
      label: labels.newsroom[locale],
      href: "/news",
      children: newsroomCategories.map((category) => ({
        label: category.name,
        href: `/news?category=${encodeURIComponent(category.name)}`,
      })),
    },
    {
      label: labels.adverts[locale],
      href: "/adverts",
      children: [
        { label: labels.submit[locale], href: "/announcements/submit" },
        { label: labels.reconnect[locale], href: "/adverts/reconnect" },
        { label: labels.track[locale], href: "/adverts/track" },
        { label: t.monetization.data, href: "/monetization/data-licensing" },
        { label: t.monetization.corporate, href: "/monetization/corporate" },
        { label: t.monetization.diaspora, href: "/support/diaspora" },
      ],
    },
    {
      label: labels.more[locale],
      href: "/staff",
      children: [
        { label: t.nav.staff, href: "/staff" },
        { label: t.nav.careers, href: "/careers" },
        { label: "Support Radio Pacis", href: "/support" },
        { label: labels.community[locale], href: "/contact?topic=community" },
        {
          label: labels.enquiries[locale],
          href: "/contact?topic=listener_enquiry",
        },
      ],
    },
    { label: t.nav.contact, href: "/contact" },
  ];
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
            <a href={`tel:${settings.contactPhone.replace(/\s/g, "")}`}>
              {settings.contactPhone}
            </a>
            <span aria-hidden="true">•</span>
            <a href={`mailto:${settings.contactEmail}`}>
              {settings.contactEmail}
            </a>
          </div>
        </div>
      </div>

      <div className="nav-shell">
        <div className="container nav-inner">
          <Link
            className="brand"
            href={`/${locale}`}
            aria-label={`Radio Pacis ${t.nav.home}`}
          >
            <Image
              className="brand-badge"
              src="/brand/radio-pacis-favicon.png"
              alt=""
              width={58}
              height={58}
              priority
            />
            <span className="brand-wordmark">
              <strong>
                <b>radio</b> Pacis
              </strong>
              <small>{t.tagline}</small>
            </span>
          </Link>

          <nav className="desktop-nav" aria-label={t.nav.primary}>
            {navItems.map((item) => {
              const active =
                item.href === "/"
                  ? currentPath === "/"
                  : currentPath.startsWith(item.href) ||
                    item.children?.some((child) =>
                      currentPath.startsWith(child.href),
                    ) === true;
              return (
                <div
                  className={`nav-item ${item.children ? "has-submenu" : ""} ${item.id === "newsroom" ? "nav-item-newsroom" : ""} ${active ? "is-active" : ""}`}
                  key={item.label}
                >
                  <Link href={localize(item.href)}>
                    {item.label}
                    {item.children && (
                      <ChevronDown className="nav-chevron" focusable="false" />
                    )}
                  </Link>
                  {item.children && (
                    <div className="dropdown">
                      <div className="dropdown-marker" />
                      {item.children.map((child) => (
                        <Link href={localize(child.href)} key={child.label}>
                          <strong>{child.label}</strong>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="nav-actions">
            <GlobalSearch />
            <ThemeToggle />
            <AccessibilityMenu />
            <LanguageSwitcher />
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

      <button
        className={`menu-backdrop ${menuOpen ? "is-open" : ""}`}
        type="button"
        tabIndex={menuOpen ? 0 : -1}
        aria-label={t.nav.close}
        onClick={() => setMenuOpen(false)}
      />
      <nav
        id="mobile-menu"
        className={`mobile-menu ${menuOpen ? "is-open" : ""}`}
        aria-label={t.nav.mobile}
      >
        <div className="container">
          {navItems.map((item) =>
            item.children ? (
              <details
                className={
                  item.id === "newsroom" ? "mobile-newsroom-nav" : undefined
                }
                key={item.label}
                open={
                  currentPath.startsWith(item.href) ||
                  item.children.some((child) =>
                    currentPath.startsWith(child.href.split("?")[0]),
                  )
                }
              >
                <summary>
                  {item.label}
                  <ChevronDown
                    className="mobile-nav-chevron"
                    focusable="false"
                  />
                </summary>
                <Link
                  className="mobile-parent-link"
                  href={localize(item.href)}
                  onClick={() => setMenuOpen(false)}
                >
                  {t.nav.overview}
                </Link>
                {item.children.map((child) => (
                  <Link
                    href={localize(child.href)}
                    key={child.label}
                    onClick={() => setMenuOpen(false)}
                  >
                    {child.label}
                  </Link>
                ))}
              </details>
            ) : (
              <Link
                className="mobile-home"
                href={localize(item.href)}
                key={item.label}
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
            ),
          )}
        </div>
      </nav>
    </header>
  );
}
