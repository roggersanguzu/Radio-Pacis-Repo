import { cookies } from "next/headers";
import { createHash, timingSafeEqual } from "node:crypto";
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

function safeCredentialMatch(value: string, expected?: string) {
  if (!expected) return false;
  const suppliedHash = createHash("sha256").update(value).digest();
  const expectedHash = createHash("sha256").update(expected).digest();
  return timingSafeEqual(suppliedHash, expectedHash);
}

function configuredSuperAdmin(email: string, password: string): SessionUser | null {
  const bootstrapEmail = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const bootstrapPassword = process.env.SUPER_ADMIN_PASSWORD;
  if (
    !bootstrapEmail ||
    email !== bootstrapEmail ||
    !safeCredentialMatch(password, bootstrapPassword)
  )
    return null;
  return {
    id: "configured-super-admin",
    name: process.env.SUPER_ADMIN_NAME || "Super Administrator",
    email: bootstrapEmail,
    role: "super_admin",
  };
}

export async function authenticate(email: string, password: string): Promise<SessionUser | null> {
  const normalized = email.trim().toLowerCase();
  const emergencyAdmin = configuredSuperAdmin(normalized, password);
  try {
    await connectDatabase();
  } catch (error) {
    if (emergencyAdmin) {
      console.warn(
        "MongoDB unavailable; using configured super-admin recovery access.",
      );
      return emergencyAdmin;
    }
    throw error;
  }
  let user = await User.findOne({ email: normalized }).select("+passwordHash");
  const bootstrapEmail = process.env.SUPER_ADMIN_EMAIL?.toLowerCase();
  if (!user && emergencyAdmin && normalized === bootstrapEmail) {
    user = await User.create({ name: process.env.SUPER_ADMIN_NAME || "Super Administrator", email: normalized, passwordHash: await hash(password, 12), role: "super_admin", status: "active" });
  }
  if (!user || user.status !== "active" || !(await compare(password, user.passwordHash))) return null;
  user.lastLogin = new Date();
  await user.save();
  return { id: String(user._id), name: user.name, email: user.email, role: user.role };
}

export function canManageUsers(session: SessionUser | null) { return session?.role === "super_admin"; }
