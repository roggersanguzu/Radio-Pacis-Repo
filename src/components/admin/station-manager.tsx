"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
type StationRecord = {
  _id: string;
  frequency: string;
  location: string;
  show: string;
  tagline: string;
  accent: string;
  stream: string;
  active: boolean;
  sortOrder: number;
};
export function StationManager() {
  const [stations, setStations] = useState<StationRecord[]>([]);
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    const response = await fetch("/api/admin/stations");
    const data = await response.json();
    if (response.ok) setStations(data);
    else setMessage(data.error);
  }, []);
  useEffect(() => {
    const task = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(task);
  }, [load]);
  async function save(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const body = {
      ...values,
      active: String(values.active) === "true",
      sortOrder: Number(values.sortOrder),
    };
    const response = await fetch(`/api/admin/stations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    setMessage(response.ok ? `${data.frequency} updated live.` : data.error);
    if (response.ok) void load();
  }
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span>Live broadcast network</span>
          <h1>Stations & streams</h1>
          <p>
            Changes here flow directly into the persistent player, homepage and
            footer.
          </p>
        </div>
      </div>
      <p className="admin-flash">{message}</p>
      <div className="station-admin-grid">
        {stations.map((station) => (
          <form
            key={station._id}
            onSubmit={(event) => save(event, station._id)}
          >
            <div className="station-admin-head">
              <span style={{ background: station.accent }} />
              <div>
                <strong>{station.frequency}</strong>
                <small>{station.location}</small>
              </div>
              <i className={station.active ? "online" : "offline"}>
                {station.active ? "Live" : "Hidden"}
              </i>
            </div>
            <label>
              Frequency
              <input name="frequency" defaultValue={station.frequency} />
            </label>
            <label>
              Location
              <input name="location" defaultValue={station.location} />
            </label>
            <label>
              Current show
              <input name="show" defaultValue={station.show} />
            </label>
            <label>
              Station description
              <input name="tagline" defaultValue={station.tagline} />
            </label>
            <label>
              Streaming URL
              <input name="stream" type="url" defaultValue={station.stream} />
            </label>
            <div className="station-admin-row">
              <label>
                Colour
                <input
                  name="accent"
                  type="color"
                  defaultValue={station.accent}
                />
              </label>
              <label>
                Order
                <input
                  name="sortOrder"
                  type="number"
                  defaultValue={station.sortOrder}
                />
              </label>
              <label>
                Visibility
                <select name="active" defaultValue={String(station.active)}>
                  <option value="true">Live</option>
                  <option value="false">Hidden</option>
                </select>
              </label>
            </div>
            <button className="admin-primary">Save station</button>
          </form>
        ))}
      </div>
    </>
  );
}
