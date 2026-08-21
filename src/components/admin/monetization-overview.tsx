"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
type Item = {
  _id: string;
  referenceCode?: string;
  trackingCode?: string;
  organizationName?: string;
  companyName?: string;
  status: string;
  createdAt: string;
  rightsType?: string;
  districts?: string[];
  estimatedReach?: number;
};
type Channel = {
  key: string;
  label: string;
  href: string;
  total: number;
  pending: number;
  recent: Item[];
};
export function MonetizationOverview() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    const response = await fetch("/api/admin/monetization-overview", {
      cache: "no-store",
    });
    const data = await response.json();
    if (response.ok) setChannels(data);
    else setMessage(data.error);
  }, []);
  useEffect(() => {
    const task = setTimeout(() => void load(), 0);
    return () => clearTimeout(task);
  }, [load]);
  async function save(
    event: React.FormEvent<HTMLFormElement>,
    channel: string,
    id: string,
  ) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch("/api/admin/commercial-workflow", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel, id, ...values }),
    });
    const data = await response.json();
    setMessage(response.ok ? "Commercial workflow updated." : data.error);
    if (response.ok) void load();
  }
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span>Five-channel revenue control</span>
          <h1>Monetization overview</h1>
          <p>
            One operational view across data, community announcements, diaspora
            giving, archive rights and corporate campaigns.
          </p>
        </div>
        <span className="admin-count">
          {channels.reduce((sum, item) => sum + item.pending, 0)} actions due
        </span>
      </div>
      <p className="admin-flash">{message}</p>
      <div className="revenue-summary">
        {channels.map((channel) => (
          <Link href={channel.href} key={channel.key}>
            <span>{channel.label}</span>
            <strong>{channel.pending}</strong>
            <small>pending · {channel.total} total</small>
          </Link>
        ))}
      </div>
      {channels
        .filter((channel) => ["syndication", "corporate"].includes(channel.key))
        .map((channel) => (
          <section
            className="commercial-queue"
            id={channel.key}
            key={channel.key}
          >
            <header>
              <h2>{channel.label}</h2>
              <span>{channel.pending} pending</span>
            </header>
            {channel.recent.map((item) => (
              <article key={item._id}>
                <div>
                  <strong>{item.referenceCode}</strong>
                  <h3>{item.organizationName || item.companyName}</h3>
                  <p>
                    {item.rightsType?.replaceAll("_", " ") ||
                      item.districts?.join(", ")}{" "}
                    {item.estimatedReach
                      ? `· ${item.estimatedReach.toLocaleString()} estimated reach`
                      : ""}
                  </p>
                </div>
                <form
                  onSubmit={(event) => void save(event, channel.key, item._id)}
                >
                  <select name="status" defaultValue={item.status}>
                    {(channel.key === "syndication"
                      ? [
                          "pending_review",
                          "quote_sent",
                          "contract_pending",
                          "contract_signed",
                          "master_preparing",
                          "delivered",
                          "rejected",
                          "closed",
                        ]
                      : [
                          "pending_review",
                          "proposal_sent",
                          "contract_pending",
                          "approved",
                          "scheduled",
                          "completed",
                          "rejected",
                        ]
                    ).map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                  <input
                    name="amount"
                    type="number"
                    min="0"
                    placeholder="Quote"
                  />
                  <input
                    name="currency"
                    defaultValue={channel.key === "syndication" ? "USD" : "UGX"}
                    maxLength={3}
                  />
                  <input
                    name={
                      channel.key === "syndication"
                        ? "contractUrl"
                        : "proposalUrl"
                    }
                    type="url"
                    placeholder="Contract / proposal URL"
                  />
                  {channel.key === "syndication" && (
                    <input
                      name="masterDeliveryUrl"
                      type="url"
                      placeholder="Secured master URL"
                    />
                  )}
                  <textarea name="adminNotes" placeholder="Commercial notes" />
                  <button>Save</button>
                </form>
              </article>
            ))}
          </section>
        ))}
    </>
  );
}
