import { connectDatabase } from "./mongodb";
import { ScheduleEntry } from "@/models/ScheduleEntry";
import { defaultLocale, type Locale } from "@/i18n/config";
import { localizeDocument } from "@/lib/translation";
import { mysqlWeeklySchedule } from "@/lib/mysql-interactions";

export const scheduleDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export type ScheduleDay = typeof scheduleDays[number];
export type ScheduleItem = {
  _id?: string;
  day: ScheduleDay;
  frequency: string;
  title: string;
  category: string;
  presenter?: string;
  presenterImage?: string;
  start: string;
  end: string;
  startMinutes: number;
  endMinutes: number;
};

export async function getWeeklySchedule(locale: Locale = defaultLocale): Promise<ScheduleItem[]> {
  try {
    if (process.env.CONTENT_STORAGE === "mysql") return (await mysqlWeeklySchedule(true) as ScheduleItem[]).map(item => localizeDocument(item, locale));
    await connectDatabase();
    const items = await ScheduleEntry.find({ active: true })
      .sort({ day: 1, frequency: 1, startMinutes: 1 })
      .lean();
    return (JSON.parse(JSON.stringify(items)) as ScheduleItem[]).map(item => localizeDocument(item, locale));
  } catch {
    return [];
  }
}
