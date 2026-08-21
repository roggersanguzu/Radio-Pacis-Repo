"use client";

import { FormEvent, useState } from "react";

export function AccountSecurity({ name, email }: { name: string; email: string }) {
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSaving(true);
    setMessage("");
    const response = await fetch("/api/account/password", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    const result = await response.json();
    setMessage(result.error || result.message);
    if (response.ok) form.reset();
    setSaving(false);
  }
  return <>
    <div className="admin-page-heading"><div><span>Personal security</span><h1>My account</h1><p>Manage the password used to access your Radio Pacis workspace.</p></div></div>
    <section className="account-security-card"><header><div><span>{name.slice(0, 1)}</span><div><strong>{name}</strong><small>{email}</small></div></div><b>Secure account</b></header><form onSubmit={submit}><label>Current password<input name="currentPassword" type="password" autoComplete="current-password" required /></label><label>New password<input name="newPassword" type="password" autoComplete="new-password" minLength={12} required /><small>Use at least 12 characters and avoid reused passwords.</small></label><label>Confirm new password<input name="confirmation" type="password" autoComplete="new-password" minLength={12} required /></label><button className="admin-primary" disabled={saving}>{saving ? "Updating…" : "Update my password"}</button></form>{message && <p className="admin-flash" role="status">{message}</p>}</section>
  </>;
}
