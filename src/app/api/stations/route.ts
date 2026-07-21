import { NextResponse } from "next/server";
import { getLiveStations } from "@/lib/content";
export async function GET() { return NextResponse.json(await getLiveStations(), { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=300" } }); }
