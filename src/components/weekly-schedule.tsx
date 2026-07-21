"use client";

import { useMemo, useState } from "react";
import type { Station } from "@/data/site";
import type { ScheduleDay, ScheduleItem } from "@/lib/schedule";

const scheduleDays: ScheduleDay[] = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function ugandaNow() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Kampala", weekday: "long", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(new Date());
  const value = (type: string) => parts.find(part => part.type === type)?.value || "0";
  return { day: value("weekday") as ScheduleDay, minutes: Number(value("hour")) % 24 * 60 + Number(value("minute")) };
}

function isLive(item: ScheduleItem, currentDay: ScheduleDay, nowMinutes: number) {
  if (item.day !== currentDay) return false;
  if (item.endMinutes === 0 || item.endMinutes <= item.startMinutes) return nowMinutes >= item.startMinutes || nowMinutes < item.endMinutes;
  return nowMinutes >= item.startMinutes && nowMinutes < item.endMinutes;
}

export function WeeklySchedule({ items, stations }: { items: ScheduleItem[]; stations: Station[] }) {
  const now = useMemo(() => ugandaNow(), []);
  const [day, setDay] = useState<ScheduleDay>(scheduleDays.includes(now.day) ? now.day : "Monday");
  const [frequency, setFrequency] = useState(stations[0]?.frequency || "90.9 FM");
  const visible = items.filter(item => item.day === day && item.frequency === frequency);

  return <div className="weekly-schedule">
    <div className="schedule-days" role="tablist" aria-label="Choose schedule day">
      {scheduleDays.map(value => <button role="tab" aria-selected={day === value} className={day === value ? "active" : ""} onClick={() => setDay(value)} key={value}>{value}{value === now.day && <small>Today</small>}</button>)}
    </div>
    <div className="schedule-stations" role="tablist" aria-label="Choose station">
      {stations.map(station => <button role="tab" aria-selected={frequency === station.frequency} className={frequency === station.frequency ? "active" : ""} onClick={() => setFrequency(station.frequency)} key={station.frequency} style={{ "--station-accent": station.accent } as React.CSSProperties}><i /><strong>{station.frequency}</strong><span>{station.location}</span></button>)}
    </div>
    <div className="schedule-panel">
      <header><div><span>{day} on {frequency}</span><h2>{stations.find(station => station.frequency === frequency)?.location || "Radio Pacis"} programmes</h2></div><b><i /> Uganda time · EAT</b></header>
      <div className="schedule-list">
        {visible.length ? visible.map(item => {
          const live = isLive(item, now.day, now.minutes);
          return <article className={live ? "is-live" : ""} key={item._id || `${item.frequency}-${item.day}-${item.start}-${item.title}`}>
            <time>{item.start}<small>to {item.end}</small></time>
            <div><span>{item.category}</span><h3>{item.title}</h3></div>
            <strong>{live ? "On air now" : item.frequency}</strong>
          </article>;
        }) : <div className="schedule-empty"><strong>Schedule update in progress</strong><p>This station’s {day} lineup will appear here as soon as it is published.</p></div>}
      </div>
    </div>
    <p className="schedule-note">Programme times follow East Africa Time (EAT). Live news, special events and liturgical broadcasts may occasionally change the published lineup.</p>
  </div>;
}
