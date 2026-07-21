import { NextResponse } from "next/server";
import { getSession } from "./auth";

export async function requireApiSession(superAdminOnly = false) {
  const session = await getSession();
  if (!session) return { session: null, response: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  if (superAdminOnly && session.role !== "super_admin") return { session: null, response: NextResponse.json({ error: "Super administrator access required." }, { status: 403 }) };
  return { session, response: null };
}
