import { connectDatabase } from "./mongodb";
import { ScheduleEntry } from "@/models/ScheduleEntry";

export const scheduleDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export type ScheduleDay = typeof scheduleDays[number];
export type ScheduleItem = {
  _id?: string;
  day: ScheduleDay;
  frequency: string;
  title: string;
  category: string;
  start: string;
  end: string;
  startMinutes: number;
  endMinutes: number;
};

export async function getWeeklySchedule(): Promise<ScheduleItem[]> {
  try {
    await connectDatabase();
    const items = await ScheduleEntry.find({ active: true })
      .sort({ day: 1, frequency: 1, startMinutes: 1 })
      .lean();
    return JSON.parse(JSON.stringify(items));
  } catch {
    return [];
  }
}
