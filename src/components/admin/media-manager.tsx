"use client";

/* eslint-disable @next/next/no-img-element */
import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { HeadphonesIcon, PauseIcon, PlayIcon } from "@/components/icons";

type UploadResult = { url?: string; resourceType?: "image" | "audio"; error?: string };
type RecorderStatus = "idle" | "recording" | "paused" | "ready" | "saving";

const recordingTypes = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"];

function duration(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function extensionFor(mimeType: string) {
  if (mimeType.includes("mp4")) return "m4a";
  if (mimeType.includes("ogg")) return "ogg";
  return "webm";
}

export function MediaManager() {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState("");
  const [result, setResult] = useState<UploadResult>({});
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [seconds, setSeconds] = useState(0);
  const [recordingUrl, setRecordingUrl] = useState("");
  const [recordingBlob, setRecordingBlob] = useState<Blob | null>(null);
  const [recorderError, setRecorderError] = useState("");
  const [copied, setCopied] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingUrlRef = useRef("");
  const recordingTooLarge = useRef(false);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach(track => track.stop());
      if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
    };
  }, []);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setUploading(true);
    setUploadProgress(0);
    setResult({});
    try {
      const data = await uploadWithProgress(new FormData(form), setUploadProgress);
      setResult({ url: data.url, resourceType: data.resourceType });
      form.reset();
      setSelectedFile("");
    } catch (error) {
      setResult({ error: error instanceof Error ? error.message : "Upload failed." });
    } finally {
      setUploading(false);
    }
  }

  async function startRecording() {
    setRecorderError("");
    setResult({});
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setRecorderError("This browser does not support microphone recording. Use the upload panel instead.");
      return;
    }
    try {
      discardRecording();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      streamRef.current = stream;
      const supportedType = recordingTypes.find(type => MediaRecorder.isTypeSupported(type));
      const recorder = supportedType ? new MediaRecorder(stream, { mimeType: supportedType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      recordingTooLarge.current = false;
      recorder.ondataavailable = event => {
        if (!event.data.size || recordingTooLarge.current) return;
        const currentSize = chunksRef.current.reduce((total, chunk) => total + chunk.size, 0);
        if (currentSize + event.data.size > 4 * 1024 * 1024) {
          recordingTooLarge.current = true;
          setRecorderError("Recordings must be no larger than 4 MB for Vercel uploads. Please record a shorter clip.");
          recorder.stop();
          return;
        }
        chunksRef.current.push(event.data);
      };
      recorder.onerror = () => setRecorderError("The recording was interrupted. Please try again.");
      recorder.onstop = () => {
        if (recordingTooLarge.current) {
          chunksRef.current = [];
          setStatus("idle");
          stream.getTracks().forEach(track => track.stop());
          streamRef.current = null;
          return;
        }
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || supportedType || "audio/webm" });
        const url = URL.createObjectURL(blob);
        recordingUrlRef.current = url;
        setRecordingBlob(blob);
        setRecordingUrl(url);
        setStatus("ready");
        stream.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      };
      recorder.start(1000);
      setSeconds(0);
      setStatus("recording");
      timerRef.current = setInterval(() => setSeconds(value => value + 1), 1000);
    } catch (error) {
      setStatus("idle");
      setRecorderError(error instanceof DOMException && error.name === "NotAllowedError" ? "Microphone access was denied. Allow microphone access in your browser, then try again." : "The microphone could not be opened. Check that it is connected and not in use elsewhere.");
    }
  }

  function pauseOrResume() {
    const recorder = recorderRef.current;
    if (!recorder) return;
    if (status === "recording") {
      recorder.pause();
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = null;
      setStatus("paused");
    } else if (status === "paused") {
      recorder.resume();
      timerRef.current = setInterval(() => setSeconds(value => value + 1), 1000);
      setStatus("recording");
    }
  }

  function stopRecording() {
    if (!recorderRef.current || !["recording", "paused"].includes(status)) return;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    recorderRef.current.stop();
  }

  function discardRecording() {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    if (recorderRef.current && recorderRef.current.state !== "inactive") recorderRef.current.stop();
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
    chunksRef.current = [];
    if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
    recordingUrlRef.current = "";
    setRecordingUrl("");
    setRecordingBlob(null);
    setSeconds(0);
    setStatus("idle");
  }

  async function saveRecording() {
    if (!recordingBlob) return;
    setStatus("saving");
    setResult({});
    const extension = extensionFor(recordingBlob.type);
    const uploadType = recordingBlob.type.split(";", 1)[0] || "audio/webm";
    const file = new File([recordingBlob], `radio-pacis-podcast-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.${extension}`, { type: uploadType });
    const form = new FormData();
    form.set("file", file);
    const response = await fetch("/api/admin/upload", { method: "POST", body: form });
    const data = await response.json();
    setResult(response.ok ? { url: data.url, resourceType: "audio" } : { error: data.error });
    setStatus("ready");
  }

  async function copyPath() {
    if (!result.url) return;
    await navigator.clipboard.writeText(result.url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return <>
    <div className="admin-page-heading"><div><span>Built-in podcast production</span><h1>Media studio</h1><p>Record a podcast with your microphone or upload a finished episode. Audio is stored inside Radio Pacis and is ready for publishing.</p></div></div>
    <section className="studio-hero">
      <div className="studio-hero-copy"><span><i /> Radio Pacis Creator Suite</span><h2>From microphone to airwaves.</h2><p>A focused production room for capturing voices, reviewing audio and preparing every episode for the Radio Pacis audience.</p><div><b>Browser recording</b><b>Private preview</b><b>Local media storage</b></div></div>
      <div className="studio-console" aria-hidden="true"><div className="studio-console-top"><span><Image src="/brand/radio-pacis-favicon.png" alt="" width={48} height={48} /></span><div><small>Studio input</small><strong>{status === "recording" ? "ON AIR" : status === "paused" ? "PAUSED" : "READY"}</strong></div><i className={status === "recording" ? "active" : ""} /></div><div className={`studio-wave ${status === "recording" ? "active" : ""}`}>{Array.from({ length: 22 }, (_, index) => <i key={index} />)}</div><div className="studio-console-bottom"><span>RP / PODCAST</span><b>{duration(seconds)}</b><span>48 kHz</span></div></div>
    </section>
    <div className="studio-workflow" aria-label="Podcast publishing workflow"><article className="active"><b>01</b><div><strong>Capture</strong><small>Record or upload audio</small></div></article><i /><article><b>02</b><div><strong>Review</strong><small>Listen before saving</small></div></article><i /><article><b>03</b><div><strong>Publish</strong><small>Create the episode</small></div></article></div>
    <div className="media-studio-grid">
      <section className="media-panel podcast-recorder">
        <header><b>01</b><div><span className={status === "recording" ? "is-recording" : ""}><i /> {status === "recording" ? "Recording live" : status === "paused" ? "Recording paused" : "Microphone recorder"}</span><h2>Record a podcast</h2><p>Use a quiet room and headphones for the cleanest sound.</p></div><HeadphonesIcon /></header>
        <div className="recorder-display"><div className={`recorder-mic ${status}`}><i /><i /><i /><i /><b>●</b></div><strong>{duration(seconds)}</strong><small>{status === "ready" || status === "saving" ? "Recording complete. Listen before saving" : status === "paused" ? "Paused" : status === "recording" ? "Your microphone is active" : "Ready when you are"}</small></div>
        {(status === "idle") && <button className="admin-primary recorder-start" type="button" onClick={() => void startRecording()}>● Start recording</button>}
        {(status === "recording" || status === "paused") && <div className="recorder-actions"><button type="button" onClick={pauseOrResume}>{status === "recording" ? <><PauseIcon /> Pause</> : <><PlayIcon /> Resume</>}</button><button className="recorder-stop" type="button" onClick={stopRecording}>■ Finish recording</button></div>}
        {recordingUrl && <div className="recording-preview"><audio src={recordingUrl} controls /><div><button className="admin-primary" type="button" disabled={status === "saving"} onClick={() => void saveRecording()}>{status === "saving" ? "Saving recording…" : "Save to podcast library"}</button><button className="admin-secondary" type="button" disabled={status === "saving"} onClick={discardRecording}>Discard and record again</button></div></div>}
        {recorderError && <p className="admin-error recorder-error">{recorderError}</p>}
        <small className="recorder-note">Microphone access requires HTTPS or localhost. Nothing is uploaded until you select “Save to podcast library.”</small>
      </section>
      <section className="media-panel media-uploader">
        <header><b>02</b><div><span>Existing production</span><h2>Upload a podcast</h2><p>Bring in an episode from your phone, computer or recording studio.</p></div><span className="media-upload-symbol">↑</span></header>
        <form onSubmit={upload}><label><span className="upload-drop-icon">↑</span><strong>{selectedFile || "Drop your episode here"}</strong><span>{selectedFile ? "Ready to upload" : "or tap to choose media"}</span><small>Maximum file size: 4 MB</small><input name="file" type="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/ogg,audio/wav,audio/x-wav,audio/webm,audio/aac,audio/flac,image/jpeg,image/png,image/webp,image/gif,image/avif" onChange={event => { const file = event.target.files?.[0]; setResult(file && file.size > 4 * 1024 * 1024 ? { error: "Files must be no larger than 4 MB." } : {}); setSelectedFile(file && file.size <= 4 * 1024 * 1024 ? file.name : ""); if (file && file.size > 4 * 1024 * 1024) event.target.value = ""; }} required /></label>{(uploading || uploadProgress > 0) && <div className="admin-upload-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={uploadProgress}><div><span>{uploadProgress < 100 ? "Uploading media" : "Upload complete"}</span><strong>{uploadProgress}%</strong></div><i><b style={{ width: `${uploadProgress}%` }} /></i></div>}<button className="admin-primary" disabled={uploading || Boolean(result.error)}>{uploading ? `Uploading… ${uploadProgress}%` : "Upload podcast or media"}</button></form>
        <div className="media-format-row"><span>MP3</span><span>M4A</span><span>OGG</span><span>WAV</span><span>WEBM</span><span>AAC</span><span>FLAC</span></div>
      </section>
    </div>
    {result.error && <p className="admin-error media-global-error">{result.error}</p>}
    {result.url && <div className={`media-result ${result.resourceType === "audio" ? "is-audio" : ""}`}>{result.resourceType === "audio" ? <audio src={result.url} controls /> : <img src={result.url} alt="Uploaded asset" />}<div><strong>{result.resourceType === "audio" ? "Podcast audio" : "Image"} saved in the app</strong><input value={result.url} readOnly onFocus={event => event.currentTarget.select()} /><div className="media-result-actions"><button className="admin-secondary" type="button" onClick={() => void copyPath()}>{copied ? "Path copied" : "Copy audio path"}</button>{result.resourceType === "audio" && <Link className="admin-primary" href={`/admin/content?type=podcast&audioUrl=${encodeURIComponent(result.url)}`}>Create podcast episode →</Link>}</div><small>The podcast editor will open with this audio already attached.</small></div></div>}
  </>;
}

function uploadWithProgress(
  body: FormData,
  onProgress: (progress: number) => void,
) {
  return new Promise<{ url: string; resourceType: "image" | "audio" }>(
    (resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open("POST", "/api/admin/upload");
      request.responseType = "json";
      request.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      };
      request.onerror = () => reject(new Error("The upload was interrupted. Please check your connection and try again."));
      request.onload = () => {
        const data = request.response || {};
        if (request.status >= 200 && request.status < 300) {
          onProgress(100);
          resolve(data);
        } else {
          reject(new Error(data.error || "Upload failed."));
        }
      };
      request.send(body);
    },
  );
}
