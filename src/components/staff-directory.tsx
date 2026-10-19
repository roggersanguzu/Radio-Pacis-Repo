"use client";
import Image from "next/image";
import { useMemo, useState } from "react";

export type StaffMember = {
  id: string;
  name: string;
  role: string;
  bio: string;
  image?: string;
};
export function StaffDirectory({ members }: { members: StaffMember[] }) {
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("");
  const [visible, setVisible] = useState(12);
  const departments = useMemo(
    () => [...new Set(members.map((member) => member.role))].sort(),
    [members],
  );
  const filtered = useMemo(
    () =>
      members.filter(
        (member) =>
          member.name
            .toLocaleLowerCase()
            .includes(query.trim().toLocaleLowerCase()) &&
          (!department || member.role === department),
      ),
    [members, query, department],
  );
  function reset() {
    setQuery("");
    setDepartment("");
    setVisible(12);
  }
  return (
    <>
      <div className="staff-tools">
        <div className="staff-search">
          <label htmlFor="staff-name">Search staff by name</label>
          <div>
            <input
              id="staff-name"
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setVisible(12);
              }}
              placeholder="Enter a name, for example Ayiko Nelson…"
            />
            <button
              type="button"
              onClick={() => setQuery("")}
              disabled={!query}
              aria-label="Clear staff name search"
            >
              ×
            </button>
          </div>
        </div>
        <label className="staff-department">
          Department
          <select
            value={department}
            onChange={(event) => {
              setDepartment(event.target.value);
              setVisible(12);
            }}
          >
            <option value="">All departments</option>
            {departments.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <span>
          <strong>{filtered.length}</strong>{" "}
          {filtered.length === 1 ? "person" : "people"}
        </span>
      </div>
      {filtered.length ? (
        <div className="staff-grid">
          {filtered.slice(0, visible).map((member) => (
            <article className="staff-card" key={member.id}>
              {member.image ? (
                <div className="staff-photo">
                  <Image
                    src={member.image}
                    alt={member.name}
                    fill
                    sizes="110px"
                  />
                </div>
              ) : (
                <div className="staff-avatar">
                  {member.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)}
                </div>
              )}
              <div>
                <span>{member.role}</span>
                <h2>{member.name}</h2>
                <p>{member.bio}</p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="staff-empty">
          <b>No team member found</b>
          <p>Check the spelling or search all departments.</p>
          <button className="button button-primary" onClick={reset}>
            Clear filters
          </button>
        </div>
      )}
      {visible < filtered.length && (
        <button
          className="staff-more button button-primary"
          onClick={() => setVisible((value) => value + 12)}
        >
          Show more people
        </button>
      )}
    </>
  );
}
