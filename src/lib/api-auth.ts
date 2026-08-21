import { NextResponse } from "next/server";
import { getSession } from "./auth";
import { hasAnyPermission, type Permission } from "./rbac";

export async function requireApiSession(
  required: boolean | Permission | readonly Permission[] = false,
) {
  const session = await getSession();
  if (!session)
    return {
      session: null,
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      ),
    };
  const permissions =
    typeof required === "string"
      ? [required]
      : Array.isArray(required)
        ? required
        : [];
  if (required === true && session.role !== "super_admin")
    return {
      session: null,
      response: NextResponse.json(
        { error: "Super administrator access required." },
        { status: 403 },
      ),
    };
  if (permissions.length && !hasAnyPermission(session.role, permissions))
    return {
      session: null,
      response: NextResponse.json(
        { error: "Your assigned role does not permit this operation." },
        { status: 403 },
      ),
    };
  return { session, response: null };
}
