import { redirect } from "next/navigation";
import { AccountSecurity } from "@/components/admin/account-security";
import { getSession } from "@/lib/auth";

export default async function AccountPage() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return <main className="admin-main"><AccountSecurity name={session.name} email={session.email} /></main>;
}
