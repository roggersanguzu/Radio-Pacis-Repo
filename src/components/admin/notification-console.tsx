"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
type Campaign = {
  _id: string;
  title: string;
  body: string;
  sponsored: boolean;
  sent: number;
  failed: number;
  createdAt: string;
};
export function NotificationConsole() {
  const [data, setData] = useState<{
    subscribers: number;
    campaigns: Campaign[];
  }>({ subscribers: 0, campaigns: [] });
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const load = useCallback(async () => {
    const response = await fetch("/api/admin/notifications");
    if (response.ok) setData(await response.json());
  }, []);
  useEffect(() => {
    const task = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(task);
  }, [load]);
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setStatus("");
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const response = await fetch("/api/admin/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, sponsored: values.sponsored === "on" }),
    });
    const result = await response.json();
    setSending(false);
    if (!response.ok) return setStatus(result.error || "Broadcast failed.");
    setStatus(
      `Delivered to ${result.sent} listeners${result.failed ? `; ${result.failed} failed` : ""}.`,
    );
    form.reset();
    await load();
  }
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span>Listener engagement</span>
          <h1>Push notifications</h1>
          <p>
            Broadcast breaking regional news and clearly labelled sponsored
            announcements.
          </p>
        </div>
        <strong className="notification-subscriber-count">
          {data.subscribers.toLocaleString()} active subscribers
        </strong>
      </div>
      <form className="admin-editor notification-editor" onSubmit={send}>
        <div className="admin-form-grid">
          <label>
            Notification title
            <input
              name="title"
              maxLength={90}
              required
              placeholder="Breaking: Community update"
            />
          </label>
          <label>
            Deep link
            <input
              name="url"
              required
              pattern="/.*"
              defaultValue="/en/news"
              placeholder="/en/news/story-slug"
            />
          </label>
          <label className="admin-field-wide">
            Body text
            <textarea
              name="body"
              maxLength={240}
              required
              rows={4}
              placeholder="Write a concise alert for listeners…"
            />
          </label>
          <label>
            Station icon or logo
            <input
              name="icon"
              defaultValue="/brand/radio-pacis-app-icon-192.png"
            />
          </label>
          <label className="notification-sponsored">
            <input name="sponsored" type="checkbox" /> Sponsored corporate
            announcement
          </label>
        </div>
        <button className="admin-primary" disabled={sending}>
          {sending ? "Broadcasting…" : "Send notification"}
        </button>
        <p className="admin-flash" aria-live="polite">
          {status}
        </p>
      </form>
      <section className="notification-history">
        <h2>Recent broadcasts</h2>
        {data.campaigns.length ? (
          data.campaigns.map((item) => (
            <article key={item._id}>
              <span className={item.sponsored ? "sponsored" : "breaking"}>
                {item.sponsored ? "Sponsored" : "Breaking news"}
              </span>
              <div>
                <strong>{item.title}</strong>
                <p>{item.body}</p>
              </div>
              <small>
                {item.sent} sent · {item.failed} failed
                <br />
                {new Date(item.createdAt).toLocaleString()}
              </small>
            </article>
          ))
        ) : (
          <p>No broadcasts have been sent.</p>
        )}
      </section>
    </>
  );
}
