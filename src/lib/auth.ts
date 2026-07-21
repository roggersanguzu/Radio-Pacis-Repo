import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { compare, hash } from "bcryptjs";
import { connectDatabase } from "./mongodb";
import { User } from "@/models/User";

const COOKIE_NAME = "rp_admin_session";
const secret = new TextEncoder().encode(process.env.SESSION_SECRET || "development-only-change-me");

export type SessionUser = { id: string; name: string; email: string; role: "super_admin" | "admin" | "editor" };

export async function createSession(user: SessionUser) {
  const token = await new SignJWT(user).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("8h").sign(secret);
  const store = await cookies();
  store.set(COOKIE_NAME, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 8 });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSession(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as SessionUser;
  } catch { return null; }
}

export async function authenticate(email: string, password: string): Promise<SessionUser | null> {
  await connectDatabase();
  const normalized = email.trim().toLowerCase();
  let user = await User.findOne({ email: normalized }).select("+passwordHash");
  const bootstrapEmail = process.env.SUPER_ADMIN_EMAIL?.toLowerCase();
  const bootstrapPassword = process.env.SUPER_ADMIN_PASSWORD;
  if (!user && normalized === bootstrapEmail && password === bootstrapPassword) {
    user = await User.create({ name: process.env.SUPER_ADMIN_NAME || "Super Administrator", email: normalized, passwordHash: await hash(password, 12), role: "super_admin", status: "active" });
  }
  if (!user || user.status !== "active" || !(await compare(password, user.passwordHash))) return null;
  user.lastLogin = new Date();
  await user.save();
  return { id: String(user._id), name: user.name, email: user.email, role: user.role };
}

export function canManageUsers(session: SessionUser | null) { return session?.role === "super_admin"; }
