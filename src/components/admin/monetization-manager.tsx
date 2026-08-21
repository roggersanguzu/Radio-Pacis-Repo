"use client"; /* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useState } from "react";
type RecordItem = Record<string, any>;
export function MonetizationManager({
  kind,
}: {
  kind: "announcements" | "diaspora";
}) {
  const [items, setItems] = useState<RecordItem[]>([]);
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    const response = await fetch(`/api/admin/${kind}`, { cache: "no-store" });
    const data = await response.json();
    if (response.ok) setItems(data);
    else setMessage(data.error);
  }, [kind]);
  useEffect(() => {
    const task = setTimeout(() => void load(), 0);
    return () => clearTimeout(task);
  }, [load]);
  async function save(item: RecordItem, form: HTMLFormElement) {
    const data = Object.fromEntries(new FormData(form));
    const response = await fetch(`/api/admin/${kind}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: item._id,
        ...data,
        verifiedForImpactWall: data.verifiedForImpactWall === "on",
      }),
    });
    const result = await response.json();
    setMessage(response.ok ? "Workflow saved." : result.error);
    if (response.ok) void load();
  }
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span>Direct monetization desk</span>
          <h1>
            {kind === "announcements"
              ? "Community announcements"
              : "Diaspora sponsorships"}
          </h1>
          <p>
            {kind === "announcements"
              ? "Review scripts, confirm airtime and manage direct broadcast bookings."
              : "Verify settlement, protect supporter privacy and approve Impact Wall recognition."}
          </p>
        </div>
        <span className="admin-count">
          {items.filter((item) => item.status.includes("pending")).length}{" "}
          pending
        </span>
      </div>
      <p className="admin-flash">{message}</p>
      <div className="data-admin-list">
        {items.map((item) => (
          <article key={item._id}>
            <header>
              <div>
                <span className="classified-status">
                  {item.status.replaceAll("_", " ")}
                </span>
                <strong>{item.trackingCode || item.referenceCode}</strong>
              </div>
              <small>{new Date(item.createdAt).toLocaleString()}</small>
            </header>
            <div className="data-request-summary">
              <h2>{item.submitterName || item.supporterName}</h2>
              <p>
                {kind === "announcements"
                  ? `${item.category.replaceAll("_", " ")} · ${item.stations.join(", ")} · UGX ${item.estimatedPriceUgx.toLocaleString()}`
                  : `${item.country} · ${item.tier.replaceAll("_", " ")} · $${item.amountUsd} ${item.frequency}`}
              </p>
              {item.scriptText && <blockquote>{item.scriptText}</blockquote>}
              {item.audioUrl && <audio controls src={item.audioUrl} />}
            </div>
            <form
              className="data-admin-editor"
              onSubmit={(event) => {
                event.preventDefault();
                void save(item, event.currentTarget);
              }}
            >
              <label>
                Status
                <select name="status" defaultValue={item.status}>
                  {(kind === "announcements"
                    ? [
                        "pending_review",
                        "quote_confirmed",
                        "payment_pending",
                        "approved",
                        "scheduled",
                        "aired",
                        "edits_requested",
                        "rejected",
                      ]
                    : [
                        "pending_payment",
                        "payment_confirmed",
                        "active",
                        "paused",
                        "completed",
                        "cancelled",
                      ]
                  ).map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              {kind === "announcements" ? (
                <>
                  <label>
                    Confirmed airtime
                    <input
                      name="scheduledAt"
                      type="datetime-local"
                      defaultValue={item.scheduledAt?.slice(0, 16) || ""}
                    />
                  </label>
                  <label className="wide">
                    Editorial notes
                    <textarea
                      name="editorialNotes"
                      defaultValue={item.editorialNotes}
                    />
                  </label>
                </>
              ) : (
                <>
                  <label>
                    Payment reference
                    <input
                      name="paymentReference"
                      defaultValue={item.paymentReference}
                    />
                  </label>
                  <label className="data-ethics">
                    <input
                      name="verifiedForImpactWall"
                      type="checkbox"
                      defaultChecked={item.verifiedForImpactWall}
                    />
                    <span>Verified for public Impact Wall</span>
                  </label>
                  <label className="wide">
                    Admin notes
                    <textarea
                      name="adminNotes"
                      defaultValue={item.adminNotes}
                    />
                  </label>
                </>
              )}
              <div className="data-admin-buttons">
                <button>Save workflow</button>
              </div>
            </form>
          </article>
        ))}
      </div>
    </>
  );
}
