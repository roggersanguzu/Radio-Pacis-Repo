import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Our History", description: "Explore the history of Radio Pacis, from its founding in Arua to a four-frequency community radio network serving Northern Uganda.", path: "/about/history", keywords: ["Radio Pacis history", "Arua radio history"] });
const milestones = [
  ["2001", "The first signal of an idea", "The Diocese of Arua begins the work of establishing a community radio station with Fr. Tonino Pasolini and Ms. Sherry Meyer."],
  ["2004", "Radio Pacis goes on air", "Testing begins in October on 90.9 FM. Radio Pacis officially launches on 26 November from the new Arua Diocese Media Centre."],
  ["2005", "Broadcasting around the clock", "Radio Pacis expands to 24-hour broadcasting, seven days a week, reaching communities in multiple local languages."],
  ["2007", "Best new station in Africa", "The BBC names Radio Pacis the best new radio station in Africa, recognising the station's distinctive community-centred broadcasting."],
  ["2007–20", "A network takes shape", "New frequencies extend service across Arua, Gulu and Moyo, creating a connected network for Northern Uganda."],
  ["Today", "Peace on every frequency", "Radio Pacis continues to evolve through digital broadcasting while keeping local people, languages and stories at its heart."],
];
export default function HistoryPage() { return <><PageHero eyebrow="Our history" title="More than twenty years on the air." description="The story of a community that never gave up on the radio it proudly calls “our radio.”" /><section className="content-section"><div className="container timeline">{milestones.map(([year,title,body]) => <article key={year}><div className="timeline-year">{year}</div><div><h2>{title}</h2><p>{body}</p></div></article>)}</div></section></>; }
