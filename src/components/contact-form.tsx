"use client";

import { FormEvent, useState } from "react";

export function ContactForm() {
  const [state, setState] = useState<{ status: "idle" | "loading" | "success" | "error"; message?: string }>({ status: "idle" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setState({ status: "loading" });
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(form)) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to send your message.");
      formElement.reset();
      setState({ status: "success", message: `Thank you. Your message reference is ${data.reference}.` });
    } catch (error) {
      setState({ status: "error", message: error instanceof Error ? error.message : "Please try again." });
    }
  }

  return <form className="contact-form" onSubmit={submit}>
    <div className="field-row"><label>Full name<input name="name" type="text" autoComplete="name" required minLength={2} /></label><label>Email address<input name="email" type="email" autoComplete="email" required /></label></div>
    <div className="field-row"><label>Phone number<input name="phone" type="tel" autoComplete="tel" placeholder="+256…" /></label><label>What can we help with?<select name="topic" defaultValue="general"><option value="general">General enquiry</option><option value="news">News tip</option><option value="programmes">Programmes & requests</option><option value="advertising">Advertising & partnerships</option><option value="careers">Careers & bids</option></select></label></div>
    <label>Your message<textarea name="message" rows={6} required minLength={10} maxLength={3000} /></label>
    <label className="consent"><input name="consent" type="checkbox" required value="yes" /><span>I agree that Radio Pacis may use these details to respond to my enquiry.</span></label>
    <button className="button button-primary" type="submit" disabled={state.status === "loading"}>{state.status === "loading" ? "Sending…" : "Send message"}</button>
    <p className={`form-status ${state.status}`} aria-live="polite">{state.message}</p>
  </form>;
}
