import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { connectDatabase } from "@/lib/mongodb";
import { normalizeReactionStation } from "@/lib/reaction-station";
import { ListenerReaction, reactionKinds } from "@/models/ListenerReaction";
import { mysqlRecordReaction } from "@/lib/mysql-interactions";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { station?: string; reaction?: string };
    const station = normalizeReactionStation(body.station);
    const reaction = String(body.reaction || "");
    if (!station || !reactionKinds.includes(reaction as (typeof reactionKinds)[number])) return NextResponse.json({ error: "Choose a valid station and reaction." }, { status: 400 });
    const sessionId=randomUUID();
    if(process.env.CONTENT_STORAGE==="mysql")await mysqlRecordReaction(station,reaction,sessionId,"http");
    else {await connectDatabase();await ListenerReaction.create({ station, reaction, sessionId, deviceTokenHash: randomUUID().replaceAll("-", ""), source: "http" });}
    return NextResponse.json({ ok: true, station }, { status: 201 });
  } catch (error) {
    console.error("Reaction vote failed", error);
    return NextResponse.json({ error: "Reaction could not be recorded." }, { status: 503 });
  }
}
