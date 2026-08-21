"use client";
import { useCallback, useEffect, useState } from "react";
type Item = {
  _id: string;
  trackingCode: string;
  requesterName: string;
  requesterPhone: string;
  email: string;
  station: string;
  recipientName: string;
  relationshipType: string;
  storySummary: string;
  hostMessage: string;
  consentMode: string;
  paymentStatus: string;
  status: string;
  producerNotes?: string;
  scheduledAt?: string;
  createdAt: string;
};
export function ReconnectionReviewQueue() {
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    const response = await fetch("/api/admin/reconnections", {
      cache: "no-store",
    });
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
    paymentStatus: string,
    producerNotes: string,
    scheduledAt: string,
  ) {
    const response = await fetch("/api/admin/reconnections", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: item._id,
        status,
        paymentStatus,
        producerNotes,
        scheduledAt,
      }),
    });
    const data = await response.json();
    if (response.ok) void load();
    else setMessage(data.error);
  }
  return (
    <main className="admin-main">
      <header className="admin-page-heading">
        <div>
          <span>Presenter safety desk</span>
          <h1>Reconnections &amp; Love Segments</h1>
          <p>
            Verify payment, assess consent and safeguarding risk, then schedule
            suitable calls.
          </p>
        </div>
        <span className="admin-count">
          {
            items.filter((item) => item.status === "pending_producer_review")
              .length
          }{" "}
          pending
        </span>
      </header>
      {message && <p className="admin-flash">{message}</p>}
      <div className="reconnection-admin-list">
        {items.map((item) => (
          <ReviewCard item={item} update={update} key={item._id} />
        ))}
      </div>
    </main>
  );
}
function ReviewCard({
  item,
  update,
}: {
  item: Item;
  update: (
    item: Item,
    status: string,
    payment: string,
    notes: string,
    schedule: string,
  ) => Promise<void>;
}) {
  const [status, setStatus] = useState(item.status);
  const [payment, setPayment] = useState(item.paymentStatus);
  const [notes, setNotes] = useState(item.producerNotes || "");
  const [schedule, setSchedule] = useState(
    item.scheduledAt?.slice(0, 16) || "",
  );
  return (
    <article>
      <header>
        <strong>{item.trackingCode}</strong>
        <span>{item.station}</span>
        <small>{new Date(item.createdAt).toLocaleString()}</small>
      </header>
      <div className="reconnection-admin-grid">
        <section>
          <h2>
            {item.requesterName} → {item.recipientName}
          </h2>
          <p>
            {item.relationshipType.replaceAll("_", " ")} ·{" "}
            {item.consentMode.replaceAll("_", " ")}
          </p>
          <p>
            <a href={`tel:${item.requesterPhone}`}>{item.requesterPhone}</a> ·{" "}
            <a href={`mailto:${item.email}`}>{item.email}</a>
          </p>
          <blockquote>{item.storySummary}</blockquote>
          <p>
            <b>Host message:</b> {item.hostMessage}
          </p>
        </section>
        <section>
          <label>
            Payment
            <select
              value={payment}
              onChange={(event) => setPayment(event.target.value)}
            >
              <option value="pending_verification">Pending verification</option>
              <option value="verified">Verified</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
          </label>
          <label>
            Workflow
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="pending_producer_review">
                Pending producer review
              </option>
              <option value="scheduled">Scheduled</option>
              <option value="call_attempted">Call attempted</option>
              <option value="aired">Aired</option>
              <option value="rejected">Rejected</option>
            </select>
          </label>
          <label>
            Scheduled time
            <input
              type="datetime-local"
              value={schedule}
              onChange={(event) => setSchedule(event.target.value)}
            />
          </label>
          <label>
            Producer notes
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </label>
          <button
            onClick={() => void update(item, status, payment, notes, schedule)}
          >
            Save review
          </button>
        </section>
      </div>
    </article>
  );
}
