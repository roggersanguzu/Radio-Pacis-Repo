import { NextResponse } from "next/server";
import { connectDatabase, isDatabaseConfigured } from "@/lib/mongodb";
import { Inquiry } from "@/models/Inquiry";
import { mysqlCreateInquiry } from "@/lib/mysql-interactions";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const allowedTopics = new Set(["general", "news", "voice_submission", "programme", "event", "advertising", "partnership", "careers"]);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const message = String(body.message || "").trim();
    const topic = String(body.topic || "general").trim();
    const details = Object.fromEntries(
      ["songTitle", "artist", "station", "programme", "organisation", "contactTime", "mediaLink"]
        .map((key) => [key, String(body[key] || "").trim()])
        .filter(([, value]) => value),
    );
    const songIsComplete = topic !== "song_request" || (
      details.songTitle?.length >= 2 &&
      details.artist?.length >= 2 &&
      Boolean(details.station)
    );
    if (name.length < 2 || !emailPattern.test(email) || !allowedTopics.has(topic) || !songIsComplete || message.length < 10 || message.length > 3000 || body.consent !== "yes") {
      return NextResponse.json({ error: "Please complete all required fields with valid information." }, { status: 400 });
    }
    if (process.env.CONTENT_STORAGE !== "mysql" && !isDatabaseConfigured()) {
      return NextResponse.json({ error: "The listener inbox is temporarily unavailable. Please call or email Radio Pacis instead." }, { status: 503 });
    }
    const reference = `RP-${Date.now().toString(36).toUpperCase()}-${topic.slice(0, 3).toUpperCase()}`;
    if (process.env.CONTENT_STORAGE === "mysql") await mysqlCreateInquiry({ reference, name, email, phone: String(body.phone || "").trim(), topic, message, details });
    else { await connectDatabase(); await Inquiry.create({ reference, name, email, phone: String(body.phone || "").trim(), topic, message, details }); }
    return NextResponse.json({ ok: true, reference }, { status: 202 });
  } catch {
    return NextResponse.json({ error: "The request could not be read." }, { status: 400 });
  }
}
