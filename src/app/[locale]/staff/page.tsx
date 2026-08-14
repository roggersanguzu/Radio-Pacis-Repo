/* eslint-disable @next/next/no-html-link-for-pages */
import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { StaffDirectory, type StaffMember } from "@/components/staff-directory";
import { getPublishedContent } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { isLocale } from "@/i18n/config";

export const metadata: Metadata = pageMetadata({ title: "Radio Pacis Staff", description: "Meet the presenters, journalists, producers, technicians and leaders serving Radio Pacis audiences across Northern Uganda.", path: "/staff", keywords: ["Radio Pacis presenters", "Radio Pacis staff", "Uganda radio journalists"] });
const fallback: StaffMember[] = [
  { id: "charles", name: "Msgr. Charles Idraku", role: "Director", bio: "Provides leadership across all Radio Pacis frequencies." },
  { id: "tonino", name: "Fr. Tonino Pasolini", role: "Founder", bio: "Comboni missionary and first Director of Radio Pacis." },
  { id: "sherry", name: "Ms. Sherry Meyer", role: "Leadership Consultant", bio: "Co-founder, board member and a frequent voice on Radio Pacis." },
  { id: "victor", name: "Mr. Alicema Victor", role: "Chief Financial Officer", bio: "Leads financial stewardship for the Media Centre and radio network." },
];

export default async function StaffPage({ params }: { params: Promise<{ locale: string }> }) {
  const requestedLocale = (await params).locale;
  const dynamic = await getPublishedContent("staff", 0, 0, isLocale(requestedLocale) ? requestedLocale : "en");
  const members: StaffMember[] = dynamic.length ? dynamic.map((item: { _id: string; title: string; category?: string; excerpt?: string; body?: string; image?: string }) => ({ id: item._id, name: item.title, role: item.category && item.category !== "General" ? item.category : "Radio Pacis Team", bio: item.excerpt || item.body?.slice(0, 210) || "Serving listeners across the Radio Pacis network.", image: item.image })) : fallback;
  return <><PageHero eyebrow="Our people" title="The voices behind the voice." description="Journalists, presenters, technicians and leaders united by a commitment to community service." /><section className="content-section" id="leadership"><div className="container"><div className="content-heading"><span className="eyebrow">Leadership & team</span><h2>People with purpose.</h2><p>Our strength comes from diverse experience, local knowledge and a shared belief in radio’s power to serve.</p></div><StaffDirectory members={members} /></div></section><section className="team-cta" id="on-air"><div className="container"><div><span className="eyebrow light">Grow with us</span><h2>Your voice could be next.</h2><p>Discover careers, internships and the candidate-mentor pathway at Radio Pacis.</p></div><a className="button button-light" href="/careers">View opportunities</a></div></section></>;
}
