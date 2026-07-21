"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function AdminLoginForm() {
  const router = useRouter(); const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(""); const form = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
    const data = await response.json(); setLoading(false);
    if (!response.ok) { setError(data.error || "Login failed."); return; }
    router.push("/admin"); router.refresh();
  }
  return <div className="admin-login-card"><Image src="/brand/radio-pacis-3d.png" alt="Radio Pacis" width={320} height={240} priority /><span>Content command centre</span><h1>Welcome back.</h1><p>Sign in to manage the Radio Pacis digital platform.</p><form onSubmit={login}><label>Email address<input name="email" type="email" autoComplete="email" required /></label><label>Password<input name="password" type="password" autoComplete="current-password" required /></label><button type="submit" disabled={loading}>{loading ? "Signing in…" : "Sign in securely"}</button><p className="admin-error" aria-live="polite">{error}</p></form><Link href="/">← Back to website</Link></div>;
}
