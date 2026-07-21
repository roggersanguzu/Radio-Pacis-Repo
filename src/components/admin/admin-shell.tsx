"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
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
  const style = {
    "--admin-primary": theme.adminPrimaryColor,
    "--admin-accent": theme.adminAccentColor,
    "--admin-sidebar": theme.adminSidebarColor,
    "--admin-bg": theme.adminBackgroundColor,
    "--admin-card": theme.adminCardColor,
  } as CSSProperties;

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return <div className="admin-app" style={style}>
    <aside className="admin-sidebar">
      <Link className="admin-brand" href="/admin"><Image src="/brand/radio-pacis-3d.png" alt="Radio Pacis" width={190} height={140} /></Link>
      <nav>{links.filter(([label]) => label !== "Team & admins" || user.role === "super_admin").map(([label, href, icon]) => <Link className={pathname === href ? "active" : ""} href={href} key={href}><i>{icon}</i>{label}</Link>)}</nav>
      <div className="admin-user"><span>{user.name.split(" ").map(part => part[0]).join("").slice(0, 2)}</span><div><strong>{user.name}</strong><small>{user.role.replace("_", " ")}</small></div><button onClick={logout} aria-label="Sign out">↗</button></div>
    </aside>
    <div className="admin-workspace">
      <header className="admin-top"><div><span className="live-dot" /> System operational</div><a href="/" target="_blank">View live website ↗</a></header>
      {children}
    </div>
  </div>;
}
