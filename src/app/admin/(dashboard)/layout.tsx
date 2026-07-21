import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { getSession } from "@/lib/auth";
import { getSiteSettings } from "@/lib/content";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s | Radio Pacis Admin" },
  robots: { index: false, follow: false, nocache: true },
};
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, settings] = await Promise.all([getSession(), getSiteSettings()]);
  if (!user) redirect("/admin/login");
  return <AdminShell user={user} theme={settings}>{children}</AdminShell>;
}
