import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { connectDatabase } from "@/lib/mongodb";
import { configureCloudinary } from "@/lib/cloudinary";
import { ClassifiedSubmission, classifiedCategories, classifiedStations } from "@/models/ClassifiedSubmission";

export const runtime = "nodejs";
async function trackingCode() { for (let attempt = 0; attempt < 20; attempt++) { const code = `RP-AD-${randomInt(0, 10000).toString().padStart(4, "0")}`; if (!await ClassifiedSubmission.exists({ trackingCode: code })) return code; } throw new Error("Unable to allocate tracking code"); }
async function uploadAudio(file: File) { const buffer = Buffer.from(await file.arrayBuffer()); return new Promise<string>((resolve, reject) => { const stream = configureCloudinary().uploader.upload_stream({ resource_type: "video", folder: "radio-pacis/classifieds", format: "webm", tags: ["classified", "self-service"] }, (error, result) => error || !result ? reject(error || new Error("Audio upload failed")) : resolve(result.secure_url)); stream.end(buffer); }); }

export async function POST(request: Request) {
  try {
    const form = await request.formData(); const advertiserName = String(form.get("advertiserName") || "").trim(); const phone = String(form.get("phone") || "").trim(); const category = String(form.get("category") || ""); const scriptText = String(form.get("scriptText") || "").trim();
    const stations = form.getAll("stations").map(String).filter(value => classifiedStations.includes(value as typeof classifiedStations[number]));
    const requestedDates = form.getAll("requestedDates").map(value => new Date(String(value))).filter(date => !Number.isNaN(date.getTime())).slice(0, 14);
    const audio = form.get("audio");
    if (!advertiserName || !/^\+?[0-9 ()-]{7,30}$/.test(phone) || !classifiedCategories.includes(category as typeof classifiedCategories[number]) || !stations.length || !requestedDates.length || (!scriptText && !(audio instanceof File && audio.size))) return NextResponse.json({ error: "Complete all required fields and provide a script or recording." }, { status: 400 });
    if (audio instanceof File && (audio.size > 12_000_000 || !audio.type.startsWith("audio/"))) return NextResponse.json({ error: "Audio must be a supported recording under 12 MB." }, { status: 400 });
    await connectDatabase(); const code = await trackingCode(); const audioUrl = audio instanceof File && audio.size ? await uploadAudio(audio) : "";
    const item = await ClassifiedSubmission.create({ trackingCode: code, advertiserName, phone, stations, category, scriptText, audioUrl, requestedDates, status: "pending_approval" });
    return NextResponse.json({ trackingCode: item.trackingCode, status: item.status, createdAt: item.createdAt }, { status: 201 });
  } catch (error) { console.error("Classified submission failed", error); return NextResponse.json({ error: error instanceof Error ? error.message : "Submission failed." }, { status: 503 }); }
}

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code")?.trim().toUpperCase() || "";
  if (!/^RP-AD-\d{4}$/.test(code)) return NextResponse.json({ error: "Enter a valid tracking code." }, { status: 400 });
  await connectDatabase(); const item = await ClassifiedSubmission.findOne({ trackingCode: code }).select("trackingCode category stations status requestedDates scheduledAt airedAt editorialNotes createdAt").lean();
  return item ? NextResponse.json(item) : NextResponse.json({ error: "No advert matches that tracking code." }, { status: 404 });
}
