import Link from "next/link";
import Image from "next/image";
import { navigation, officialLogo, type Station } from "@/data/site";
import { MailIcon, MapPinIcon, PhoneIcon } from "./icons";
import { NewsletterForm } from "./newsletter-form";
import type { defaultSettings } from "@/lib/content";

export function Footer({ settings, stations }: { settings: typeof defaultSettings; stations: Station[] }) {
  return (
    <footer className="footer">
      <div className="container footer-main">
        <div className="footer-brand">
          <Image src={officialLogo} alt="Radio Pacis" width={176} height={64} />
          <p>Peace of Christ for all. Independent community broadcasting from Arua to Northern Uganda and beyond.</p>
          <div className="footer-socials"><a href="https://www.facebook.com/RadioPacis" target="_blank" rel="noreferrer">Facebook</a><a href="https://twitter.com/radiopacisnews" target="_blank" rel="noreferrer">X / Twitter</a></div>
        </div>
        <div>
          <h2>Explore</h2>
          <ul>{navigation.slice(0, 5).map((item) => <li key={item.label}><Link href={item.href}>{item.label}</Link></li>)}</ul>
        </div>
        <div>
          <h2>Our stations</h2>
          <ul>{stations.map((station) => <li key={station.frequency}><Link href="/#listen-live">{station.frequency} · {station.location}</Link></li>)}</ul>
        </div>
        <div>
          <h2>Contact</h2>
          <ul className="contact-list">
            <li><MapPinIcon /><span>2V8V+2Q7, Arua, Uganda</span></li>
            <li><PhoneIcon /><a href={`tel:${settings.contactPhone.replace(/\s/g, "")}`}>{settings.contactPhone}</a></li>
            <li><MailIcon /><a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a></li>
          </ul>
        </div>
      </div>
      <div className="container newsletter-row">
        <div><span className="eyebrow">The Pacis briefing</span><h2>News from home, wherever you are.</h2></div>
        <NewsletterForm />
      </div>
      <div className="footer-bottom"><div className="container"><p>© {new Date().getFullYear()} Radio Pacis. All rights reserved.</p><div><Link href="/contact">Privacy</Link><Link href="/contact">Terms</Link></div></div></div>
    </footer>
  );
}
