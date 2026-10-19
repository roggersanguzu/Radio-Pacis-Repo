import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { RadioStation } from "@/models/RadioStation";
import { canonicalStationFrequency, officialStationStreams } from "@/data/site";
import { mysqlUpdateStation } from "@/lib/mysql-interactions";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) { const auth = await requireApiSession(); if (auth.response) return auth.response; try { const body = await request.json(); delete body._id; const frequency = canonicalStationFrequency(body.location, body.frequency); if (!frequency) return NextResponse.json({ error: "Use a supported Radio Pacis frequency: 90.9 FM, 94.5 FM, 101.4 FM or 104.8 FM." }, { status: 400 }); body.frequency = frequency; body.stream = officialStationStreams[frequency]; const id=(await params).id; if (process.env.CONTENT_STORAGE === "mysql") { const station=await mysqlUpdateStation(id,body); return station ? NextResponse.json(station) : NextResponse.json({ error: "Station not found." }, { status: 404 }); } await connectDatabase(); const station = await RadioStation.findByIdAndUpdate(id, body, { returnDocument: "after", runValidators: true }); if (!station) return NextResponse.json({ error: "Station not found." }, { status: 404 }); return NextResponse.json(station); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to update station." }, { status: 400 }); } }
