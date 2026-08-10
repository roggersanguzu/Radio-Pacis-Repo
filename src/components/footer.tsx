"use client";
import Link from "next/link";
import Image from "next/image";
import { navigation, officialLogo, type Station } from "@/data/site";
import { MailIcon, MapPinIcon, PhoneIcon } from "./icons";
import { NewsletterForm } from "./newsletter-form";
import type { defaultSettings } from "@/lib/content";
import { useI18n } from "@/components/i18n-provider";

export function Footer({ settings, stations }: { settings: typeof defaultSettings; stations: Station[] }) {
  const { locale, dictionary: t } = useI18n();
  const localize = (href: string) => `/${locale}${href === "/" ? "" : href}`;
  return (
    <footer className="footer">
      <div className="container footer-main">
        <div className="footer-brand">
          <Image src={officialLogo} alt="Radio Pacis" width={176} height={64} />
          <p>{t.tagline}. {t.footer.description}</p>
          <div className="footer-socials"><a href="https://www.facebook.com/RadioPacis" target="_blank" rel="noreferrer">Facebook</a><a href="https://twitter.com/radiopacisnews" target="_blank" rel="noreferrer">X / Twitter</a></div>
        </div>
        <div>
          <h2>{t.nav.explore}</h2>
          <ul>{navigation.slice(0, 5).map((item) => <li key={item.label}><Link href={localize(item.href)}>{item.label}</Link></li>)}</ul>
        </div>
        <div>
          <h2>{t.nav.stations}</h2>
          <ul>{stations.map((station) => <li key={station.frequency}><Link href={`/${locale}#listen-live`}>{station.frequency} · {station.location}</Link></li>)}</ul>
        </div>
        <div>
          <h2>{t.footer.contact}</h2>
          <ul className="contact-list">
            <li><MapPinIcon /><span>2V8V+2Q7, Arua, Uganda</span></li>
            <li><PhoneIcon /><a href={`tel:${settings.contactPhone.replace(/\s/g, "")}`}>{settings.contactPhone}</a></li>
            <li><MailIcon /><a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a></li>
          </ul>
        </div>
      </div>
      <div className="container newsletter-row">
        <div><span className="eyebrow">{t.footer.briefing}</span><h2>{t.footer.briefingTitle}</h2></div>
        <NewsletterForm />
      </div>
      <div className="footer-bottom"><div className="container"><p>© {new Date().getFullYear()} Radio Pacis. {t.footer.rights}</p><div><Link href={`/${locale}/contact`}>{t.footer.privacy}</Link><Link href={`/${locale}/contact`}>{t.footer.terms}</Link></div></div></div>
    </footer>
  );
}
