"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { EyeIcon, EyeOffIcon } from "@/components/icons";

export function AdminLoginForm() {
  const router = useRouter(); const [error, setError] = useState(""); const [loading, setLoading] = useState(false); const [showPassword, setShowPassword] = useState(false);
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(""); const form = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
    const data = await response.json(); setLoading(false);
    if (!response.ok) { setError(data.error || "Login failed."); return; }
    router.push("/admin"); router.refresh();
  }
  return <div className="admin-login-card"><header className="admin-login-brand"><span><Image src="/brand/radio-pacis-app-icon-192.png" alt="" width={96} height={96} priority /></span><strong>Radio Pacis</strong><small>Peace of Christ for all</small><em>Content command centre</em></header><div className="admin-login-intro"><h1>Welcome back.</h1><p>Sign in to manage the Radio Pacis digital platform.</p></div><form onSubmit={login}><label><span>Email address</span><input name="email" type="email" autoComplete="email" required /></label><label><span>Password</span><div className="admin-password-field"><input name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required /><button className="admin-password-toggle" type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>{showPassword ? <EyeOffIcon /> : <EyeIcon />}</button></div></label><button className="admin-submit" type="submit" disabled={loading}>{loading ? "Signing in…" : "Sign in securely"}</button><p className="admin-error" aria-live="polite">{error}</p></form><Link href="/">← Back to website</Link></div>;
}
