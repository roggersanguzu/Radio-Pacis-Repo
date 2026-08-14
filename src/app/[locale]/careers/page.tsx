import type { Metadata } from "next";
import { ArrowRight } from "@/components/icons";
import { PageHero } from "@/components/page-hero";
import { getPublishedContent } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { isLocale } from "@/i18n/config";

export const metadata: Metadata = pageMetadata({ title: "Careers, Jobs and Bids", description: "Find verified Radio Pacis jobs, journalism opportunities, internships, procurement notices, bids and tenders.", path: "/careers", keywords: ["Radio Pacis jobs", "Arua jobs", "Uganda media jobs", "Radio Pacis tenders"] });
const fallbackRoles = [["Broadcast Journalist", "Arua · Full time", "Newsroom"], ["Digital Content Producer", "Arua · Full time", "Digital"], ["Candidate-Mentor Internship", "Across our stations · Internship", "Training"]];

export default async function CareersPage({ params }: { params: Promise<{ locale: string }> }) {
  const requestedLocale = (await params).locale;
  const dynamic = await getPublishedContent("career", 0, 0, isLocale(requestedLocale) ? requestedLocale : "en");
  const roles: string[][] = dynamic.length ? dynamic.map((item: { title: string; location?: string; category?: string; closingDate?: string }) => [item.title, `${item.location || "Arua"}${item.closingDate ? ` · Closes ${new Date(item.closingDate).toLocaleDateString("en-UG")}` : ""}`, item.category || "Opportunity"]) : fallbackRoles;
  return <><PageHero eyebrow="Careers & bids" title="Do work that reaches millions." description="Bring your talent, curiosity and commitment to a media organisation built around service." /><section className="content-section" id="roles"><div className="container jobs-layout"><div><span className="eyebrow">Open roles</span><h2>Find your place<br />at Radio Pacis.</h2><p>We welcome people who value accuracy, creativity, teamwork and the communities we serve.</p></div><div className="job-list">{roles.map(([title,meta,team])=><a className="job-card" href={`mailto:info@radiopacis.org?subject=${encodeURIComponent(`Career enquiry: ${title}`)}`} aria-label={`Apply for ${title}`} key={title}><div><span>{team}</span><h2>{title}</h2><p>{meta}</p></div><i className="job-card-arrow" aria-hidden="true"><ArrowRight /></i></a>)}</div></div></section><section className="content-section alt" id="internships"><div className="container prose-grid"><div><span className="eyebrow">Start your journey</span><h2>Candidate-Mentor programme.</h2></div><div className="prose"><p>For years, Radio Pacis has helped promising journalists and presenters grow through structured classroom learning, practical mentoring and live newsroom experience.</p><p>Applications are announced here and on air when a new intake opens. Radio Pacis does not charge application or interview fees.</p></div></div></section><section className="content-section" id="bids"><div className="container tender-panel"><div><span className="eyebrow light">Procurement</span><h2>Bids and tenders</h2><p>Current procurement notices, specifications and closing dates appear here through the Radio Pacis publishing system.</p></div><span className="tender-status">Verified opportunities only</span></div></section></>;
}
