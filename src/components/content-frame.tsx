"use client";
import { usePathname } from "next/navigation";
export function ContentFrame({ children }: { children: React.ReactNode }) { const pathname = usePathname(); return pathname.startsWith("/admin") ? <div id="main-content">{children}</div> : <main id="main-content">{children}</main>; }
