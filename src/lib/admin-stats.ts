import { connectDatabase } from "./mongodb";
import { Content } from "@/models/Content";
import { Inquiry } from "@/models/Inquiry";
import { MediaAsset } from "@/models/MediaAsset";
import { RadioStation } from "@/models/RadioStation";
import { User } from "@/models/User";
import { Subscriber } from "@/models/Subscriber";
import { ScheduleEntry } from "@/models/ScheduleEntry";
import { HeroAdvert } from "@/models/HeroAdvert";
import { stations as fallbackStations } from "@/data/site";
import latestNews from "../../latest-news.json";
import { mysqlQuery } from "@/lib/mysql";
import { mysqlListStations, mysqlWeeklySchedule } from "@/lib/mysql-interactions";
import type { RowDataPacket } from "mysql2/promise";

async function getMysqlAdminStats() {
  const [counts, types, activity, recentContent, liveStations, advertMetrics, schedule] = await Promise.all([
    mysqlQuery<RowDataPacket[]>("SELECT (SELECT COUNT(*) FROM contents WHERE status='published') AS published, (SELECT COUNT(*) FROM contents WHERE status='draft') AS drafts, (SELECT COUNT(*) FROM inquiries WHERE status='new') AS new_inquiries, (SELECT COUNT(*) FROM inquiries) AS total_inquiries, (SELECT COUNT(*) FROM media_assets) AS media, (SELECT COUNT(*) FROM radio_stations WHERE active=1) AS stations, (SELECT COUNT(*) FROM users WHERE status='active') AS users, (SELECT COUNT(*) FROM subscribers) AS subscribers, (SELECT COUNT(*) FROM schedule_entries WHERE active=1) AS schedule_entries"),
    mysqlQuery<RowDataPacket[]>("SELECT type AS _id, COUNT(*) AS count FROM contents WHERE status='published' GROUP BY type ORDER BY count DESC"),
    mysqlQuery<RowDataPacket[]>("SELECT DATE(DATE_ADD(created_at, INTERVAL 3 HOUR)) AS day, COUNT(*) AS count FROM contents WHERE created_at >= DATE_SUB(UTC_TIMESTAMP(3), INTERVAL 7 DAY) GROUP BY day"),
    mysqlQuery<RowDataPacket[]>("SELECT legacy_id AS _id, title, type, status, created_at AS createdAt FROM contents ORDER BY created_at DESC LIMIT 5"),
    mysqlListStations(true),
    mysqlQuery<RowDataPacket[]>("SELECT COUNT(*) AS uploaded, COALESCE(SUM(status='active'),0) AS active, COALESCE(SUM(impressions),0) AS impressions, COALESCE(SUM(clicks),0) AS clicks FROM hero_adverts"),
    mysqlWeeklySchedule(true),
  ]);
  const row = counts[0] || {};
  const activityMap = new Map(activity.map(item => [String(item.day).slice(0,10), Number(item.count)]));
  const dailyActivity = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.now() - (6-index)*86400000);
    const key = new Intl.DateTimeFormat("en-CA", { timeZone:"Africa/Kampala" }).format(date);
    return { date:key, label:date.toLocaleDateString("en-UG", { weekday:"short", timeZone:"Africa/Kampala" }), count:activityMap.get(key)||0 };
  });
  const nowParts = new Intl.DateTimeFormat("en-US", { timeZone:"Africa/Kampala",weekday:"long",hour:"2-digit",minute:"2-digit",hour12:false }).formatToParts(new Date());
  const part=(type:string)=>nowParts.find(value=>value.type===type)?.value||"0";
  const day=part("weekday"), nowMinutes=(Number(part("hour"))%24)*60+Number(part("minute"));
  const onAir=liveStations.map(station=>{const show=schedule.find(entry=>entry.day===day&&entry.frequency===station.frequency&&(entry.endMinutes===0||entry.endMinutes<=entry.startMinutes?nowMinutes>=entry.startMinutes||nowMinutes<entry.endMinutes:nowMinutes>=entry.startMinutes&&nowMinutes<entry.endMinutes));return{frequency:station.frequency,location:station.location,title:show?.title||"Live programming",start:show?.start||"Now",accent:station.accent};});
  return {published:Number(row.published||0),drafts:Number(row.drafts||0),newInquiries:Number(row.new_inquiries||0),totalInquiries:Number(row.total_inquiries||0),media:Number(row.media||0),stations:Number(row.stations||0),users:Number(row.users||0),subscribers:Number(row.subscribers||0),scheduleEntries:Number(row.schedule_entries||0),types,dailyActivity,recentContent,onAir,heroAdverts:advertMetrics[0]||{uploaded:0,active:0,impressions:0,clicks:0}};
}

