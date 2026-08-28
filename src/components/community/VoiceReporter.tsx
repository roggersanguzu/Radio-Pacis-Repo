"use client";
import { useEffect, useRef, useState } from "react";
export function VoiceReporter() {
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const [recording, setRecording] = useState(false);
  const [audio, setAudio] = useState<Blob | null>(null);
  const [preview, setPreview] = useState("");
  const [status, setStatus] = useState("");
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
      recorder.current?.stream.getTracks().forEach((track) => track.stop());
    },
    [preview],
  );
  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      chunks.current = [];
      recorder.current = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
          ? "audio/webm;codecs=opus"
          : undefined,
      });
      recorder.current.ondataavailable = (event) => {
        if (event.data.size) chunks.current.push(event.data);
      };
      recorder.current.onstop = () => {
        const blob = new Blob(chunks.current, {
          type: recorder.current?.mimeType || "audio/webm",
        });
        setAudio(blob);
        setPreview(URL.createObjectURL(blob));
        stream.getTracks().forEach((track) => track.stop());
      };
      recorder.current.start(500);
      setRecording(true);
      setStatus("");
    } catch {
      setStatus("Microphone access is required to record a report.");
    }
  }
  function stop() {
    recorder.current?.stop();
    setRecording(false);
  }
  async function submit() {
    if (!audio) return;
    setStatus("Sending securely…");
    const form = new FormData();
    form.set(
      "audio",
      new File([audio], "citizen-report.webm", { type: audio.type }),
    );
    form.set(
      "message",
      "Citizen voice report submitted through the Radio Pacis portal.",
    );
    const response = await fetch("/api/community/voice", {
      method: "POST",
      body: form,
    });
    const data = await response.json();
    setStatus(
      response.ok
        ? `Received by the newsroom. Reference: ${data.reference}`
        : data.error,
    );
    if (response.ok) {
      setAudio(null);
      setPreview("");
    }
  }
  return (
    <section className="voice-reporter">
      <header>
        <span>Citizen Voice Reporter</span>
        <h2>Tell the newsroom what is happening.</h2>
        <p>
          Record an eyewitness tip or community story. Do not record anyone
          without their permission.
        </p>
      </header>
      <div>
        <button
          className={recording ? "recording" : ""}
          type="button"
          onClick={recording ? stop : () => void start()}
        >
          {recording ? "Stop recording" : "Start recording"}
        </button>
        {preview && <audio src={preview} controls preload="metadata" />}
        {audio && (
          <button type="button" onClick={() => void submit()}>
            Send to newsroom
          </button>
        )}
      </div>
      <p role="status" aria-live="polite">
        {status}
      </p>
    </section>
  );
}
