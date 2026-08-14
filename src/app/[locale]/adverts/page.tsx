import Link from "next/link";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Adverts and Announcements", description: "Submit and track community adverts and announcements with Radio Pacis.", path: "/adverts" });

export default async function AdvertsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const services = [
    ["Submit an announcement", "Send a community notice, greeting, business message, or classified for editorial review.", `/${locale}/announcements/submit`],
    ["Reconnections & love segments", "Request a carefully moderated presenter-assisted reconnection or path toward closure.", `/${locale}/adverts/reconnect`],
    ["Track advert status", "Follow editorial review, studio scheduling, and confirmed airtime using your reference code.", `/${locale}/adverts/track`],
    ["Corporate media packages", "Plan an integrated broadcast, digital, interview, or event campaign.", `/${locale}/monetization/corporate`],
  ];
  return <main><section className="inner-hero"><div className="container"><span className="eyebrow light">Radio Pacis direct services</span><h1>Adverts &amp; Announcements</h1><p>Book directly, retain your reference number, and follow every stage through to broadcast.</p></div></section><section className="section"><div className="container service-route-grid">{services.map(([title, description, href]) => <Link href={href} key={href}><h2>{title}</h2><p>{description}</p><span>Continue →</span></Link>)}</div></section></main>;
}
