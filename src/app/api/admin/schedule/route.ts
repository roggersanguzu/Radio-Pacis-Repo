import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { ScheduleEntry } from "@/models/ScheduleEntry";
import { scheduleDays } from "@/lib/schedule";
import { recordAudit } from "@/lib/audit";
import { mysqlReplaceSchedule, mysqlWeeklySchedule } from "@/lib/mysql-interactions";

export async function GET() {
  const auth = await requireApiSession();
  if (auth.response) return auth.response;
  if (process.env.CONTENT_STORAGE === "mysql") return NextResponse.json(await mysqlWeeklySchedule(false));
  await connectDatabase();
  return NextResponse.json(
    await ScheduleEntry.find()
      .sort({ day: 1, frequency: 1, startMinutes: 1 })
      .lean(),
  );
}

export async function PUT(request: Request) {
  const auth = await requireApiSession("content.manage");
  if (auth.response) return auth.response;
  try {
    const body = (await request.json()) as {
      entries?: Array<Record<string, unknown>>;
    };
    if (!Array.isArray(body.entries) || body.entries.length > 1000)
      return NextResponse.json(
        { error: "A valid schedule is required." },
        { status: 400 },
      );
    const minutes = (value: string) => {
      const [hour, minute] = value.split(":").map(Number);
      return hour * 60 + minute;
    };
    const normalized = body.entries.map((entry) => {
      const day = String(entry.day),
        frequency = String(entry.frequency || "").trim(),
        title = String(entry.title || "").trim(),
        start = String(entry.start || ""),
        end = String(entry.end || "");
      if (
        !scheduleDays.includes(day as (typeof scheduleDays)[number]) ||
        !frequency ||
        !title ||
        !/^\d{2}:\d{2}$/.test(start) ||
        !/^\d{2}:\d{2}$/.test(end)
      )
        throw new Error("Invalid schedule entry");
      return {
        day,
        frequency,
        title,
        category: String(entry.category || "Programme"),
        presenter: String(entry.presenter || "").slice(0, 140),
        presenterImage: String(entry.presenterImage || "").slice(0, 1000),
        streamUrl: String(entry.streamUrl || "").slice(0, 1000),
        start,
        end,
        startMinutes: minutes(start),
        endMinutes: minutes(end),
        active: entry.active !== false,
      };
    });
    if (process.env.CONTENT_STORAGE === "mysql") await mysqlReplaceSchedule(normalized);
    else {
      await connectDatabase();
      await ScheduleEntry.deleteMany({});
      if (normalized.length) await ScheduleEntry.insertMany(normalized, { ordered: false });
    }
    await recordAudit(
      auth.session!,
      "schedule_published",
      "schedule",
      `Published ${normalized.length} programme schedule entries.`,
      "weekly",
    );
    for (const locale of ["en", "sw", "ar", "fr"])
      revalidatePath(`/${locale}/programmes/schedule`);
    return NextResponse.json({ ok: true, count: normalized.length });
  } catch (error) {
    console.error("Schedule update failed", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Schedule update failed",
      },
      { status: 400 },
    );
  }
}
