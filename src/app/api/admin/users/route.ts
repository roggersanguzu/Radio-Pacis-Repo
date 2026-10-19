import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { adminRoles, normalizeAdminRole } from "@/lib/rbac";
import { User } from "@/models/User";
import { recordAudit } from "@/lib/audit";
import { mysqlCreateUser, mysqlListUsers } from "@/lib/mysql-users";

export async function GET() {
  const auth = await requireApiSession("users.manage");
  if (auth.response) return auth.response;
  try {
    const users = process.env.CONTENT_STORAGE === "mysql" ? await mysqlListUsers() : (await connectDatabase(), await User.find().sort({ createdAt: -1 }).lean());
    const primary = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
    return NextResponse.json(users.map(user => ({
      ...user,
      role: normalizeAdminRole(user.role),
      protectedAccount: user.email === primary,
    })));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load users." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const auth = await requireApiSession("users.manage");
  if (auth.response) return auth.response;
  try {
    const { name, email, password, role } = await request.json();
    if (!name || !email || !password || password.length < 10 || !adminRoles.includes(role)) return NextResponse.json({ error: "Name, email, a 10+ character password, and a valid role are required." }, { status: 400 });
    const user = process.env.CONTENT_STORAGE === "mysql"
      ? await mysqlCreateUser({ name, email, passwordHash: await hash(password, 12), role })
      : (await connectDatabase(), await User.create({ name, email, passwordHash: await hash(password, 12), role }));
    if (!user) throw new Error("User could not be created.");
    await recordAudit(auth.session!, "user_created", "user", `Created administrator account for ${user.email}.`, String(user._id), { role: user.role });
    return NextResponse.json({ id: user._id, name: user.name, email: user.email, role: user.role, status: user.status }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to create user." }, { status: 400 });
  }
}
