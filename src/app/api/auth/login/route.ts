import { NextResponse } from "next/server";
import { authenticate, createSession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();
    if (!email || !password) return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
    const user = await authenticate(String(email), String(password));
    if (!user) return NextResponse.json({ error: "Invalid credentials or suspended account." }, { status: 401 });
    await createSession(user);
    return NextResponse.json({ ok: true, user });
  } catch (error) {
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
