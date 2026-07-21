"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { LogOutIcon } from "@/components/icons";
import type { SessionUser } from "@/lib/auth";
import type { defaultSettings } from "@/lib/content";

const links = [
  ["Overview", "/admin", "⌂"],
  ["Content", "/admin/content", "◫"],
  ["Enquiries", "/admin/inquiries", "✉"],
  ["Stations", "/admin/stations", "◌"],
  ["Media", "/admin/media", "◉"],
  ["Site settings", "/admin/settings", "⚙"],
  ["Team & admins", "/admin/users", "♙"],
];

type AdminTheme = Pick<typeof defaultSettings,
  "adminPrimaryColor" | "adminAccentColor" | "adminSidebarColor" |
  "adminBackgroundColor" | "adminCardColor"
>;

export function AdminShell({ user, children, theme }: {
  user: SessionUser;
  children: React.ReactNode;
  theme: AdminTheme;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mode, setMode] = useState<"light" | "dark">("light");
  const [loggingOut, setLoggingOut] = useState(false);
  useEffect(() => { const stored = localStorage.getItem("radio-pacis-admin-theme"); const initial = stored === "dark" || (!stored && matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light"; const task = window.setTimeout(() => setMode(initial), 0); return () => window.clearTimeout(task); }, []);
  const style = {
    "--admin-primary": theme.adminPrimaryColor,
    "--admin-accent": theme.adminAccentColor,
    "--admin-sidebar": theme.adminSidebarColor,
    "--admin-bg": theme.adminBackgroundColor,
    "--admin-card": theme.adminCardColor,
  } as CSSProperties;

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout failed");
      router.replace("/admin/login");
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  }

  function toggleMode() { const next = mode === "dark" ? "light" : "dark"; setMode(next); localStorage.setItem("radio-pacis-admin-theme", next); }

  return <div className="admin-app" style={style} data-admin-theme={mode}>
    <aside className="admin-sidebar">
      <Link className="admin-brand" href="/admin"><Image src="/brand/radio-pacis-3d.png" alt="Radio Pacis" width={190} height={140} /></Link>
      <nav>{links.filter(([label]) => label !== "Team & admins" || user.role === "super_admin").map(([label, href, icon]) => <Link className={pathname === href ? "active" : ""} href={href} key={href}><i>{icon}</i>{label}</Link>)}</nav>
      <div className="admin-user"><span>{user.name.split(" ").map(part => part[0]).join("").slice(0, 2)}</span><div><strong>{user.name}</strong><small>{user.role.replace("_", " ")}</small></div><button className="admin-sidebar-logout" type="button" onClick={logout} disabled={loggingOut} aria-label="Log out of Radio Pacis administration"><LogOutIcon /><b>{loggingOut ? "Leaving…" : "Log out"}</b></button></div>
    </aside>
    <div className="admin-workspace">
      <header className="admin-top"><div><span className="live-dot" /> System operational</div><div className="admin-top-actions"><button onClick={toggleMode} aria-label={`Switch to ${mode === "dark" ? "light" : "dark"} mode`}>{mode === "dark" ? "☀ Light" : "◐ Dark"}</button><a href="/" target="_blank">View live website ↗</a><button className="admin-top-logout" type="button" onClick={logout} disabled={loggingOut}><LogOutIcon />{loggingOut ? "Logging out…" : "Log out"}</button></div></header>
      {children}
    </div>
  </div>;
}
