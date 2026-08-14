import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { getSession } from "@/lib/auth";
export const metadata: Metadata = {
  title: "Admin Sign In",
  robots: { index: false, follow: false },
};
export default async function LoginPage() {
  if (await getSession()) redirect("/admin/overview");
  return (
    <main className="admin-login">
      <div className="admin-login-orbit" />
      <AdminLoginForm />
    </main>
  );
}
