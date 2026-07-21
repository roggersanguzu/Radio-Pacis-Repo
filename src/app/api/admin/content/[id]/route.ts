import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { Content } from "@/models/Content";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession(); if (auth.response) return auth.response;
  try { await connectDatabase(); const body = await request.json(); delete body._id; if (body.status === "published" && !body.publishedAt) body.publishedAt = new Date(); const item = await Content.findByIdAndUpdate((await params).id, body, { new: true, runValidators: true }); if (!item) return NextResponse.json({ error: "Content not found." }, { status: 404 }); return NextResponse.json(item); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Update failed." }, { status: 400 }); }
}
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiSession(); if (auth.response) return auth.response;
  try { await connectDatabase(); await Content.findByIdAndDelete((await params).id); return NextResponse.json({ ok: true }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Delete failed." }, { status: 400 }); }
}
