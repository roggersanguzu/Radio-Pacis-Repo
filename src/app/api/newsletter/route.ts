import { NextResponse } from "next/server";
import { connectDatabase, isDatabaseConfigured } from "@/lib/mongodb";
import { Subscriber } from "@/models/Subscriber";
import { mysqlUpsertSubscriber } from "@/lib/mysql-interactions";

export async function POST(request: Request) {
  try {
    const { email } = await request.json();
    const normalized = String(email || "")
      .trim()
      .toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized))
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 },
      );
    if (process.env.CONTENT_STORAGE === "mysql") await mysqlUpsertSubscriber(normalized);
    else if (isDatabaseConfigured()) {
      await connectDatabase();
      await Subscriber.findOneAndUpdate(
        { email: normalized },
        { email: normalized, status: "active" },
        { upsert: true, returnDocument: "after" },
      );
    }
    return NextResponse.json({ ok: true }, { status: 202 });
  } catch {
    return NextResponse.json(
      { error: "The request could not be read." },
      { status: 400 },
    );
  }
}
