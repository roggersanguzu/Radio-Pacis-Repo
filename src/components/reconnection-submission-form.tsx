"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/i18n-provider";

export function ReconnectionSubmissionForm() {
  const { locale } = useI18n();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<{ trackingCode: string; paymentStatus: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSubmitting(true); setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const body = Object.fromEntries(form.entries());
    try {
      const response = await fetch("/api/reconnections", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) setError(data.error || "Submission failed."); else { setReceipt(data); formElement.reset(); }
    } catch { setError("The booking service is unavailable. Please try again."); }
    finally { setSubmitting(false); }
  }

  return <section className="reconnection-portal">
    <header><span>Call My Ex · Second Chance</span><h1>Reconnect with care, dignity and consent.</h1><p>Ask a trained Radio Pacis presenter to facilitate a respectful conversation or private path toward closure.</p></header>
    <form onSubmit={submit} className="reconnection-form">
      <fieldset><legend>1. Your details</legend><div className="reconnection-fields"><label>Full name<input name="requesterName" required maxLength={120}/></label><label>Contact phone<input name="requesterPhone" type="tel" required placeholder="+256…"/></label><label>Professional email<input name="email" type="email" required/></label><label>Preferred station<select name="station" required defaultValue=""><option value="" disabled>Choose a signal hub</option>{["90.9 FM Arua", "94.5 FM Nebbi", "101.4 FM Gulu", "104.8 FM Moyo"].map(value => <option key={value}>{value}</option>)}</select></label></div></fieldset>
      <fieldset><legend>2. Who should we contact?</legend><div className="reconnection-fields"><label>Recipient name<input name="recipientName" required maxLength={120}/></label><label>Recipient phone<input name="recipientPhone" type="tel" required placeholder="+256…"/></label><label>Relationship type<select name="relationshipType" required defaultValue=""><option value="" disabled>Select relationship</option><option value="ex_partner">Ex-Partner</option><option value="estranged_friend">Estranged Friend</option><option value="family_member">Family Member</option><option value="apology_request">Apology Request</option></select></label></div></fieldset>
      <fieldset><legend>3. Your story</legend><label>What happened?<textarea name="storySummary" required minLength={30} maxLength={5000} rows={6} placeholder="Share the context our producer needs to assess this request safely."/></label><label>Message or question for the host<textarea name="hostMessage" required minLength={10} maxLength={2000} rows={4}/></label></fieldset>
      <fieldset><legend>4. Privacy and broadcast consent</legend><div className="reconnection-options"><label><input type="radio" name="consentMode" value="full_live" required/><span><strong>Broadcast On-Air</strong>Full names and a live call, subject to recipient consent.</span></label><label><input type="radio" name="consentMode" value="anonymous_private" required/><span><strong>Anonymous Story</strong>Changed first names and a private follow-up call.</span></label></div><p className="reconnection-safety">Radio Pacis will never place an ambush call. Producers verify suitability and seek recipient consent before any recording or broadcast.</p></fieldset>
      <fieldset><legend>5. Mobile money submission</legend><div className="reconnection-fields"><label>Provider<select name="paymentProvider" required defaultValue=""><option value="" disabled>Choose provider</option><option value="mtn_momo">MTN Mobile Money</option><option value="airtel_money">Airtel Money</option></select></label><label>Payment phone<input name="paymentPhone" type="tel" required placeholder="+256…"/></label><label>Transaction reference <small>(optional)</small><input name="paymentReference" maxLength={100}/></label></div><p className="reconnection-safety">Payment is marked pending verification until confirmed by the station. Never enter a mobile-money PIN on this website.</p></fieldset>
      {error && <p className="reconnection-error" role="alert">{error}</p>}<button className="button button-primary reconnection-submit" disabled={submitting}>{submitting ? "Submitting…" : "Submit secure booking"}</button>
    </form>
    {receipt && <div className="reconnection-receipt" role="status"><span>BOOKING RECEIVED</span><h2>{receipt.trackingCode}</h2><p>Producer review and payment verification are pending. Keep this reference private and use it to follow your booking.</p><Link className="button button-primary" href={`/${locale}/adverts/track?code=${receipt.trackingCode}`}>Track this request</Link></div>}
  </section>;
}
