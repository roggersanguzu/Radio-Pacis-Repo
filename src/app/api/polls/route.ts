import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { connectDatabase } from "@/lib/mongodb";
import { ListenerPoll } from "@/models/ListenerPoll";
import { mysqlCurrentPoll, mysqlVotePoll } from "@/lib/mysql-interactions";
function today() { return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kampala" }).format(new Date()); }
async function currentPoll() {
  if (process.env.CONTENT_STORAGE === "mysql") return mysqlCurrentPoll();
  await connectDatabase();
  return ListenerPoll.findOneAndUpdate({ activeDate: today() }, { $setOnInsert: { question: "Which community issue should today’s broadcast discuss?", options: [{ label: "Youth employment", votes: 0 }, { label: "Public health", votes: 0 }, { label: "Education", votes: 0 }, { label: "Roads and transport", votes: 0 }], active: true } }, { upsert: true, returnDocument: "after" }).select("-voterHashes").lean();
}
export async function GET() { try { return NextResponse.json(await currentPoll()); } catch { return NextResponse.json({ error: "Poll unavailable" }, { status: 503 }); } }
export async function POST(request: Request) {
  try {
    const { option } = await request.json() as { option?: number };
    if (!Number.isInteger(option) || Number(option) < 0 || Number(option) > 9) return NextResponse.json({ error: "Invalid poll option" }, { status: 400 });
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] || "local";
    const voter = createHash("sha256").update(`${process.env.SESSION_SECRET}:${ip}:${today()}`).digest("hex");
    if (process.env.CONTENT_STORAGE === "mysql") {
      const updated = await mysqlVotePoll(Number(option), voter);
      return updated ? NextResponse.json(updated) : NextResponse.json({ error: "You have already voted today." }, { status: 409 });
    }
    await connectDatabase();
    const updated = await ListenerPoll.findOneAndUpdate({ activeDate: today(), voterHashes: { $ne: voter } }, { $inc: { [`options.${option}.votes`]: 1 }, $push: { voterHashes: voter } }, { returnDocument: "after" }).select("-voterHashes").lean();
    return updated ? NextResponse.json(updated) : NextResponse.json({ error: "You have already voted today." }, { status: 409 });
  } catch { return NextResponse.json({ error: "Vote could not be recorded" }, { status: 503 }); }
}
