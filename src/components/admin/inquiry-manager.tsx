"use client";

import { useCallback, useEffect, useState } from "react";

type InquiryItem = {
  _id: string;
  reference: string;
  name: string;
  email: string;
  phone?: string;
  topic: string;
  message: string;
  details?: Record<string, string>;
  status: string;
  createdAt: string;
};

export function InquiryManager() {
  const [items, setItems] = useState<InquiryItem[]>([]);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/admin/inquiries");
    const data = await response.json();
    if (response.ok) setItems(data);
    else setMessage(data.error);
  }, []);

  useEffect(() => {
    const task = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(task);
  }, [load]);

  async function update(id: string, status: string) {
    const response = await fetch(`/api/admin/inquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!response.ok) {
      const data = await response.json();
      setMessage(data.error || "Unable to update this submission.");
      return;
    }
    void load();
  }

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span>Listener relationship desk</span>
          <h1>Enquiries & requests</h1>
          <p>
            Every question, song request, news tip and partnership request in
            one accountable inbox.
          </p>
        </div>
        <span className="admin-count">
          {items.filter((item) => item.status === "new").length} new
        </span>
      </div>
      <p className="admin-flash">{message}</p>
      <div className="inquiry-list">
        {items.length === 0 ? (
          <div className="admin-empty">
            No submissions yet, or MongoDB is not connected.
          </div>
        ) : (
          items.map((item) => (
            <article key={item._id}>
              <div className="inquiry-meta">
                <span className={`status-${item.status}`}>
                  {item.status.replace("_", " ")}
                </span>
                <small>
                  {item.reference} · {new Date(item.createdAt).toLocaleString()}
                </small>
              </div>
              <h2>{item.name}</h2>
              <div className="inquiry-contact">
                <a href={`mailto:${item.email}`}>{item.email}</a>
                {item.phone && <a href={`tel:${item.phone}`}>{item.phone}</a>}
                <span>{item.topic.replaceAll("_", " ")}</span>
              </div>
              {item.details && Object.keys(item.details).length > 0 && (
                <dl className="inquiry-details">
                  {Object.entries(item.details).map(([key, value]) => (
                    <div key={key}>
                      <dt>{key.replace(/([A-Z])/g, " $1")}</dt>
                      <dd>
                        {key === "mediaLink" ? (
                          <a href={value} target="_blank" rel="noreferrer">
                            Open recording ↗
                          </a>
                        ) : (
                          value
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              <p>{item.message}</p>
              <div className="inquiry-actions">
                <select
                  value={item.status}
                  onChange={(event) => update(item._id, event.target.value)}
                >
                  <option value="new">New</option>
                  <option value="in_progress">In progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="spam">Spam</option>
                </select>
                <a href={`mailto:${item.email}?subject=Re: ${item.reference}`}>
                  Reply by email ↗
                </a>
              </div>
            </article>
          ))
        )}
      </div>
    </>
  );
}
