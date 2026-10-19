import { NextResponse } from "next/server";
import { connectDatabase } from "@/lib/mongodb";
import { ListenerReaction, reactionKinds } from "@/models/ListenerReaction";
import { normalizeReactionStation } from "@/lib/reaction-station";
import { mysqlRecordReaction, mysqlReactionStats } from "@/lib/mysql-interactions";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      station?: string;
      reaction?: string;
      sessionId?: string;
    };
    const station = normalizeReactionStation(body.station);
    if (
      !station ||
      !body.reaction ||
      !reactionKinds.includes(body.reaction as (typeof reactionKinds)[number])
    )
      return NextResponse.json({ error: "Invalid reaction." }, { status: 400 });
    const sessionId=String(body.sessionId || crypto.randomUUID()).slice(0,80);
    if (process.env.CONTENT_STORAGE === "mysql") await mysqlRecordReaction(station,body.reaction,sessionId,"http");
    else { await connectDatabase(); await ListenerReaction.create({ station, reaction: body.reaction, sessionId, source: "http" }); }
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Reaction failed." },
      { status: 503 },
    );
  }
}

export async function GET(request: Request) {
  const station = normalizeReactionStation(
    new URL(request.url).searchParams.get("station"),
  );
  if (!station)
    return NextResponse.json({ error: "Station required." }, { status: 400 });
  try {
    if (process.env.CONTENT_STORAGE === "mysql") {
      const {recent,totals:cumulative,dailyRows}=await mysqlReactionStats(station);
      const totals={agree:0,clap:0,sad:0,fire:0}; for(const item of cumulative)if(item.reaction in totals)totals[item.reaction as keyof typeof totals]=Number(item.count);
      const windowTotals={agree:0,clap:0,sad:0,fire:0};const series=Array.from({length:12},(_,index)=>({at:new Date(Date.now()-(11-index)*5000).toISOString(),agree:0,clap:0,sad:0,fire:0}));
      for(const row of recent){const key=row.reaction as keyof typeof windowTotals;if(key in windowTotals){windowTotals[key]++;const age=Date.now()-new Date(row.created_at).getTime();const bucket=11-Math.min(11,Math.floor(age/5000));series[bucket][key]++;}}
      const daily=new Map<string,{date:string;agree:number;clap:number;sad:number;fire:number;total:number;firstAt:Date|string;lastAt:Date|string}>();
      for(const row of dailyRows){const date=String(row.day);const key=row.reaction as keyof typeof totals;const entry=daily.get(date)||{date,agree:0,clap:0,sad:0,fire:0,total:0,firstAt:row.first_at,lastAt:row.last_at};if(key in totals)entry[key]=Number(row.count);entry.total+=Number(row.count);if(new Date(String(row.first_at))<new Date(String(entry.firstAt)))entry.firstAt=row.first_at;if(new Date(String(row.last_at))>new Date(String(entry.lastAt)))entry.lastAt=row.last_at;daily.set(date,entry);}
      return NextResponse.json({station,windowSeconds:60,totals,windowTotals,series,daily:[...daily.values()],historyDays:7,generatedAt:new Date().toISOString()});
    }
    await connectDatabase();
    const since = new Date(Date.now() - 60_000);
    const historySince = new Date(Date.now() - 7 * 24 * 60 * 60_000);
    const [rows, cumulative, dailyRows] = await Promise.all([
      ListenerReaction.find({ station, createdAt: { $gte: since } })
        .select("reaction createdAt -_id")
        .lean(),
      ListenerReaction.aggregate([
        { $match: { station } },
        { $group: { _id: "$reaction", count: { $sum: 1 } } },
      ]),
      ListenerReaction.aggregate([
        { $match: { station, createdAt: { $gte: historySince } } },
        {
          $group: {
            _id: {
              day: {
                $dateToString: {
                  date: "$createdAt",
                  format: "%Y-%m-%d",
                  timezone: "Africa/Kampala",
                },
              },
              reaction: "$reaction",
            },
            count: { $sum: 1 },
            firstAt: { $min: "$createdAt" },
            lastAt: { $max: "$createdAt" },
          },
        },
        { $sort: { "_id.day": -1 } },
      ]),
    ]);
    const totals = { agree: 0, clap: 0, sad: 0, fire: 0 };
    for (const item of cumulative)
      if (item._id in totals)
        totals[item._id as keyof typeof totals] = item.count;
    const windowTotals = { agree: 0, clap: 0, sad: 0, fire: 0 };
    const series = Array.from({ length: 12 }, (_, index) => ({
      at: new Date(Date.now() - (11 - index) * 5000).toISOString(),
      agree: 0,
      clap: 0,
      sad: 0,
      fire: 0,
    }));
    for (const row of rows) {
      windowTotals[row.reaction as keyof typeof windowTotals]++;
      const age = Date.now() - new Date(row.createdAt).getTime();
      const bucket = 11 - Math.min(11, Math.floor(age / 5000));
      series[bucket][row.reaction as keyof typeof windowTotals]++;
    }
    const daily = new Map<
      string,
      {
        date: string;
        agree: number;
        clap: number;
        sad: number;
        fire: number;
        total: number;
        firstAt: Date;
        lastAt: Date;
      }
    >();
    for (const row of dailyRows) {
      const entry = daily.get(row._id.day) || {
        date: row._id.day,
        agree: 0,
        clap: 0,
        sad: 0,
        fire: 0,
        total: 0,
        firstAt: row.firstAt,
        lastAt: row.lastAt,
      };
      if (row._id.reaction in totals)
        entry[row._id.reaction as keyof typeof totals] = row.count;
      entry.total += row.count;
      if (row.firstAt < entry.firstAt) entry.firstAt = row.firstAt;
      if (row.lastAt > entry.lastAt) entry.lastAt = row.lastAt;
      daily.set(row._id.day, entry);
    }
    return NextResponse.json({
      station,
      windowSeconds: 60,
      totals,
      windowTotals,
      series,
      daily: [...daily.values()],
      historyDays: 7,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Reaction dashboard query failed", error);
    return NextResponse.json(
      { error: "Reaction statistics are temporarily unavailable." },
      { status: 503 },
    );
  }
}
