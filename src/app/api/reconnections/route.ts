import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { connectDatabase } from "@/lib/mongodb";
import { ReconnectionRequest, reconnectionStations } from "@/models/ReconnectionRequest";
import { mysqlInsertWorkflow, mysqlTrackingCodeExists } from "@/lib/mysql-workflows";

async function trackingCode() {
  for (let attempt = 0; attempt < 30; attempt++) {
    const code = `RP-LOVE-${randomInt(0, 10000).toString().padStart(4, "0")}`;
    const exists=process.env.CONTENT_STORAGE==="mysql"?await mysqlTrackingCodeExists("reconnection_requests",code):await ReconnectionRequest.exists({ trackingCode: code });
    if (!exists) return code;
  }
  throw new Error("Unable to allocate a tracking code.");
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const text = (key: string) => String(body[key] || "").trim();
    const phonePattern = /^[+0-9 ()-]{7,30}$/;
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const station = text("station");
    const relationshipType = text("relationshipType");
    const consentMode = text("consentMode");
    const paymentProvider = text("paymentProvider");
    if (!text("requesterName") || !phonePattern.test(text("requesterPhone")) || !emailPattern.test(text("email")) || !reconnectionStations.includes(station as typeof reconnectionStations[number]) || !text("recipientName") || !phonePattern.test(text("recipientPhone")) || !["ex_partner", "estranged_friend", "family_member", "apology_request"].includes(relationshipType) || text("storySummary").length < 30 || text("hostMessage").length < 10 || !["full_live", "anonymous_private"].includes(consentMode) || !["mtn_momo", "airtel_money"].includes(paymentProvider) || !phonePattern.test(text("paymentPhone"))) return NextResponse.json({ error: "Complete every required field with valid contact and story details." }, { status: 400 });
    if(process.env.CONTENT_STORAGE!=="mysql")await connectDatabase();
    const item = await (process.env.CONTENT_STORAGE==="mysql"?mysqlInsertWorkflow("reconnection_requests",{ trackingCode: await trackingCode(), requesterName: text("requesterName"), requesterPhone: text("requesterPhone"), email: text("email").toLowerCase(), station, recipientName: text("recipientName"), recipientPhone: text("recipientPhone"), relationshipType, storySummary: text("storySummary"), hostMessage: text("hostMessage"), consentMode, paymentProvider, paymentPhone: text("paymentPhone"), paymentReference: text("paymentReference"), paymentStatus: "pending_verification", status: "pending_producer_review" }):ReconnectionRequest.create({ ...body, trackingCode: await trackingCode(), requesterName: text("requesterName"), requesterPhone: text("requesterPhone"), email: text("email").toLowerCase(), station, recipientName: text("recipientName"), recipientPhone: text("recipientPhone"), relationshipType, storySummary: text("storySummary"), hostMessage: text("hostMessage"), consentMode, paymentProvider, paymentPhone: text("paymentPhone"), paymentReference: text("paymentReference"), paymentStatus: "pending_verification", status: "pending_producer_review" }));
    return NextResponse.json({ trackingCode: item.trackingCode, status: item.status, paymentStatus: item.paymentStatus }, { status: 201 });
  } catch (error) {
    console.error("Reconnection submission failed", error);
    return NextResponse.json({ error: "Your request could not be saved. Please try again." }, { status: 503 });
  }
}
