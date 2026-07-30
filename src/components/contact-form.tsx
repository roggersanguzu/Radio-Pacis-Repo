"use client";

import { FormEvent, useState } from "react";

const topics = [
  ["general", "General enquiry"],
  ["news", "News tip"],
  ["song_request", "Song request"],
  ["voice_submission", "Voice contribution"],
  ["programme", "Programme feedback"],
  ["event", "Event promotion"],
  ["advertising", "Advertising"],
  ["partnership", "Partnership or sponsorship"],
  ["careers", "Careers & bids"],
] as const;

export function ContactForm({ initialTopic = "general" }: { initialTopic?: string }) {
  const safeInitialTopic = topics.some(([value]) => value === initialTopic) ? initialTopic : "general";
  const [topic, setTopic] = useState(safeInitialTopic);
  const [state, setState] = useState<{ status: "idle" | "loading" | "success" | "error"; message?: string }>({ status: "idle" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setState({ status: "loading" });
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(form)) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to send your message.");
      formElement.reset();
      setTopic("general");
      setState({ status: "success", message: `Received successfully. Your Radio Pacis reference is ${data.reference}.` });
    } catch (error) {
      setState({ status: "error", message: error instanceof Error ? error.message : "Please try again." });
    }
  }

  return <form className="contact-form" onSubmit={submit}>
    <div className="field-row"><label>Full name<input name="name" type="text" autoComplete="name" required minLength={2} /></label><label>Email address<input name="email" type="email" autoComplete="email" required /></label></div>
    <div className="field-row"><label>Phone number<input name="phone" type="tel" autoComplete="tel" placeholder="+256…" /></label><label>What can we help with?<select name="topic" value={topic} onChange={(event) => setTopic(event.target.value)}>{topics.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label></div>
    {topic === "song_request" && <div className="field-row request-fields"><label>Song title<input name="songTitle" required minLength={2} /></label><label>Artist<input name="artist" required minLength={2} /></label></div>}
    {(topic === "song_request" || topic === "programme" || topic === "voice_submission") && <div className="field-row request-fields"><label>Station<select name="station" required defaultValue=""><option value="" disabled>Choose a station</option><option>90.9 FM · Arua</option><option>94.5 FM · Nebbi</option><option>101.4 FM · Gulu</option><option>104.8 FM · Moyo</option></select></label><label>Programme or presenter<input name="programme" placeholder="If known" /></label></div>}
    {(topic === "advertising" || topic === "partnership" || topic === "event") && <div className="field-row request-fields"><label>Organisation or event name<input name="organisation" required minLength={2} /></label><label>Preferred contact time<input name="contactTime" placeholder="For example, weekday morning" /></label></div>}
    {topic === "voice_submission" && <label className="submission-note">Voice contribution link<input name="mediaLink" type="url" placeholder="https://drive.google.com/…" /><small>Upload the recording to a trusted file service and paste its public link. The admin team will receive it with this submission.</small></label>}
    <label>Your message<textarea name="message" rows={5} required minLength={10} maxLength={3000} placeholder={topic === "song_request" ? "Add a dedication or other details." : "Tell us everything the Radio Pacis team needs to know."} /></label>
    <label className="consent"><input name="consent" type="checkbox" required value="yes" /><span>I agree that Radio Pacis may use these details to respond to my enquiry.</span></label>
    <button className="button button-primary" type="submit" disabled={state.status === "loading"}>{state.status === "loading" ? "Sending…" : "Send to Radio Pacis"}</button>
    <p className={`form-status ${state.status}`} aria-live="polite">{state.message}</p>
  </form>;
}
