"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CloseIcon, LogOutIcon, MenuIcon, MoonIcon, SunIcon } from "@/components/icons";
import type { SessionUser } from "@/lib/auth";
import type { defaultSettings } from "@/lib/content";
import { hasPermission, roleLabels, type Permission } from "@/lib/rbac";

const links: Array<[string, string, string, Permission | "any"]> = [
  ["Overview & Analytics", "/admin/overview", "⌂", "any"],
  ["Super Admin Centre", "/admin/super-admin", "◆", "system.manage"],
  ["Content", "/admin/content", "◫", "content.manage"], ["Unified CMS", "/admin/cms", "▦", "content.manage"],
  ["Enquiries", "/admin/inquiries", "✉", "community.manage"], ["Stations", "/admin/stations", "◌", "stations.manage"],
  ["Media", "/admin/media", "◉", "media.manage"], ["Notifications", "/admin/notifications", "♢", "content.manage"],
  ["Classifieds", "/admin/classifieds", "▤", "commercial.manage"], ["Reconnections", "/admin/reconnections", "♡", "community.manage"],
  ["Announcements", "/admin/announcements", "◩", "content.manage"], ["Diaspora circle", "/admin/diaspora", "◎", "community.manage"],
  ["Data licensing", "/admin/data-requests", "⌁", "licenses.manage"], ["Revenue overview", "/admin/monetization-overview", "◇", "commercial.manage"],
  ["Live meter", "/studio/live-meter", "◒", "media.manage"], ["Site settings", "/admin/settings", "⚙", "system.manage"],
  ["Team & admins", "/admin/users", "♙", "users.manage"],
];

type AdminTheme = Pick<typeof defaultSettings, "adminPrimaryColor" | "adminAccentColor" | "adminSidebarColor" | "adminBackgroundColor" | "adminCardColor">;

export function AdminShell({ user, children, theme }: { user: SessionUser; children: React.ReactNode; theme: AdminTheme }) {
  const pathname = usePathname(); const router = useRouter();
  const [mode, setMode] = useState<"light" | "dark">("light"); const [drawerOpen, setDrawerOpen] = useState(false); const [loggingOut, setLoggingOut] = useState(false);
  useEffect(() => { const stored=localStorage.getItem("radio-pacis-admin-theme");const initial=stored==="dark"||(!stored&&matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light";const task=window.setTimeout(()=>setMode(initial),0);return()=>window.clearTimeout(task) }, []);
  useEffect(() => { const task=window.setTimeout(()=>setDrawerOpen(false),0);return()=>window.clearTimeout(task) }, [pathname]);
  useEffect(() => { if(!drawerOpen)return;const close=(event:KeyboardEvent)=>{if(event.key==="Escape")setDrawerOpen(false)};window.addEventListener("keydown",close);return()=>window.removeEventListener("keydown",close) }, [drawerOpen]);
  const style={"--admin-primary":theme.adminPrimaryColor,"--admin-accent":theme.adminAccentColor,"--admin-sidebar":theme.adminSidebarColor,"--admin-bg":theme.adminBackgroundColor,"--admin-card":theme.adminCardColor} as CSSProperties;
  async function logout(){if(loggingOut)return;setLoggingOut(true);try{const response=await fetch("/api/auth/logout",{method:"POST"});if(!response.ok)throw new Error();router.replace("/admin/login");router.refresh()}catch{setLoggingOut(false)}}
  function toggleMode(){const next=mode==="dark"?"light":"dark";setMode(next);localStorage.setItem("radio-pacis-admin-theme",next)}
  const visibleLinks=links.filter(([, , ,permission])=>permission==="any"||hasPermission(user.role,permission));
  return <div className="admin-app" style={style} data-admin-theme={mode} data-drawer-open={drawerOpen}>
    <button className="admin-drawer-toggle" type="button" onClick={()=>setDrawerOpen(value=>!value)} aria-expanded={drawerOpen} aria-controls="admin-sidebar" aria-label={drawerOpen?"Close administration menu":"Open administration menu"}>{drawerOpen?<CloseIcon/>:<MenuIcon/>}</button>
    <button className="admin-drawer-backdrop" type="button" aria-label="Close administration menu" onClick={()=>setDrawerOpen(false)}/>
    <aside className="admin-sidebar" id="admin-sidebar">
      <Link className="admin-brand" href="/admin/overview"><Image src="/brand/radio-pacis-app-icon-192.png" alt="Radio Pacis" width={64} height={64}/><span><strong>Radio Pacis</strong><small>Control Plane</small></span></Link>
      <nav aria-label="Administration">{visibleLinks.map(([label,href,icon])=><Link className={pathname===href?"active":""} href={href} key={href} title={label}><i>{icon}</i><span>{label}</span></Link>)}</nav>
      <div className="admin-sidebar-footer"><button className="admin-sidebar-theme" type="button" onClick={toggleMode}>{mode==="dark"?<SunIcon/>:<MoonIcon/>}<span>{mode==="dark"?"Light appearance":"Dark appearance"}</span></button><div className="admin-user"><span>{user.name.split(" ").map(part=>part[0]).join("").slice(0,2)}</span><div><strong>{user.name}</strong><small>{roleLabels[user.role]}</small></div></div><button className="admin-sidebar-logout" type="button" onClick={logout} disabled={loggingOut}><LogOutIcon/><b>{loggingOut?"Leaving…":"Log out"}</b></button></div>
    </aside>
    <div className="admin-workspace"><header className="admin-top"><div><span className="live-dot"/> System operational</div><a href="/" target="_blank">View live website ↗</a></header>{children}</div>
  </div>;
}
