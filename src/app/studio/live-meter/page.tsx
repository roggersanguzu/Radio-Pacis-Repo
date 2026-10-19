import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LiveSentimentMeter } from "@/components/reactions/live-sentiment-meter";
import { AdminShell } from "@/components/admin/admin-shell";
import { getSiteSettings } from "@/lib/content";
import { hasAnyPermission } from "@/lib/rbac";
export const metadata:Metadata={title:"Live Listener Meter | Radio Pacis Studio",robots:{index:false,follow:false}};
export default async function StudioLiveMeter(){
  const [session, settings] = await Promise.all([getSession(), getSiteSettings()]);
  if(!session) redirect("/admin/login");
  if(!hasAnyPermission(session.role, ["stations.manage", "media.manage"])) redirect("/admin?permission=live-meter-required");
  return <AdminShell user={session} theme={settings}><main className="admin-main admin-meter-main"><LiveSentimentMeter/></main></AdminShell>;
}
