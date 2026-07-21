import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { email } = await request.json();
    const normalized = String(email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    // Production hand-off point: subscribe through the station's approved mailing-list provider.
    return NextResponse.json({ ok: true }, { status: 202 });
  } catch {
    return NextResponse.json({ error: "The request could not be read." }, { status: 400 });
  }
}
