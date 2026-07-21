import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { SiteSettings } from "@/models/SiteSettings";
import { defaultSettings } from "@/lib/content";
export async function GET() { const auth = await requireApiSession(); if (auth.response) return auth.response; try { await connectDatabase(); const stored = await SiteSettings.findOne({ key: "primary" }).lean(); return NextResponse.json({ ...defaultSettings, ...(stored || {}) }); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load settings." }, { status: 503 }); } }
export async function PUT(request: Request) { const auth = await requireApiSession(); if (auth.response) return auth.response; try { await connectDatabase(); const body = await request.json(); delete body._id; delete body.key; const settings = await SiteSettings.findOneAndUpdate({ key: "primary" }, { ...body, key: "primary" }, { returnDocument: "after", upsert: true, runValidators: true }); return NextResponse.json({ ...defaultSettings, ...settings.toObject() }); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to save settings." }, { status: 400 }); } }
