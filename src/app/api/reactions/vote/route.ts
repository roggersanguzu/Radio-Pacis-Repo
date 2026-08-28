import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { connectDatabase } from "@/lib/mongodb";
import { ListenerReaction, reactionKinds } from "@/models/ListenerReaction";
import { normalizeReactionStation } from "@/lib/reaction-station";

const cooldownMs = 60_000;

export async function POST(request: Request) {
  try {
    const body = await request.json() as { station?: string; showId?: string; reaction?: string; deviceToken?: string };
    const station = normalizeReactionStation(body.station);
    const showId = String(body.showId || "").slice(0, 80);
    const token = String(body.deviceToken || "");
    if (!station || !showId || token.length < 16 || token.length > 200 || !reactionKinds.includes(String(body.reaction) as typeof reactionKinds[number])) return NextResponse.json({ error: "Invalid reaction vote." }, { status: 400 });
    const deviceTokenHash = createHash("sha256").update(token).digest("hex");
    await connectDatabase();
    const now = Date.now();
    const latest = await ListenerReaction.findOne({ station, deviceTokenHash, createdAt: { $gt: new Date(now - cooldownMs) } }).select({ createdAt: 1 }).sort({ createdAt: -1 }).lean();
    if (latest) {
      const retryAfterSeconds = Math.max(1, Math.ceil((cooldownMs - (now - new Date(latest.createdAt).getTime())) / 1000));
      return NextResponse.json({ error: "Please wait one minute before reacting again.", retryAfterSeconds }, { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } });
    }
    const sessionId = `${showId.slice(0, 60)}:${Math.floor(now / cooldownMs)}`;
    try {
      await ListenerReaction.create({ station, reaction: body.reaction, sessionId, deviceTokenHash, source: "http" });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return NextResponse.json({ error: "Please wait one minute before reacting again.", retryAfterSeconds: 60 }, { status: 429, headers: { "Retry-After": "60" } });
      throw error;
    }
    return NextResponse.json({ ok: true, cooldownSeconds: 60 }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Reaction failed." }, { status: 503 });
  }
}