async function getDatabaseAdminStats() {
  await connectDatabase();
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 6);
  const [
    published,
    drafts,
    newInquiries,
    totalInquiries,
    media,
    stations,
    users,
    subscribers,
    scheduleEntries,
    types,
    activity,
    recentContent,
    liveStations,
    advertMetrics,
  ] = await Promise.all([
    Content.countDocuments({ status: "published" }),
    Content.countDocuments({ status: "draft" }),
    Inquiry.countDocuments({ status: "new" }),
    Inquiry.countDocuments(),
    MediaAsset.countDocuments(),
    RadioStation.countDocuments({ active: true }),
    User.countDocuments({ status: "active" }),
    Subscriber.countDocuments(),
    ScheduleEntry.countDocuments({ active: true }),
    Content.aggregate([
      { $match: { status: "published" } },
      { $group: { _id: "$type", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Content.aggregate([
      { $match: { createdAt: { $gte: start } } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
              timezone: "Africa/Kampala",
            },
          },
          count: { $sum: 1 },
        },
      },
    ]),
    Content.find({})
      .sort({ createdAt: -1 })
      .limit(5)
      .select({ title: 1, type: 1, status: 1, createdAt: 1 })
      .lean(),
    RadioStation.find({ active: true }).sort({ sortOrder: 1 }).lean(),
    HeroAdvert.aggregate([{ $group: { _id: null, uploaded: { $sum: 1 }, active: { $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] } }, impressions: { $sum: "$impressions" }, clicks: { $sum: "$clicks" } } }]),
  ]);
  const activityMap = new Map(activity.map((item) => [item._id, item.count]));
  const dailyActivity = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const key = date.toLocaleDateString("en-CA", {
      timeZone: "Africa/Kampala",
    });
    return {
      date: key,
      label: date.toLocaleDateString("en-UG", {
        weekday: "short",
        timeZone: "Africa/Kampala",
      }),
      count: activityMap.get(key) || 0,
    };
  });
  const nowParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Kampala",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const part = (type: string) =>
    nowParts.find((value) => value.type === type)?.value || "0";
  const day = part("weekday");
  const nowMinutes = (Number(part("hour")) % 24) * 60 + Number(part("minute"));
  const todaysSchedule = await ScheduleEntry.find({ day, active: true }).lean();
  const onAir = liveStations.map((station) => {
    const show = todaysSchedule.find(
      (entry) =>
        entry.frequency === station.frequency &&
        (entry.endMinutes === 0 || entry.endMinutes <= entry.startMinutes
          ? nowMinutes >= entry.startMinutes || nowMinutes < entry.endMinutes
          : nowMinutes >= entry.startMinutes && nowMinutes < entry.endMinutes),
    );
    return {
      frequency: station.frequency,
      location: station.location,
      title: show?.title || "Live programming",
      start: show?.start || "Now",
      accent: station.accent,
    };
  });
  return JSON.parse(
    JSON.stringify({
      published,
      drafts,
      newInquiries,
      totalInquiries,
      media,
      stations,
      users,
      subscribers,
      scheduleEntries,
      types,
      dailyActivity,
      recentContent,
      onAir,
      heroAdverts: advertMetrics[0] || { uploaded: 0, active: 0, impressions: 0, clicks: 0 },
    }),
  );
}

function getOfflineAdminStats() {
  const dailyActivity = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    return {
      date: date.toLocaleDateString("en-CA", { timeZone: "Africa/Kampala" }),
      label: date.toLocaleDateString("en-UG", {
        weekday: "short",
        timeZone: "Africa/Kampala",
      }),
      count: 0,
    };
  });
  return {
    published: latestNews.length,
    drafts: 0,
    newInquiries: 0,
    totalInquiries: 0,
    media: 0,
    stations: fallbackStations.length,
    users: 1,
    subscribers: 0,
    scheduleEntries: 0,
    types: [{ _id: "news", count: latestNews.length }],
    dailyActivity,
    recentContent: latestNews
      .slice(0, 5)
      .map((item) => ({
        _id: `wordpress-${item.id}`,
        title: item.title,
        type: "news",
        status: "published",
        createdAt: item.publishedAt,
      })),
    onAir: fallbackStations.map((station) => ({
      frequency: station.frequency,
      location: station.location,
      title: station.show || "Live programming",
      start: "Now",
      accent: station.accent,
    })),
    heroAdverts: { uploaded: 0, active: 0, impressions: 0, clicks: 0 },
    databaseAvailable: false,
  };
}

export async function getAdminStats() {
  try {
    if (process.env.CONTENT_STORAGE === "mysql") return { ...(await getMysqlAdminStats()), databaseAvailable: true };
    return { ...(await getDatabaseAdminStats()), databaseAvailable: true };
  } catch {
    return getOfflineAdminStats();
  }
}
