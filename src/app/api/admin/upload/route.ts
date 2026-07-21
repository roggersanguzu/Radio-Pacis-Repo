import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { MediaAsset } from "@/models/MediaAsset";

const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif", "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/ogg": "ogg", "audio/wav": "wav", "audio/x-wav": "wav", "audio/webm": "webm", "audio/aac": "aac", "audio/flac": "flac" };
export async function POST(request: Request) {
  const auth = await requireApiSession(); if (auth.response) return auth.response;
  try {
    const form = await request.formData(); const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Choose an image or audio file." }, { status: 400 });
    const extension = extensions[file.type.split(";", 1)[0].toLowerCase()];
    const resourceType = file.type.startsWith("audio/") ? "audio" : "image";
    const maximum = resourceType === "audio" ? 80 * 1024 * 1024 : 8 * 1024 * 1024;
    if (file.size > maximum) return NextResponse.json({ error: `${resourceType === "audio" ? "Audio" : "Image"} files must be smaller than ${resourceType === "audio" ? "80MB" : "8MB"}.` }, { status: 400 });
    if (!extension) return NextResponse.json({ error: "Use JPG, PNG, WebP, GIF, AVIF, MP3, M4A, OGG, WAV, WebM, AAC or FLAC." }, { status: 400 });
    const cleanName = file.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60) || `radio-pacis-${resourceType}`;
    const fileName = `${cleanName}-${randomUUID().slice(0, 8)}.${extension}`;
    const directory = path.join(process.cwd(), "public", "uploads", resourceType);
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, fileName), Buffer.from(await file.arrayBuffer()), { flag: "wx" });
    const url = `/uploads/${resourceType}/${fileName}`;
    await connectDatabase();
    await MediaAsset.create({ sourceUrl: url, cloudinaryUrl: url, publicId: `uploads/${resourceType}/${fileName}`, resourceType, format: extension, bytes: file.size, contexts: ["admin-upload"], migratedAt: new Date() });
    return NextResponse.json({ url, publicId: `uploads/${resourceType}/${fileName}`, resourceType });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Upload failed." }, { status: 503 }); }
}
