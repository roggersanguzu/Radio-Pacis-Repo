import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DataRequestManager } from "@/components/admin/data-request-manager";
import { getSession } from "@/lib/auth";
export const metadata:Metadata={title:"Data Licensing Requests"};
export default async function DataRequestsAdminPage(){const session=await getSession();if(!session||!["super_admin","commercial_ad_manager"].includes(session.role))redirect("/admin");return <DataRequestManager/>}
