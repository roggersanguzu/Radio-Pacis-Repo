import { NextResponse } from "next/server";
import { connectDatabase, isDatabaseConfigured } from "@/lib/mongodb";
import { Inquiry } from "@/models/Inquiry";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const message = String(body.message || "").trim();
    const topic = String(body.topic || "general").trim();
    if (name.length < 2 || !emailPattern.test(email) || message.length < 10 || message.length > 3000 || body.consent !== "yes") {
      return NextResponse.json({ error: "Please complete all required fields with valid information." }, { status: 400 });
    }
    const reference = `RP-${Date.now().toString(36).toUpperCase()}-${topic.slice(0, 3).toUpperCase()}`;
    if (isDatabaseConfigured()) {
      await connectDatabase();
      await Inquiry.create({ reference, name, email, phone: String(body.phone || "").trim(), topic, message });
    }
    return NextResponse.json({ ok: true, reference }, { status: 202 });
  } catch {
    return NextResponse.json({ error: "The request could not be read." }, { status: 400 });
  }
}
