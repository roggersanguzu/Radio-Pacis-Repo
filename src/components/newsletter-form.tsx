"use client";

import { FormEvent, useState } from "react";

export function NewsletterForm() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  async function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("loading");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: form.get("email") }) });
    setStatus(response.ok ? "success" : "error");
    if (response.ok) event.currentTarget.reset();
  }

  return (
    <form className="newsletter-form" onSubmit={subscribe}>
      <label className="sr-only" htmlFor="newsletter-email">Email address</label>
      <input id="newsletter-email" name="email" type="email" placeholder="Your email address" required />
      <button type="submit" disabled={status === "loading"}>{status === "loading" ? "Joining…" : "Join newsletter"}</button>
      <p aria-live="polite">{status === "success" ? "You’re on the list. Welcome!" : status === "error" ? "Please check your email and try again." : ""}</p>
    </form>
  );
}
