"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CloseIcon, LogOutIcon, MenuIcon, MoonIcon, SunIcon } from "@/components/icons";
import type { SessionUser } from "@/lib/auth";
import type { defaultSettings } from "@/lib/content";
import { hasPermission, roleLabels, type Permission } from "@/lib/rbac";

type AdminLink = [string, string, string, Permission | "any"];
const linkGroups: Array<{ label: string; icon: string; links: AdminLink[] }> = [
  { label: "Dashboard", icon: "⌂", links: [
    ["Overview & analytics", "/admin/overview", "▦", "any"],
    ["Super admin centre", "/admin/super-admin", "◆", "system.manage"],
    ["Audit trail", "/admin/super-admin#audit-trail", "▤", "system.manage"],
  ] },
  { label: "Content & News", icon: "▤", links: [
    ["Content library", "/admin/content", "✎", "content.manage"],
    ["Unified CMS", "/admin/cms", "▧", "content.manage"],
    ["Announcements", "/admin/announcements", "◩", "content.manage"],
    ["Notifications", "/admin/notifications", "◈", "content.manage"],
  ] },
  { label: "Advert Management", icon: "◇", links: [
    ["Classifieds", "/admin/classifieds", "▱", "commercial.manage"],
    ["Reconnections", "/admin/reconnections", "♡", "community.manage"],
    ["Diaspora circle", "/admin/diaspora", "◎", "community.manage"],
    ["Data licensing", "/admin/data-requests", "⌁", "licenses.manage"],
    ["Revenue overview", "/admin/monetization-overview", "◊", "commercial.manage"],
  ] },
  { label: "Podcasts & Audio", icon: "◉", links: [
    ["Podcast studio", "/admin/podcasts", "◍", "content.manage"],
    ["Media library", "/admin/media", "♫", "media.manage"],
  ] },
  { label: "Live Operations", icon: "◌", links: [
    ["Stations", "/admin/stations", "◉", "stations.manage"],
    ["Live meter", "/studio/live-meter", "◒", "media.manage"],
    ["Cases & enquiries", "/admin/inquiries", "✉", "inquiries.manage"],
  ] },
  { label: "System Settings", icon: "⚙", links: [
    ["My account", "/admin/account", "●", "any"],
    ["Site settings & hero adverts", "/admin/settings", "⚙", "any"],
    ["Team & admins", "/admin/users", "♙", "users.manage"],
  ] },
];

type AdminTheme = Pick<typeof defaultSettings, "adminPrimaryColor" | "adminAccentColor" | "adminSidebarColor" | "adminBackgroundColor" | "adminCardColor">;

export function AdminShell({ user, children, theme }: { user: SessionUser; children: React.ReactNode; theme: AdminTheme }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mode, setMode] = useState<"light" | "dark">("light");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const drawerToggleRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const stored = localStorage.getItem("radio-pacis-admin-theme");
    const initial = stored === "dark" || (!stored && matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
    const task = window.setTimeout(() => setMode(initial), 0);
    return () => window.clearTimeout(task);
  }, []);
  useEffect(() => {
    const task = window.setTimeout(() => setDrawerOpen(false), 0);
    return () => window.clearTimeout(task);
  }, [pathname]);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 901px)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setDrawerOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);
  useEffect(() => {
    if (!drawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    sidebarRef.current?.querySelector<HTMLAnchorElement>("a")?.focus();
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawerOpen(false);
        drawerToggleRef.current?.focus();
      }
      if (event.key === "Tab" && sidebarRef.current) {
        const focusable = Array.from(sidebarRef.current.querySelectorAll<HTMLElement>("a, button, summary, [tabindex]:not([tabindex='-1'])"));
        const first = focusable[0];
        const last = focusable.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener("keydown", close);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", close);
    };
  }, [drawerOpen]);

  const style = {
    "--admin-primary": theme.adminPrimaryColor,
    "--admin-accent": theme.adminAccentColor,
    "--admin-sidebar": theme.adminSidebarColor,
    "--admin-bg": theme.adminBackgroundColor,
    "--admin-card": theme.adminCardColor,
  } as CSSProperties;
  const visibleGroups = linkGroups.map(group => ({
    ...group,
    links: group.links.filter(([, , , permission]) => permission === "any" || hasPermission(user.role, permission)),
  })).filter(group => group.links.length > 0);

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error();
      router.replace("/admin/login");
      router.refresh();
    } catch { setLoggingOut(false); }
  }
  function toggleMode() {
    const next = mode === "dark" ? "light" : "dark";
    setMode(next);
    localStorage.setItem("radio-pacis-admin-theme", next);
  }

  return <div className="admin-app" style={style} data-admin-theme={mode} data-drawer-open={drawerOpen}>
    <button ref={drawerToggleRef} className="admin-drawer-toggle" type="button" onClick={() => setDrawerOpen(value => !value)} aria-expanded={drawerOpen} aria-controls="admin-sidebar" aria-label={drawerOpen ? "Close administration menu" : "Open administration menu"}>
      {drawerOpen ? <CloseIcon /> : <MenuIcon />}
    </button>
    <button className="admin-drawer-backdrop" type="button" aria-label="Close administration menu" tabIndex={drawerOpen ? 0 : -1} onClick={() => { setDrawerOpen(false); drawerToggleRef.current?.focus(); }} />
    <aside className="admin-sidebar" id="admin-sidebar" ref={sidebarRef} aria-label="Administration menu">
      <Link className="admin-brand" href="/admin/overview" onClick={() => setDrawerOpen(false)}>
        <Image src="/brand/radio-pacis-favicon.png" alt="Radio Pacis" width={64} height={64} />
        <span><strong>Radio Pacis</strong><small>Control Plane</small></span>
      </Link>
      <nav aria-label="Administration">
        {visibleGroups.map(group => {
          const groupActive = group.links.some(([, href]) => pathname === href || pathname.startsWith(`${href}/`));
          return <details className="admin-nav-group" open={groupActive || group.label === "Dashboard"} key={`${group.label}-${pathname}`}>
            <summary className={groupActive ? "active" : ""}><i aria-hidden="true">{group.icon}</i><span>{group.label}</span><b className="admin-nav-chevron" aria-hidden="true" /></summary>
            <div>{group.links.map(([label, href, icon]) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return <Link className={active ? "active" : ""} href={href} key={href} title={label} aria-current={active ? "page" : undefined} onClick={() => setDrawerOpen(false)}><i aria-hidden="true">{icon}</i><span>{label}</span></Link>;
            })}</div>
          </details>;
        })}
      </nav>
      <div className="admin-sidebar-footer">
        <button className="admin-sidebar-theme" type="button" onClick={toggleMode}>{mode === "dark" ? <SunIcon /> : <MoonIcon />}<span>{mode === "dark" ? "Light appearance" : "Dark appearance"}</span></button>
        <div className="admin-user"><span>{user.name.split(" ").map(part => part[0]).join("").slice(0, 2)}</span><div><strong>{user.name}</strong><small>{roleLabels[user.role]}</small></div></div>
        <button className="admin-sidebar-logout" type="button" onClick={logout} disabled={loggingOut}><LogOutIcon /><b>{loggingOut ? "Leaving…" : "Log out"}</b></button>
      </div>
    </aside>
    <div className="admin-workspace">
      <header className="admin-top"><span className="admin-mobile-title">Radio Pacis Admin</span><div><span className="live-dot" /> System operational</div><a href="/" target="_blank" rel="noopener noreferrer">View live website ↗</a></header>
      {children}
    </div>
  </div>;
}
