import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Awards and Recognition", description: "See the regional and international awards earned by Radio Pacis for broadcasting, journalism, sustainability and service.", path: "/about/awards", keywords: ["Radio Pacis awards", "Uganda radio awards"] });
const awards = [
  ["BBC", "Best New Radio Station in Africa", "2007", "Recognised for excellence, originality and service during the station's first years on air."],
  ["Energy Globe", "Solar Prize", "International", "Honoured for using photovoltaic power to reduce costs and advance renewable energy in rural Uganda."],
  ["USAID / SAFE", "Conflict-Sensitive Journalism", "2014", "Recognised as the best-performing station in promoting journalism that contributes to peace."],
  ["NSSF", "Best Employer in West Nile", "Regional", "Celebrated for building a strong workplace and investing in the people behind the broadcasts."],
];
export default function AwardsPage() { return <><PageHero eyebrow="Awards" title="Recognition rooted in service." description="The awards matter because they reflect the trust, discipline and community impact behind every broadcast." /><section className="content-section alt"><div className="container awards-grid">{awards.map(([org,title,year,body]) => <article className="award-card" key={title}><div><span>{org}</span><strong>{year}</strong></div><h2>{title}</h2><p>{body}</p></article>)}</div></section></>; }
