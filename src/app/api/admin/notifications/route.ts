import { NextResponse } from "next/server";
import webpush from "web-push";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { PushSubscriptionModel } from "@/models/PushSubscription";
import { NotificationCampaign } from "@/models/NotificationCampaign";
import { mysqlActivePushSubscriptions, mysqlCreateNotificationCampaign, mysqlDeactivatePushId } from "@/lib/mysql-workflows";
import { mysqlQuery } from "@/lib/mysql";
import type { RowDataPacket } from "mysql2/promise";

function configureWebPush() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) throw new Error("VAPID keys are not configured.");
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:info@radiopacis.org", publicKey, privateKey);
}

export async function GET() {
  const auth = await requireApiSession(); if (auth.response) return auth.response;
  if (auth.session!.role === "editor") return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  if (process.env.CONTENT_STORAGE === "mysql") {
    const [counts,campaigns]=await Promise.all([mysqlQuery<RowDataPacket[]>("SELECT COUNT(*) AS total FROM push_subscriptions WHERE active=1"),mysqlQuery<RowDataPacket[]>("SELECT * FROM notification_campaigns ORDER BY created_at DESC LIMIT 20")]);
    return NextResponse.json({subscribers:Number(counts[0]?.total||0),campaigns:campaigns.map(row=>({_id:String(row.legacy_id||row.id),title:row.title,body:row.body,url:row.url,icon:row.icon,sponsored:Boolean(row.sponsored),sentBy:typeof row.sent_by==="string"?JSON.parse(row.sent_by):row.sent_by,sent:row.sent,failed:row.failed,createdAt:row.created_at}))});
  }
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
    const url = String(body.url || "/en").trim(); const icon = String(body.icon || "/brand/radio-pacis-favicon.png").trim();
    if (!title || !message || !url.startsWith("/")) return NextResponse.json({ error: "Title, message and an internal deep link are required." }, { status: 400 });
    configureWebPush();
    const subscriptions = process.env.CONTENT_STORAGE === "mysql" ? await mysqlActivePushSubscriptions() : (await connectDatabase(),await PushSubscriptionModel.find({ active: true }).lean());
    const payload = JSON.stringify({ title, body: message, url, icon, sponsored: Boolean(body.sponsored), tag: `radio-pacis-${body.sponsored ? "sponsored" : "breaking"}-${Date.now()}` });
    let sent = 0; let failed = 0;
    for (let index = 0; index < subscriptions.length; index += 100) {
      await Promise.all(subscriptions.slice(index, index + 100).map(async subscription => {
        const keys = "keys" in subscription ? subscription.keys : {p256dh:subscription.p256dh,auth:subscription.auth};
        try { await webpush.sendNotification({ endpoint: subscription.endpoint, keys }, payload, { TTL: body.sponsored ? 86400 : 21600, urgency: body.sponsored ? "normal" : "high" }); sent++; }
        catch (error) {
          failed++; const status = (error as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) { if (process.env.CONTENT_STORAGE === "mysql") await mysqlDeactivatePushId(String(subscription.id)); else await PushSubscriptionModel.updateOne({ _id: subscription._id }, { $set: { active: false } }); }
        }
      }));
    }
    const sentBy={ id: auth.session!.id, name: auth.session!.name };
    const campaignId = process.env.CONTENT_STORAGE === "mysql" ? await mysqlCreateNotificationCampaign({title,body:message,url,icon,sponsored:Boolean(body.sponsored),sentBy,sent,failed}) : (await NotificationCampaign.create({ title, body: message, url, icon, sponsored: Boolean(body.sponsored), sentBy, sent, failed }))._id;
    return NextResponse.json({ ok: true, sent, failed, campaignId });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Notification broadcast failed." }, { status: 503 }); }
}
