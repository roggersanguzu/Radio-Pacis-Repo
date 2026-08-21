"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { EyeIcon, EyeOffIcon } from "@/components/icons";

export function AdminLoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const form = new FormData(event.currentTarget);
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
          remember: form.get("remember") === "on",
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Login failed.");
        setLoading(false);
        return;
      }
      // Keep one stable pending state until the authenticated page replaces this form.
      router.replace("/admin/overview");
    } catch {
      setError(
        "The admin service is temporarily unavailable. Please try again.",
      );
      setLoading(false);
    }
  }

  return (
    <div className="admin-login-card">
      <header className="admin-login-brand">
        <span>
          <Image
            src="/brand/radio-pacis-app-icon-192.png"
            alt="Radio Pacis"
            width={80}
            height={80}
            priority
          />
        </span>
        <strong>Radio Pacis</strong>
        <small>Peace of Christ for all</small>
      </header>

      <div className="admin-login-intro">
        <h1>Admin Sign In</h1>
        <p>Enter your credentials to access the control panel.</p>
      </div>

      <form onSubmit={login} aria-busy={loading}>
        <label>
          <span>Email address</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="admin@radiopacis.org"
          />
        </label>
        <label>
          <span>Password</span>
          <div className="admin-password-field">
            <input
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              placeholder="••••••••"
            />
            <button
              className="admin-password-toggle"
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          </div>
        </label>
        <label className="admin-remember">
          <input name="remember" type="checkbox" />
          <span>Remember me on this device</span>
        </label>
        <button className="admin-submit" type="submit" disabled={loading}>
          {loading ? "Signing in…" : "Sign In"}
        </button>
        <p className="admin-error" aria-live="polite">
          {error}
        </p>
      </form>

      <Link href="/">← Back to website</Link>
    </div>
  );
}
