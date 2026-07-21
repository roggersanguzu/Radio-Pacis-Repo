"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Settings = {
  heroEyebrow: string;
  heroLineOne: string;
  heroLineTwo: string;
  heroDescription: string;
  announcement: string;
  primaryColor: string;
  accentColor: string;
  contactPhone: string;
  contactEmail: string;
  whatsappNumber: string;
  adminPrimaryColor: string;
  adminAccentColor: string;
  adminSidebarColor: string;
  adminBackgroundColor: string;
  adminCardColor: string;
};

export function SettingsManager() {
  const [data, setData] = useState<Settings | null>(null);
  const [message, setMessage] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetch("/api/admin/settings").then(response => response.json().then(result => response.ok ? setData(result) : setMessage(result.error)));
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))),
    });
    const result = await response.json();
    if (response.ok) {
      setData(result);
      setMessage("Settings saved. The website and dashboard theme are now updated.");
      router.refresh();
    } else setMessage(result.error);
  }

  if (!data) return <div className="admin-empty">{message || "Loading live site controls…"}</div>;

  return <>
    <div className="admin-page-heading"><div><span>Live experience controls</span><h1>Site settings</h1><p>Update the website content, public branding and your private dashboard theme.</p></div></div>
    <form className="admin-editor settings-editor" onSubmit={save}>
      <h2>Homepage hero</h2>
      <div className="admin-form-grid">
        <label className="wide">Eyebrow<input name="heroEyebrow" defaultValue={data.heroEyebrow} /></label>
        <label>First line<input name="heroLineOne" defaultValue={data.heroLineOne} /></label>
        <label>Second line<input name="heroLineTwo" defaultValue={data.heroLineTwo} /></label>
        <label className="wide">Description<textarea name="heroDescription" rows={3} defaultValue={data.heroDescription} /></label>
      </div>

      <h2>Global details</h2>
      <div className="admin-form-grid">
        <label className="wide">Announcement bar<input name="announcement" defaultValue={data.announcement} /></label>
        <label>Phone<input name="contactPhone" defaultValue={data.contactPhone} /></label>
        <label>Email<input name="contactEmail" type="email" defaultValue={data.contactEmail} /></label>
        <label>WhatsApp number<input name="whatsappNumber" defaultValue={data.whatsappNumber} /></label>
        <label>Website primary colour<input className="color-input" name="primaryColor" type="color" defaultValue={data.primaryColor} /></label>
        <label>Website accent colour<input className="color-input" name="accentColor" type="color" defaultValue={data.accentColor} /></label>
      </div>

      <h2>Admin dashboard theme</h2>
      <p className="settings-help">Choose the dashboard palette. Changes are stored in MongoDB and apply to every admin account.</p>
      <div className="admin-theme-controls">
        <label><span>Primary</span><input name="adminPrimaryColor" type="color" defaultValue={data.adminPrimaryColor} /></label>
        <label><span>Accent</span><input name="adminAccentColor" type="color" defaultValue={data.adminAccentColor} /></label>
        <label><span>Sidebar</span><input name="adminSidebarColor" type="color" defaultValue={data.adminSidebarColor} /></label>
        <label><span>Background</span><input name="adminBackgroundColor" type="color" defaultValue={data.adminBackgroundColor} /></label>
        <label><span>Cards</span><input name="adminCardColor" type="color" defaultValue={data.adminCardColor} /></label>
      </div>

      <button className="admin-primary">Save all settings</button>
      <p className="admin-flash" aria-live="polite">{message}</p>
    </form>
  </>;
}
