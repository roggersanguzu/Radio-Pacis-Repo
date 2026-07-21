import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { stations } from "@/data/site";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Programme Schedule", description: "Plan your listening with the Radio Pacis weekly schedule for 90.9 Arua, 94.5 Nebbi, 101.4 Gulu and 104.8 Moyo.", path: "/programmes/schedule", keywords: ["Radio Pacis schedule", "90.9 FM schedule", "94.5 FM Nebbi"] });
const slots = [
  ["05:00", "Morning Prayer", "Faith"], ["06:00", "Morning Magazine", "News"], ["09:00", "Community Voice", "Talk"], ["12:00", "News at Noon", "News"], ["14:00", "Afternoon Mix", "Music"], ["16:00", "Drive Time", "Entertainment"], ["19:00", "Evening News", "News"], ["21:00", "Night Cafe", "Music"],
];
export default function SchedulePage() { return <><PageHero eyebrow="Weekly schedule" title="Plan your listening." description="A clear guide to the day across all four Radio Pacis frequencies." /><section className="content-section"><div className="container"><div className="schedule-days"><button className="active">Monday</button>{["Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].map(day => <button key={day}>{day}</button>)}</div><div className="schedule-grid"><aside>{stations.map(station => <div key={station.frequency}><strong>{station.frequency}</strong><span>{station.location}</span></div>)}</aside><div className="schedule-list">{slots.map(([time,title,type]) => <article key={time}><time>{time}</time><div><span>{type}</span><h2>{title}</h2></div><strong>{stations.map(s => s.frequency.split(" ")[0]).join(" · ")}</strong></article>)}</div></div><p className="schedule-note">Schedule shown is an editorial preview and may change for live news, special events and liturgical broadcasts.</p></div></section></>; }
