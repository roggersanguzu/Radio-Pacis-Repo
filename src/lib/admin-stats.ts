import { connectDatabase } from "./mongodb";
import { Content } from "@/models/Content";
import { Inquiry } from "@/models/Inquiry";
import { MediaAsset } from "@/models/MediaAsset";
import { RadioStation } from "@/models/RadioStation";
import { User } from "@/models/User";
import { Subscriber } from "@/models/Subscriber";
import { ScheduleEntry } from "@/models/ScheduleEntry";

export async function getAdminStats() {
  await connectDatabase();
  const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - 6);
  const [published, drafts, newInquiries, totalInquiries, media, stations, users, subscribers, scheduleEntries, types, activity, recentContent, liveStations] = await Promise.all([
    Content.countDocuments({ status: "published" }), Content.countDocuments({ status: "draft" }), Inquiry.countDocuments({ status: "new" }), Inquiry.countDocuments(), MediaAsset.countDocuments(), RadioStation.countDocuments({ active: true }), User.countDocuments({ status: "active" }), Subscriber.countDocuments(), ScheduleEntry.countDocuments({ active: true }),
    Content.aggregate([{ $match: { status: "published" } }, { $group: { _id: "$type", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Content.aggregate([{ $match: { createdAt: { $gte: start } } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Africa/Kampala" } }, count: { $sum: 1 } } }]),
    Content.find({}).sort({ createdAt: -1 }).limit(5).select({ title: 1, type: 1, status: 1, createdAt: 1 }).lean(),
    RadioStation.find({ active: true }).sort({ sortOrder: 1 }).lean(),
  ]);
  const activityMap = new Map(activity.map(item => [item._id, item.count]));
  const dailyActivity = Array.from({ length: 7 }, (_, index) => { const date = new Date(start); date.setDate(start.getDate() + index); const key = date.toLocaleDateString("en-CA", { timeZone: "Africa/Kampala" }); return { date: key, label: date.toLocaleDateString("en-UG", { weekday: "short", timeZone: "Africa/Kampala" }), count: activityMap.get(key) || 0 }; });
  const nowParts = new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Kampala", weekday: "long", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
  const part = (type: string) => nowParts.find(value => value.type === type)?.value || "0";
  const day = part("weekday"); const nowMinutes = (Number(part("hour")) % 24) * 60 + Number(part("minute"));
  const todaysSchedule = await ScheduleEntry.find({ day, active: true }).lean();
  const onAir = liveStations.map(station => { const show = todaysSchedule.find(entry => entry.frequency === station.frequency && (entry.endMinutes === 0 || entry.endMinutes <= entry.startMinutes ? nowMinutes >= entry.startMinutes || nowMinutes < entry.endMinutes : nowMinutes >= entry.startMinutes && nowMinutes < entry.endMinutes)); return { frequency: station.frequency, location: station.location, title: show?.title || "Live programming", start: show?.start || "Now", accent: station.accent }; });
  return JSON.parse(JSON.stringify({ published, drafts, newInquiries, totalInquiries, media, stations, users, subscribers, scheduleEntries, types, dailyActivity, recentContent, onAir }));
}
