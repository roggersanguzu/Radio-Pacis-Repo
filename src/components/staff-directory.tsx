"use client";
import Image from "next/image";
import { useMemo, useState } from "react";

export type StaffMember = { id: string; name: string; role: string; bio: string; image?: string };
export function StaffDirectory({ members }: { members: StaffMember[] }) {
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(12);
  const filtered = useMemo(() => members.filter(member => `${member.name} ${member.role} ${member.bio}`.toLowerCase().includes(query.toLowerCase())), [members, query]);
  return <><div className="staff-tools"><label><span className="sr-only">Search the Radio Pacis team</span><input type="search" value={query} onChange={event => { setQuery(event.target.value); setVisible(12); }} placeholder="Search presenters, journalists and staff…" /></label><span>{filtered.length} team members</span></div><div className="staff-grid">{filtered.slice(0, visible).map(member => <article className="staff-card" key={member.id}>{member.image ? <div className="staff-photo"><Image src={member.image} alt={member.name} fill sizes="110px" /></div> : <div className="staff-avatar">{member.name.split(" ").map(part => part[0]).join("").slice(0, 2)}</div>}<div><span>{member.role}</span><h2>{member.name}</h2><p>{member.bio}</p></div></article>)}</div>{visible < filtered.length && <button className="staff-more button button-primary" onClick={() => setVisible(value => value + 12)}>Show more people</button>}</>;
}
