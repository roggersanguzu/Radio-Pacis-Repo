import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { Inquiry } from "@/models/Inquiry";
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) { const auth = await requireApiSession(); if (auth.response) return auth.response; try { await connectDatabase(); const { status, notes } = await request.json(); const item = await Inquiry.findByIdAndUpdate((await params).id, { status, notes, assignedTo: auth.session!.id }, { returnDocument: "after", runValidators: true }); return NextResponse.json(item); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to update enquiry." }, { status: 400 }); } }
