"use client";

import { useEffect, useState } from "react";

type AuditItem = {
  _id: string;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  summary: string;
  createdAt: string;
};

export function AuditLogViewer() {
  const [items, setItems] = useState<AuditItem[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void fetch("/api/admin/audit-logs", { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (response.ok && Array.isArray(data)) setItems(data);
        else setError(typeof data.error === "string" ? data.error : "Unable to load the audit trail.");
      })
      .catch(() => setError("Unable to load the audit trail."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="admin-audit" aria-labelledby="audit-title">
      <header>
        <div>
          <span>Governance</span>
          <h2 id="audit-title">Administrative audit trail</h2>
          <p>Recent actions with the staff account and time recorded for each change.</p>
        </div>
        <strong>Latest {items.length || 250} actions</strong>
      </header>
      {error && <p className="admin-flash" role="alert">{error}</p>}
      <div className="admin-audit-scroll" role="region" aria-label="Administrative audit records" tabIndex={0}>
        <table>
          <thead><tr><th scope="col">Action</th><th scope="col">Change summary</th><th scope="col">Staff member</th><th scope="col">Role</th><th scope="col">Date and time</th></tr></thead>
          <tbody>
            {items.map(item => (
              <tr key={item._id}>
                <td><span className="admin-audit-action">{item.action.replaceAll("_", " ")}</span></td>
                <td>{item.summary}</td>
                <td><strong>{item.actorName}</strong><small>{item.actorEmail}</small></td>
                <td>{item.actorRole.replaceAll("_", " ")}</td>
                <td><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString("en-UG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kampala" })}</time></td>
              </tr>
            ))}
            {!loading && !error && !items.length && <tr><td colSpan={5} className="admin-audit-empty">No administrative actions have been recorded yet.</td></tr>}
            {loading && <tr><td colSpan={5} className="admin-audit-empty">Loading recent administrative actions…</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
