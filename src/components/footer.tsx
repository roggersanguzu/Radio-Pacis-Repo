"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { useI18n } from "@/components/i18n-provider";
import { MailIcon, MapPinIcon, PhoneIcon } from "@/components/icons";
import { NewsletterForm } from "@/components/newsletter-form";
import type { Station } from "@/data/site";
import type { defaultSettings } from "@/lib/content";
import styles from "./Footer.module.css";

type SocialName = "facebook" | "x" | "youtube";

function SocialIcon({ name }: { name: SocialName }) {
  if (name === "facebook") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8h3V4h-3c-3 0-5 2-5 5v3H6v4h3v6h4v-6h3l1-4h-4V9c0-.7.3-1 1-1Z"/></svg>;
  if (name === "youtube") return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 7.2a3 3 0 0 0-2.1-2.1C17 4.6 12 4.6 12 4.6s-5 0-6.9.5A3 3 0 0 0 3 7.2 31 31 0 0 0 2.5 12 31 31 0 0 0 3 16.8a3 3 0 0 0 2.1 2.1c1.9.5 6.9.5 6.9.5s5 0 6.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM10 15.3V8.7l5.7 3.3-5.7 3.3Z"/></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.9 3H22l-6.8 7.8L23 21h-6.1l-4.8-6.3L6.6 21H3.5l7.1-8.1L3.1 3h6.3l4.3 5.7L18.9 3Zm-1.1 16.2h1.7L8.4 4.7H6.6l11.2 14.5Z"/></svg>;
}

const socialLinks: Array<{ name: SocialName; label: string; href: string }> = [
  { name: "facebook", label: "Radio Pacis on Facebook", href: "https://www.facebook.com/RadioPacis" },
  { name: "x", label: "Radio Pacis on X", href: "https://x.com/radiopacisnews" },
  { name: "youtube", label: "Radio Pacis on YouTube", href: "https://www.youtube.com/@RadioPacis" },
];

export function Footer({ settings, stations }: { settings: typeof defaultSettings; stations: Station[] }) {
  const { locale, dictionary: t } = useI18n();
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const href = (path: string) => `/${locale}${path === "/" ? "" : path}`;
  const exploreLinks = [
    { label: t.nav.home, href: href("/") },
    { label: t.nav.about, href: href("/about") },
    { label: t.nav.staff, href: href("/staff") },
    { label: t.nav.programmes, href: href("/programmes") },
    { label: t.nav.careers, href: href("/careers") },
    { label: "Adverts", href: href("/adverts") },
  ];

  useEffect(() => {
    if (!isAdminModalOpen) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setIsAdminModalOpen(false); };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", closeOnEscape); };
  }, [isAdminModalOpen]);

  return <>
    <footer className={styles.footer}>
      <div className={`container ${styles.invitation}`}>
        <div><span>Rooted in Northern Uganda. Connected to you.</span><h2>Home is always<br /><em>within listening distance.</em></h2></div>
        <Link href={`${href("/")}#listen-live`}>Listen to Radio Pacis <span aria-hidden="true">↗</span></Link>
      </div>
      <div className={`container ${styles.grid}`}>
        <section className={styles.identity} aria-labelledby="footer-radio-pacis">
          <span className={styles.logo}><Image src="/brand/radio-pacis-favicon.png" alt="Radio Pacis station logo" width={72} height={72}/></span>
          <h2 id="footer-radio-pacis">Radio Pacis</h2>
          <strong>{t.tagline}</strong>
          <p>{t.footer.description}</p>
          <div className={styles.socials}>{socialLinks.map(item => <a href={item.href} target="_blank" rel="noreferrer" aria-label={item.label} key={item.name}><SocialIcon name={item.name}/></a>)}</div>
        </section>

        <nav className={styles.column} aria-labelledby="footer-explore"><h2 id="footer-explore">{t.nav.explore}</h2><ul>{exploreLinks.map(item => <li key={item.href}><Link href={item.href}>{item.label}</Link></li>)}</ul></nav>

        <section className={styles.column} aria-labelledby="footer-stations"><h2 id="footer-stations">{t.nav.stations}</h2><ul className={styles.stations}>{stations.map(station => <li key={station.frequency}><Link href={`${href("/")}#listen-live`}><span>{station.location} <b>{station.frequency}</b></span><em><i/>LIVE</em></Link></li>)}</ul></section>

        <section className={`${styles.column} ${styles.contact}`} aria-labelledby="footer-contact"><h2 id="footer-contact">{t.footer.contact}</h2><ul><li><MapPinIcon/><span>Arua HQ, Northern Uganda</span></li><li><PhoneIcon/><a href={`tel:${settings.contactPhone.replace(/\s/g, "")}`}>{settings.contactPhone}</a></li><li><MailIcon/><a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a></li></ul><div className={styles.newsletter}><span>The Pacis Briefing</span><h3>News from home, wherever you are.</h3><NewsletterForm/></div></section>
      </div>

      <div className={styles.utility}><div className={`container ${styles.utilityInner}`}><p>© {new Date().getFullYear()} Radio Pacis. All rights reserved.</p><nav aria-label="Legal and administration"><Link href={href("/privacy")}>Privacy</Link><Link href={href("/terms")}>Terms</Link><button type="button" onClick={() => setIsAdminModalOpen(true)}>Admin Login</button></nav></div></div>
    </footer>

    {isAdminModalOpen && <div className="admin-login-modal" role="dialog" aria-modal="true" aria-label="Radio Pacis administrator sign in" onMouseDown={event => { if (event.target === event.currentTarget) setIsAdminModalOpen(false); }}><button className="admin-login-modal-close" type="button" onClick={() => setIsAdminModalOpen(false)} aria-label="Close administrator sign in">×</button><AdminLoginForm/></div>}
  </>;
}
