"use client";
import { useCallback, useEffect, useState } from "react";
type Entry = {
  _id?: string;
  day: string;
  frequency: string;
  title: string;
  category: string;
  presenter: string;
  presenterImage: string;
  streamUrl: string;
  start: string;
  end: string;
  active: boolean;
};
const blank: Entry = {
  day: "Monday",
  frequency: "90.9 FM",
  title: "",
  category: "Programme",
  presenter: "",
  presenterImage: "",
  streamUrl: "",
  start: "08:00",
  end: "09:00",
  active: true,
};
export function ScheduleCms() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState<number | null>(null);
  const load = useCallback(async () => {
    const response = await fetch("/api/admin/schedule");
    const data = await response.json();
    if (response.ok) setEntries(data);
    else setMessage(data.error);
  }, []);
  useEffect(() => {
    const task = setTimeout(() => void load(), 0);
    return () => clearTimeout(task);
  }, [load]);
  async function save() {
    if (!window.confirm(`Publish ${entries.length} schedule entries? This replaces the current public schedule.`)) return;
    const response = await fetch("/api/admin/schedule", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entries }),
    });
    const data = await response.json();
    setMessage(
      response.ok ? `${data.count} schedule entries published.` : data.error,
    );
    if (response.ok) void load();
  }
  async function uploadPresenter(index: number, file?: File) {
    if (!file) return;
    setUploading(index);
    const form = new FormData();
    form.set("file", file);
    try {
      const response = await fetch("/api/admin/upload", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Upload failed.");
      change(index, "presenterImage", result.url);
      setMessage("Presenter image uploaded. Publish the schedule to save it.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Presenter image upload failed.");
    } finally { setUploading(null); }
  }
  function change(index: number, key: keyof Entry, value: string | boolean) {
    setEntries((items) =>
      items.map((item, i) => (i === index ? { ...item, [key]: value } : item)),
    );
  }
  return (
    <section className="schedule-cms">
      <header>
        <div>
          <span>LIVE PROGRAMME DATABASE</span>
          <h2>Shows and weekly schedule</h2>
        </div>
        <button onClick={() => setEntries([...entries, { ...blank }])}>
          + Add show
        </button>
      </header>
      <p className="admin-flash">{message}</p>
      <div>
        {entries.map((entry, index) => (
          <article key={entry._id || index}>
            <select
              value={entry.day}
              onChange={(event) => change(index, "day", event.target.value)}
            >
              {[
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday",
                "Sunday",
              ].map((day) => (
                <option key={day}>{day}</option>
              ))}
            </select>
            <select
              value={entry.frequency}
              onChange={(event) =>
                change(index, "frequency", event.target.value)
              }
            >
              {["90.9 FM", "94.5 FM", "101.4 FM", "104.8 FM"].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
            <input
              value={entry.title}
              onChange={(event) => change(index, "title", event.target.value)}
              placeholder="Show title"
            />
            <input
              value={entry.presenter || ""}
              onChange={(event) =>
                change(index, "presenter", event.target.value)
              }
              placeholder="Presenter"
            />
            <label className="schedule-presenter-upload">
              Presenter image
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading === index} onChange={event => void uploadPresenter(index, event.target.files?.[0])} />
              {entry.presenterImage && <small>Image ready</small>}
            </label>
            <input
              type="time"
              value={entry.start}
              onChange={(event) => change(index, "start", event.target.value)}
            />
            <input
              type="time"
              value={entry.end}
              onChange={(event) => change(index, "end", event.target.value)}
            />
            <input
              value={entry.streamUrl || ""}
              onChange={(event) =>
                change(index, "streamUrl", event.target.value)
              }
              placeholder="Streaming URL"
            />
            <button
              className="content-delete"
              onClick={() => { if (window.confirm(`Remove ${entry.title || "this programme"} from the draft schedule?`)) setEntries(entries.filter((_, i) => i !== index)); }}
            >
              Remove
            </button>
          </article>
        ))}
      </div>
      <footer>
        <button className="admin-primary" onClick={() => void save()}>
          Publish complete schedule
        </button>
      </footer>
    </section>
  );
}
