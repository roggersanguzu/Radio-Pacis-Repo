import { compare, hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { User } from "@/models/User";
import { mysqlUpdateUser, mysqlUserById } from "@/lib/mysql-users";

export async function PATCH(request: Request) {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;
  try {
    const { currentPassword, newPassword, confirmation } = await request.json();
    if (!currentPassword || typeof newPassword !== "string" || newPassword.length < 12)
      return NextResponse.json({ error: "Enter your current password and a new password of at least 12 characters." }, { status: 400 });
    if (newPassword !== confirmation)
      return NextResponse.json({ error: "The new password confirmation does not match." }, { status: 400 });
    if (newPassword === currentPassword)
      return NextResponse.json({ error: "Choose a password different from your current password." }, { status: 400 });
    if (auth.session!.id === "configured-super-admin")
      return NextResponse.json({ error: "Recovery access uses SUPER_ADMIN_PASSWORD from the server environment. Connect the database and sign in normally before changing it here." }, { status: 409 });
    if (process.env.CONTENT_STORAGE === "mysql") {
      const user = await mysqlUserById(auth.session!.id);
      if (!user || !(await compare(String(currentPassword), user.passwordHash))) return NextResponse.json({ error: "Your current password is incorrect." }, { status: 401 });
      await mysqlUpdateUser(auth.session!.id, { passwordHash: await hash(newPassword, 12) });
      return NextResponse.json({ ok: true, message: "Your password has been updated." });
    }
    await connectDatabase();
    const user = await User.findById(auth.session!.id).select("+passwordHash");
    if (!user || !(await compare(String(currentPassword), user.passwordHash)))
      return NextResponse.json({ error: "Your current password is incorrect." }, { status: 401 });
    user.passwordHash = await hash(newPassword, 12);
    await user.save();
    return NextResponse.json({ ok: true, message: "Your password has been updated." });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to update your password." }, { status: 400 });
  }
}
