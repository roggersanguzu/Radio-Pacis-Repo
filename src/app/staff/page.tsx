import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = { title: "Our Staff" };
const leaders = [
  ["CI", "Msgr. Charles Idraku", "Director", "Provides leadership across all Radio Pacis frequencies."],
  ["FT", "Fr. Tonino Pasolini", "Founder", "Comboni missionary and first Director of Radio Pacis."],
  ["SM", "Ms. Sherry Meyer", "Leadership Consultant", "Co-founder, board member and a frequent voice on Radio Pacis."],
  ["AV", "Mr. Alicema Victor", "Chief Financial Officer", "Leads financial stewardship for the Media Centre and radio network."],
  ["AG", "Mr. Apamaku Gaetano", "Station Manager", "Coordinates operations across the Radio Pacis frequencies."],
  ["NW", "Mr. Nyamua Walter", "IT Administrator", "Leads technology systems across every Radio Pacis location."],
  ["EB", "Mr. Enze Benon", "Programmes Manager", "Guides the programmes and presenters listeners hear each day."],
  ["ES", "Mr. Enguma Samson", "Chief Technician", "Keeps the network broadcasting reliably across Northern Uganda."],
];
export default function StaffPage() { return <><PageHero eyebrow="Our people" title="The voices behind the voice." description="Journalists, presenters, technicians and leaders united by a commitment to community service." /><section className="content-section" id="leadership"><div className="container"><div className="content-heading"><span className="eyebrow">Leadership & team</span><h2>People with purpose.</h2><p>Our strength comes from diverse experience, local knowledge and a shared belief in radio’s power to serve.</p></div><div className="staff-grid">{leaders.map(([initials,name,role,bio]) => <article className="staff-card" key={name}><div className="staff-avatar">{initials}</div><div><span>{role}</span><h2>{name}</h2><p>{bio}</p></div></article>)}</div></div></section><section className="team-cta" id="on-air"><div className="container"><div><span className="eyebrow light">Grow with us</span><h2>Your voice could be next.</h2><p>Discover careers, internships and the candidate-mentor pathway at Radio Pacis.</p></div><a className="button button-light" href="/careers">View opportunities</a></div></section></>; }
