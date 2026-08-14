import { NextResponse } from "next/server";
import { authenticate, AuthenticationError, createSession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { email, password, remember } = await request.json();
    if (!email || !password) return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    const user = await authenticate(String(email), String(password));
    await createSession(user, remember === true);
    return NextResponse.json({ ok: true, user });
  } catch (error) {
    if (error instanceof AuthenticationError) {
      const failures = {
        invalid_credentials: { status: 401, message: "The email address or password is incorrect." },
        account_suspended: { status: 403, message: "This account is suspended. Contact a Super Administrator." },
        role_unassigned: { status: 403, message: "This account has no valid administration role assigned." },
      } as const;
      const failure = failures[error.code];
      return NextResponse.json({ error: failure.message, code: error.code }, { status: failure.status });
    }
    console.error(
      "Admin login service error",
      error instanceof Error ? error.message : error,
    );
    return NextResponse.json(
      { error: "The admin service is temporarily unavailable. Please try again shortly." },
      { status: 503 },
    );
  }
}
