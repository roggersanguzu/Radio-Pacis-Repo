import { NextResponse } from "next/server";
import { connectDatabase } from "@/lib/mongodb";
import { ClassifiedSubmission } from "@/models/ClassifiedSubmission";
import { Announcement } from "@/models/Announcement";
import { ReconnectionRequest } from "@/models/ReconnectionRequest";
import { mysqlFindWorkflowByCode } from "@/lib/mysql-workflows";

const validReference = /^(?:ARC-\d{4}-\d{5}|RP-(?:AD|ANNC|LOVE)-\d{4})$/;

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code")?.trim().toUpperCase() || "";
  if (!validReference.test(code)) return NextResponse.json({ error: "Enter a valid reference such as ARC-2026-00184 or RP-AD-8942." }, { status: 400 });
  // ARC identifiers are accepted by the shared enterprise tracker. They are not
  // advert records, so they remain unrecognised until a case-management source is connected.
  if (code.startsWith("ARC-")) return NextResponse.json({ error: "This reference number was not recognised." }, { status: 404 });
  if (process.env.CONTENT_STORAGE === "mysql") {
    const table = code.startsWith("RP-LOVE-") ? "reconnection_requests" : code.startsWith("RP-ANNC-") ? "announcements" : "classified_submissions";
    const item = await mysqlFindWorkflowByCode(table, code);
    return item ? NextResponse.json(item) : NextResponse.json({ error: "This reference number was not recognised." }, { status: 404 });
  }
  await connectDatabase();
  const item = code.startsWith("RP-LOVE-")
    ? await ReconnectionRequest.findOne({ trackingCode: code }).select("trackingCode status station scheduledAt airedAt producerNotes createdAt").lean()
    : code.startsWith("RP-ANNC-")
    ? await Announcement.findOne({ trackingCode: code }).select("trackingCode status stations preferredDate preferredSlot scheduledAt airedAt editorialNotes createdAt").lean()
    : await ClassifiedSubmission.findOne({ trackingCode: code }).select("trackingCode status stations requestedDates scheduledAt airedAt editorialNotes createdAt").lean();
  return item ? NextResponse.json(item) : NextResponse.json({ error: "This reference number was not recognised." }, { status: 404 });
}
