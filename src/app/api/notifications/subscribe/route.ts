import { NextResponse } from "next/server";
import { connectDatabase } from "@/lib/mongodb";
import { isLocale } from "@/i18n/config";
import { PushSubscriptionModel } from "@/models/PushSubscription";
import { mysqlDeactivatePush, mysqlUpsertPush } from "@/lib/mysql-interactions";

export async function GET() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY;
  return publicKey ? NextResponse.json({ publicKey }) : NextResponse.json({ error: "Push notifications are not configured." }, { status: 503 });
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { endpoint?: string; keys?: { p256dh?: string; auth?: string }; locale?: string };
    if (!body.endpoint?.startsWith("https://") || !body.keys?.p256dh || !body.keys.auth) return NextResponse.json({ error: "Invalid push subscription." }, { status: 400 });
    if (process.env.CONTENT_STORAGE === "mysql") await mysqlUpsertPush({ endpoint: body.endpoint, p256dh: body.keys.p256dh, auth: body.keys.auth, locale: body.locale && isLocale(body.locale) ? body.locale : "en", userAgent: request.headers.get("user-agent")?.slice(0, 500) || "" });
    else { await connectDatabase(); await PushSubscriptionModel.findOneAndUpdate({ endpoint: body.endpoint }, { $set: { keys: body.keys, locale: body.locale && isLocale(body.locale) ? body.locale : "en", userAgent: request.headers.get("user-agent")?.slice(0, 500) || "", active: true, lastSeenAt: new Date() } }, { upsert: true, runValidators: true }); }
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to save subscription." }, { status: 503 }); }
}

export async function DELETE(request: Request) {
  const endpoint = String((await request.json() as { endpoint?: string }).endpoint || "");
  if (endpoint) { if (process.env.CONTENT_STORAGE === "mysql") await mysqlDeactivatePush(endpoint); else { await connectDatabase(); await PushSubscriptionModel.updateOne({ endpoint }, { $set: { active: false } }); } }
  return NextResponse.json({ ok: true });
}
