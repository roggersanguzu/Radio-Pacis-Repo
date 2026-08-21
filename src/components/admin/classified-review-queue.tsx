"use client";
import { useCallback, useEffect, useState } from "react";
type Item = {
  _id: string;
  trackingCode: string;
  advertiserName: string;
  phone: string;
  stations: string[];
  category: string;
  scriptText: string;
  audioUrl?: string;
  requestedDates: string[];
  status: string;
  editorialNotes?: string;
  scheduledAt?: string;
  createdAt: string;
};
export function ClassifiedReviewQueue() {
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    const response = await fetch("/api/admin/classifieds");
    const data = await response.json();
    if (response.ok) setItems(data);
    else setMessage(data.error);
  }, []);
  useEffect(() => {
    const task = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(task);
  }, [load]);
  async function update(
    item: Item,
    status: string,
    notes: string,
    scheduledAt?: string,
  ) {
    const response = await fetch("/api/admin/classifieds", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: item._id,
        status,
        editorialNotes: notes,
        scheduledAt,
      }),
    });
    const data = await response.json();
    if (!response.ok) setMessage(data.error);
    else void load();
  }
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span>Commercial traffic desk</span>
          <h1>Classified review queue</h1>
          <p>
            Review community adverts, request corrections and queue approved
            scripts for broadcast.
          </p>
        </div>
        <span className="admin-count">
          {items.filter((item) => item.status === "pending_approval").length}{" "}
          pending
        </span>
      </div>
      <p className="admin-flash">{message}</p>
      <div className="classified-admin-list">
        {items.map((item) => (
          <article key={item._id}>
            <header>
              <span className={`classified-status status-${item.status}`}>
                {item.status.replaceAll("_", " ")}
              </span>
              <strong>{item.trackingCode}</strong>
              <small>{new Date(item.createdAt).toLocaleString()}</small>
            </header>
            <h2>{item.category.replaceAll("_", " ")}</h2>
            <p>
              <b>{item.advertiserName}</b> ·{" "}
              <a href={`tel:${item.phone}`}>{item.phone}</a>
            </p>
            <p>{item.stations.join(" · ")}</p>
            <blockquote>
              {item.scriptText || "Audio-only submission"}
            </blockquote>
            {item.audioUrl && (
              <audio src={item.audioUrl} controls preload="metadata" />
            )}
            <p>
              Requested:{" "}
              {item.requestedDates
                .map((date) => new Date(date).toLocaleDateString())
                .join(", ")}
            </p>
            <ClassifiedActions item={item} update={update} />
          </article>
        ))}
      </div>
    </>
  );
}
function ClassifiedActions({
  item,
  update,
}: {
  item: Item;
  update: (
    item: Item,
    status: string,
    notes: string,
    scheduledAt?: string,
  ) => Promise<void>;
}) {
  const [notes, setNotes] = useState(item.editorialNotes || "");
  const [schedule, setSchedule] = useState(
    item.scheduledAt?.slice(0, 16) || "",
  );
  return (
    <div className="classified-admin-actions">
      <textarea
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        placeholder="Editorial notes or requested changes"
      />
      <input
        type="datetime-local"
        value={schedule}
        onChange={(event) => setSchedule(event.target.value)}
      />
      <button onClick={() => void update(item, "edits_requested", notes)}>
        Request edits
      </button>
      <button
        onClick={() =>
          void update(
            item,
            schedule ? "scheduled" : "approved_queued",
            notes,
            schedule,
          )
        }
      >
        Approve & queue
      </button>
      <button onClick={() => void update(item, "aired", notes, schedule)}>
        Mark aired
      </button>
    </div>
  );
}
