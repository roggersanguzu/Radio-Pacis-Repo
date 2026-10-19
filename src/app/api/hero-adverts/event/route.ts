import { NextResponse } from "next/server";
import { connectDatabase } from "@/lib/mongodb";
import { HeroAdvert } from "@/models/HeroAdvert";
import { mysqlIncrementHeroAdvert } from "@/lib/mysql-workflows";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const slideId = String(body.slideId || "").replace(/[^a-z0-9_-]/gi, "").slice(0, 80);
    const field = body.event === "click" ? "clicks" : body.event === "impression" ? "impressions" : "";
    if (!slideId || !field) return NextResponse.json({ error: "Invalid advert event." }, { status: 400 });
    if (process.env.CONTENT_STORAGE === "mysql") await mysqlIncrementHeroAdvert(slideId, field);
    else { await connectDatabase(); await HeroAdvert.updateOne({ slideId }, { $inc: { [field]: 1 } }); }
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ ok: false }, { status: 202 }); }
}
