import type { Metadata } from "next";
import { NotificationConsole } from "@/components/admin/notification-console";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
export const metadata: Metadata = { title: "Push Notifications" };
export default async function NotificationsPage() { const session = await getSession(); if (!session || !["super_admin", "content_editor_lead"].includes(session.role)) redirect("/admin"); return <NotificationConsole />; }
