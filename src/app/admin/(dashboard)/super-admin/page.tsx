import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AuditLogViewer } from "@/components/admin/audit-log-viewer";

export const metadata = { title: "Super Admin Centre" };

const controls = [
  ["Team and permissions", "/admin/users", "Manage administrators, editors, account state, and access roles."],
  ["Platform settings", "/admin/settings", "Control station identity, contact channels, and visual configuration."],
  ["Unified CMS", "/admin/cms", "Manage newsroom, programmes, announcements, and moderation queues."],
  ["Revenue overview", "/admin/monetization-overview", "Review every direct monetization and licensing workflow."],
];

export default async function SuperAdminPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (session.role !== "super_admin") redirect("/admin?permission=super-admin-required");

  return <main className="admin-main">
    <header className="admin-page-heading"><div><span>Restricted control plane</span><h1>Super Admin Centre</h1><p>Security, access, platform configuration, and operational governance.</p></div></header>
    <section className="super-admin-grid">{controls.map(([title, href, description]) => <Link href={href} key={href}><strong>{title}</strong><p>{description}</p><span>Open control →</span></Link>)}</section>
    <div id="audit-trail"><AuditLogViewer /></div>
  </main>;
}
