import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { ClassifiedSubmission } from "@/models/ClassifiedSubmission";

const statuses = ["pending_approval", "edits_requested", "approved_queued", "scheduled", "aired", "rejected"];
export async function GET(request: Request) { const auth = await requireApiSession(); if (auth.response) return auth.response; await connectDatabase(); const status = new URL(request.url).searchParams.get("status"); const filter = status && statuses.includes(status) ? { status } : {}; return NextResponse.json(await ClassifiedSubmission.find(filter).sort({ createdAt: -1 }).limit(250).lean()); }
export async function PATCH(request: Request) {
  const auth = await requireApiSession(); if (auth.response) return auth.response;
  try { const body = await request.json() as { id?: string; status?: string; editorialNotes?: string; scheduledAt?: string; airedAt?: string }; if (!body.id || !body.status || !statuses.includes(body.status)) return NextResponse.json({ error: "Invalid workflow update." }, { status: 400 }); const update: Record<string, unknown> = { status: body.status, editorialNotes: String(body.editorialNotes || "").slice(0, 2000), reviewedBy: { id: auth.session!.id, name: auth.session!.name } }; if (body.scheduledAt) update.scheduledAt = new Date(body.scheduledAt); if (body.status === "aired") update.airedAt = body.airedAt ? new Date(body.airedAt) : new Date(); await connectDatabase(); const item = await ClassifiedSubmission.findByIdAndUpdate(body.id, update, { returnDocument: "after", runValidators: true }); return item ? NextResponse.json(item) : NextResponse.json({ error: "Submission not found." }, { status: 404 }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Update failed." }, { status: 400 }); }
}
