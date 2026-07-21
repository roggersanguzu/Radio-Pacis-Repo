import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { Inquiry } from "@/models/Inquiry";

export async function GET() { const auth = await requireApiSession(); if (auth.response) return auth.response; try { await connectDatabase(); return NextResponse.json(await Inquiry.find().sort({ createdAt: -1 }).lean()); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load enquiries." }, { status: 503 }); } }
