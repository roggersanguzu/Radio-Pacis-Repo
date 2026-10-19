import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { RadioStation } from "@/models/RadioStation";
import { mysqlListStations } from "@/lib/mysql-interactions";

export async function GET() { const auth = await requireApiSession(); if (auth.response) return auth.response; try { if (process.env.CONTENT_STORAGE === "mysql") return NextResponse.json(await mysqlListStations()); await connectDatabase(); return NextResponse.json(await RadioStation.find().sort({ sortOrder: 1 }).lean()); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to load stations." }, { status: 503 }); } }
