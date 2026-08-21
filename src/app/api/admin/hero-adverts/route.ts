import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { HeroAdvert } from "@/models/HeroAdvert";

export async function GET() {
  const auth = await requireApiSession(); if (auth.response) return auth.response;
  try { await connectDatabase(); return NextResponse.json(await HeroAdvert.find({}).sort({ createdAt: -1 }).limit(250).lean()); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load advert history." }, { status: 503 }); }
}
