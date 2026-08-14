"use client";

import { FormEvent, useState } from "react";

type Result = { trackingCode: string; status: string; stations?: string[]; station?: string; scheduledAt?: string; airedAt?: string; preferredSlot?: string; editorialNotes?: string; producerNotes?: string };
const referencePattern = /^(?:ARC-\d{4}-\d{5}|RP-(?:AD|ANNC|LOVE)-\d{4})$/;
const approvedStatuses = new Set(["approved", "approved_queued", "scheduled", "aired"]);

export function AdvertTrackingCard({ compact = false, initialCode = "" }: { compact?: boolean; initialCode?: string }) {
  const [code, setCode] = useState(initialCode);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function formatReference(value: string) {
    return value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 14);
  }

  async function track(event: FormEvent) {
    event.preventDefault();
    const reference = code.trim().toUpperCase();
    setError(""); setResult(null);
    if (!reference) return setError("Enter your reference number to continue.");
    if (!referencePattern.test(reference)) return setError("Use a valid reference such as RP-AD-8942, RP-LOVE-8942, or ARC-2026-00184.");
    setLoading(true);
    try {
      const response = await fetch(`/api/adverts/track?code=${encodeURIComponent(reference)}`, { cache: "no-store" });
      const data = await response.json();
      if (response.ok) setResult(data); else setError(data.error || "This reference number was not recognised.");
    } catch { setError("The status service is temporarily unavailable. Please try again."); }
    finally { setLoading(false); }
  }

  const isApproved = Boolean(result && (approvedStatuses.has(result.status) || ["scheduled", "call_attempted"].includes(result.status)));
  const isAired = result?.status === "aired" || result?.status === "call_attempted";
  const appointment = result?.airedAt || result?.scheduledAt;
  const appointmentLabel = appointment ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(appointment)) : "Awaiting confirmation";

  return <section className={`advert-tracking-card ${compact ? "compact" : ""}`} aria-labelledby="advert-tracker-title">
    <div className="advert-tracker-intro"><span>APPLICATION &amp; ADVERT STATUS</span><h2 id="advert-tracker-title">Have you already submitted an advert?</h2><p>Enter your reference number to check its status.</p></div>
    <form onSubmit={track} noValidate><label htmlFor="advert-reference">Reference Number</label><div className="advert-tracker-controls"><input id="advert-reference" value={code} onChange={event => setCode(formatReference(event.target.value))} placeholder="RP-AD-0008 or RP-LOVE-8942" inputMode="text" autoComplete="off" aria-describedby={error ? "advert-tracker-error" : undefined}/><button disabled={loading} type="submit"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>{loading ? "Checking…" : "Track Status"}</button></div></form>
    {error && <p className="tracker-error" id="advert-tracker-error" role="alert"><strong>Reference not found.</strong> {error}</p>}
    {result && <div className="advert-status-result" aria-live="polite"><header><span>Reference</span><strong>{result.trackingCode}</strong></header><ol>
      <li className="done"><i>✓</i><div><small>STEP 1</small><strong>Application Received &amp; Under Editorial Review</strong><span>Your submission is safely recorded.</span></div></li>
      <li className={isApproved ? "done" : "current"}><i>{isApproved ? "✓" : "2"}</i><div><small>STEP 2</small><strong>Approved &amp; Scheduled in Studio Queue</strong><span>{isApproved ? "Editorial approval completed." : "Editorial review is currently in progress."}</span></div></li>
      <li className={isAired ? "done" : isApproved ? "current" : "pending"}><i>{isAired ? "✓" : "3"}</i><div><small>STEP 3</small><strong>Call Attempted / Aired On-Air</strong><span>{isAired ? `${result.stations?.join(", ") || result.station || "Radio Pacis"} · ${appointmentLabel}${result.preferredSlot ? ` · ${result.preferredSlot.replaceAll("_", " ")}` : ""}` : isApproved ? `${result.stations?.join(", ") || result.station || "Radio Pacis"} · ${appointmentLabel}` : "Station, date and time appear after scheduling."}</span></div></li>
    </ol>{(result.editorialNotes || result.producerNotes) && <p className="tracker-editorial-note">Editorial note: {result.editorialNotes || result.producerNotes}</p>}</div>}
  </section>;
}
