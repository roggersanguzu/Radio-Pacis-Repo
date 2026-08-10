"use client";

import { FormEvent, useState } from "react";
import { useI18n } from "@/components/i18n-provider";

export function NewsletterForm() {
  const { dictionary: t } = useI18n();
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
      <label className="sr-only" htmlFor="newsletter-email">{t.forms.email}</label>
      <input id="newsletter-email" name="email" type="email" placeholder={t.forms.email} required />
      <button type="submit" disabled={status === "loading"}>{status === "loading" ? "Joining…" : "Join newsletter"}</button>
      <p aria-live="polite">{status === "success" ? "You’re on the list. Welcome!" : status === "error" ? "Please check your email and try again." : ""}</p>
    </form>
  );
}
