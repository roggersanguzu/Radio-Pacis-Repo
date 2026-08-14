import { NextResponse } from "next/server";
import webpush from "web-push";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { PushSubscriptionModel } from "@/models/PushSubscription";
import { NotificationCampaign } from "@/models/NotificationCampaign";

function configureWebPush() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) throw new Error("VAPID keys are not configured.");
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:info@radiopacis.org", publicKey, privateKey);
}

export async function GET() {
  const auth = await requireApiSession(); if (auth.response) return auth.response;
  if (auth.session!.role === "editor") return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  await connectDatabase();
  const [subscribers, campaigns] = await Promise.all([PushSubscriptionModel.countDocuments({ active: true }), NotificationCampaign.find().sort({ createdAt: -1 }).limit(20).lean()]);
  return NextResponse.json({ subscribers, campaigns });
}

export async function POST(request: Request) {
  const auth = await requireApiSession(); if (auth.response) return auth.response;
  if (auth.session!.role === "editor") return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  try {
    const body = await request.json() as { title?: string; body?: string; url?: string; icon?: string; sponsored?: boolean };
    const title = String(body.title || "").trim().slice(0, 90); const message = String(body.body || "").trim().slice(0, 240);
    const url = String(body.url || "/en").trim(); const icon = String(body.icon || "/brand/radio-pacis-app-icon-192.png").trim();
    if (!title || !message || !url.startsWith("/")) return NextResponse.json({ error: "Title, message and an internal deep link are required." }, { status: 400 });
    configureWebPush(); await connectDatabase();
    const subscriptions = await PushSubscriptionModel.find({ active: true }).lean();
    const payload = JSON.stringify({ title, body: message, url, icon, sponsored: Boolean(body.sponsored), tag: `radio-pacis-${body.sponsored ? "sponsored" : "breaking"}-${Date.now()}` });
    let sent = 0; let failed = 0;
    for (let index = 0; index < subscriptions.length; index += 100) {
      await Promise.all(subscriptions.slice(index, index + 100).map(async subscription => {
        try { await webpush.sendNotification({ endpoint: subscription.endpoint, keys: subscription.keys }, payload, { TTL: body.sponsored ? 86400 : 21600, urgency: body.sponsored ? "normal" : "high" }); sent++; }
        catch (error) {
          failed++; const status = (error as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) await PushSubscriptionModel.updateOne({ _id: subscription._id }, { $set: { active: false } });
        }
      }));
    }
    const campaign = await NotificationCampaign.create({ title, body: message, url, icon, sponsored: Boolean(body.sponsored), sentBy: { id: auth.session!.id, name: auth.session!.name }, sent, failed });
    return NextResponse.json({ ok: true, sent, failed, campaignId: campaign._id });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Notification broadcast failed." }, { status: 503 }); }
}
