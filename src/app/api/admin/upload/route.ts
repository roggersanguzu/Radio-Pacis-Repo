import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { connectDatabase } from "@/lib/mongodb";
import { MediaAsset } from "@/models/MediaAsset";
import { configureCloudinary } from "@/lib/cloudinary";
import { mysqlMediaMaxBytes, mysqlStoreMedia } from "@/lib/mysql-media";

const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif", "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/ogg": "ogg", "audio/wav": "wav", "audio/x-wav": "wav", "audio/webm": "webm", "audio/aac": "aac", "audio/flac": "flac" };
export async function POST(request: Request) {
  const auth = await requireApiSession(); if (auth.response) return auth.response;
  try {
    const form = await request.formData(); const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Choose an image or audio file." }, { status: 400 });
    const extension = extensions[file.type.split(";", 1)[0].toLowerCase()];
    const resourceType = file.type.startsWith("audio/") ? "audio" : "image";
    // Vercel Functions reject request bodies larger than 4.5 MB, including multipart overhead.
    const maximum = Math.min(4 * 1024 * 1024, process.env.CONTENT_STORAGE === "mysql" ? mysqlMediaMaxBytes() : 4 * 1024 * 1024);
    if (file.size > maximum) return NextResponse.json({ error: `${resourceType === "audio" ? "Audio" : "Image"} files must be no larger than ${Math.floor(maximum / 1024 / 1024)} MB for the current storage configuration.` }, { status: 400 });
    if (!extension) return NextResponse.json({ error: "Use JPG, PNG, WebP, GIF, AVIF, MP3, M4A, OGG, WAV, WebM, AAC or FLAC." }, { status: 400 });
    const cleanName = file.name.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60) || `radio-pacis-${resourceType}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    if (process.env.CONTENT_STORAGE === "mysql") {
      const stored = await mysqlStoreMedia({ buffer, filename: file.name, mimeType: file.type.split(";", 1)[0].toLowerCase(), resourceType, contexts: ["admin-upload", cleanName] });
      return NextResponse.json({ url: stored.url, publicId: stored.id, resourceType, assetRecorded: true, storage: "mysql" });
    }
    const uploaded = await new Promise<{ secure_url: string; public_id: string; format: string; bytes: number; width?: number; height?: number }>((resolve, reject) => {
      const stream = configureCloudinary().uploader.upload_stream({ resource_type: resourceType === "audio" ? "video" : "image", folder: `radio-pacis/${resourceType === "audio" ? "podcasts" : "editorial"}`, public_id: cleanName, unique_filename: true, overwrite: false }, (error, result) => error || !result ? reject(error || new Error("Cloudinary upload failed")) : resolve(result));
      stream.end(buffer);
    });
    const url = uploaded.secure_url;
    let assetRecorded = true;
    try {
      await connectDatabase(); await MediaAsset.create({ sourceUrl: url, cloudinaryUrl: url, publicId: uploaded.public_id, resourceType, format: uploaded.format || extension, bytes: uploaded.bytes, width: uploaded.width, height: uploaded.height, contexts: ["admin-upload"], migratedAt: new Date() });
    } catch (error) {
      assetRecorded = false;
      console.error("Uploaded media could not be added to the media catalog", error instanceof Error ? error.message : error);
    }
    return NextResponse.json({ url, publicId: uploaded.public_id, resourceType, assetRecorded });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Upload failed." }, { status: 503 }); }
}
