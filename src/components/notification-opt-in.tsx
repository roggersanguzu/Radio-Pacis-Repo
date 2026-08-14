"use client";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";

function decodeKey(value: string) { const padding = "=".repeat((4 - value.length % 4) % 4); const raw = atob((value + padding).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(raw, char => char.charCodeAt(0)); }

export function NotificationOptIn() {
  const { locale } = useI18n(); const [supported, setSupported] = useState(false); const [state, setState] = useState<NotificationPermission | "loading">("default");
  useEffect(() => { const task = window.setTimeout(() => { const capable = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window; setSupported(capable); if (capable) setState(Notification.permission); }, 0); return () => window.clearTimeout(task); }, []);
  async function subscribe() {
    setState("loading");
    try {
      const permission = await Notification.requestPermission(); if (permission !== "granted") return setState(permission);
      const registration = await navigator.serviceWorker.register("/sw.js?v=2", { scope: "/", updateViaCache: "none" }); await registration.update(); await navigator.serviceWorker.ready;
      const keyResponse = await fetch("/api/notifications/subscribe"); if (!keyResponse.ok) throw new Error("Push configuration unavailable");
      const { publicKey } = await keyResponse.json();
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeKey(publicKey) });
      const response = await fetch("/api/notifications/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...subscription.toJSON(), locale }) });
      if (!response.ok) throw new Error("Subscription could not be saved"); setState("granted");
    } catch { setState(Notification.permission === "denied" ? "denied" : "default"); }
  }
  if (!supported || state === "denied") return null;
  return <button className={`notification-opt-in ${state === "granted" ? "is-enabled" : ""}`} type="button" onClick={() => void subscribe()} disabled={state === "loading" || state === "granted"} aria-label={state === "granted" ? "Notifications enabled" : "Enable notifications"}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><span>{state === "granted" ? "Alerts on" : "Enable alerts"}</span></button>;
}
